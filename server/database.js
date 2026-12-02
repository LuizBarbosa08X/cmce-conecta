import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

const here = dirname(fileURLToPath(import.meta.url))
const databasePath = process.env.DB_PATH || join(here, 'data', 'cmce.sqlite')
mkdirSync(dirname(databasePath), { recursive: true })

export const db = new DatabaseSync(databasePath)
db.exec('PRAGMA foreign_keys = ON')
db.exec(`
  CREATE TABLE IF NOT EXISTS patients (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    initials TEXT NOT NULL,
    name TEXT NOT NULL,
    cpf TEXT NOT NULL DEFAULT '',
    birth_date TEXT NOT NULL DEFAULT '',
    phone TEXT NOT NULL DEFAULT '',
    exam TEXT NOT NULL,
    specialty TEXT NOT NULL DEFAULT '',
    problem TEXT NOT NULL DEFAULT '',
    urgency TEXT NOT NULL DEFAULT 'Media' CHECK (urgency IN ('Alta', 'Media', 'Baixa')),
    reason TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'Aguardando contato',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,
    doctor TEXT NOT NULL,
    specialty TEXT NOT NULL,
    problems TEXT NOT NULL DEFAULT '',
    time TEXT NOT NULL,
    location TEXT NOT NULL,
    capacity INTEGER NOT NULL CHECK (capacity > 0),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS queue_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    appointment_id INTEGER NOT NULL REFERENCES appointments(id) ON DELETE CASCADE,
    patient_id INTEGER NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (appointment_id, patient_id)
  );

  CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
  CREATE INDEX IF NOT EXISTS idx_queue_appointment ON queue_entries(appointment_id);
`)

const patientColumns = db.prepare('PRAGMA table_info(patients)').all().map((column) => column.name)
for (const [column, definition] of [['cpf', "TEXT NOT NULL DEFAULT ''"], ['birth_date', "TEXT NOT NULL DEFAULT ''"], ['specialty', "TEXT NOT NULL DEFAULT ''"]]) {
  if (!patientColumns.includes(column)) db.exec(`ALTER TABLE patients ADD COLUMN ${column} ${definition}`)
}

const patientCount = db.prepare('SELECT COUNT(*) AS total FROM patients').get().total
if (patientCount === 0) {
  const insert = db.prepare(`INSERT INTO patients (initials, name, phone, exam, problem, urgency, reason, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
  const seed = [
    ['MA', 'Maria Aparecida', '5511999990001', 'Ultrassonografia abdominal', 'Dor abdominal persistente', 'Alta', 'Dor persistente', 'Aguardando contato'],
    ['JS', 'Joao da Silva', '5511999990002', 'Consulta cardiologica', 'Dor no peito e falta de ar', 'Alta', 'Encaminhamento prioritario', 'Aguardando contato'],
    ['RS', 'Rosa Santos', '5511999990003', 'Mamografia bilateral', 'Acompanhamento mamário', 'Media', 'Rotina de acompanhamento', 'Confirmado'],
    ['CL', 'Carlos Lima', '5511999990004', 'Ressonancia magnetica', 'Dor lombar persistente', 'Media', 'Laudo recebido em 22/08', 'Aguardando contato'],
  ]
  db.exec('BEGIN')
  try {
    seed.forEach((row) => insert.run(...row))
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

const appointmentCount = db.prepare('SELECT COUNT(*) AS total FROM appointments').get().total
if (appointmentCount === 0) {
  const insert = db.prepare(`INSERT INTO appointments (date, doctor, specialty, problems, time, location, capacity)
    VALUES (?, ?, ?, ?, ?, ?, ?)`)
  const seed = [
    ['2026-08-28', 'Dra. Helena Costa', 'Oftalmologista', 'Alteracao visual, dor ocular', '08:00 - 12:00', 'CMCE - Sala 2', 20],
    ['2026-09-04', 'Dr. Rafael Mendes', 'Cardiologista', 'Dor no peito, falta de ar', '08:00 - 12:00', 'CMCE - Sala 4', 24],
    ['2026-09-15', 'Dra. Paula Ribeiro', 'Mastologista', 'Acompanhamento mamario, nodulo mamario', '13:00 - 17:00', 'CMCE - Sala 1', 16],
  ]
  db.exec('BEGIN')
  try {
    seed.forEach((row) => insert.run(...row))
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

// Mantém a associação de demonstração que já existia na interface.
db.prepare('INSERT OR IGNORE INTO queue_entries (appointment_id, patient_id) SELECT 2, 2 WHERE EXISTS (SELECT 1 FROM appointments WHERE id = 2) AND EXISTS (SELECT 1 FROM patients WHERE id = 2)') .run()

export function listPatients() {
  return db.prepare('SELECT id, initials, name, cpf, birth_date AS birthDate, phone, exam, specialty, problem, urgency, reason, status FROM patients ORDER BY created_at DESC, id DESC').all()
}
export function createPatient(patient) {
  const initials = patient.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0].toUpperCase()).join('')
  const result = db.prepare(`INSERT INTO patients (initials, name, cpf, birth_date, phone, exam, specialty, problem, urgency, reason, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      initials, patient.name.trim(), patient.cpf || '', patient.birthDate || '', patient.phone || '', patient.exam.trim(),
      patient.specialty || '', patient.problem || '', patient.urgency || 'Media', patient.reason || 'Novo cadastro',
      patient.status || 'Aguardando contato'
    )
  const patientId = Number(result.lastInsertRowid)
  const savedPatient = db.prepare('SELECT id, initials, name, cpf, birth_date AS birthDate, phone, exam, specialty, problem, urgency, reason, status FROM patients WHERE id = ?').get(patientId)
  const matchingAppointment = db.prepare(`SELECT a.id, a.capacity,
    (SELECT COUNT(*) FROM queue_entries q WHERE q.appointment_id = a.id) AS occupied
    FROM appointments a WHERE a.date >= date('now')
    ORDER BY a.date, a.time`).all().find((appointment) => {
      const agenda = db.prepare('SELECT specialty FROM appointments WHERE id = ?').get(appointment.id)
      return normalizeSpecialty(agenda?.specialty) === normalizeSpecialty(savedPatient.specialty) && appointment.occupied < appointment.capacity
    })
  if (matchingAppointment) {
    addQueueEntry(matchingAppointment.id, patientId)
    return { ...savedPatient, assignedAppointmentId: matchingAppointment.id }
  }
  return savedPatient
}
export function deletePatient(id) {
  return db.prepare('DELETE FROM patients WHERE id = ?').run(id).changes > 0
}
export function listAppointments() {
  return db.prepare('SELECT id, date, doctor, specialty, problems, time, location, capacity FROM appointments ORDER BY date, time').all()
}
const normalizeSpecialty = (value) => String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()

export function createAppointment(item) {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = db.prepare(`INSERT INTO appointments (date, doctor, specialty, problems, time, location, capacity)
      VALUES (?, ?, ?, ?, ?, ?, ?)`).run(item.date, item.doctor.trim(), item.specialty.trim(), item.problems || '', item.time.trim(), item.location.trim(), Number(item.capacity))
    const appointmentId = Number(result.lastInsertRowid)
    const candidates = db.prepare(`SELECT p.id FROM patients p
      WHERE NOT EXISTS (SELECT 1 FROM queue_entries q WHERE q.patient_id = p.id)
      ORDER BY CASE p.urgency WHEN 'Alta' THEN 0 WHEN 'Media' THEN 1 ELSE 2 END,
      p.created_at ASC, p.id ASC`).all()
    const insertQueue = db.prepare('INSERT OR IGNORE INTO queue_entries (appointment_id, patient_id) VALUES (?, ?)')
    const allocatedPatientIds = []
    for (const candidate of candidates) {
      if (allocatedPatientIds.length >= Number(item.capacity)) break
      const patient = db.prepare('SELECT specialty FROM patients WHERE id = ?').get(candidate.id)
      if (normalizeSpecialty(patient?.specialty) !== normalizeSpecialty(item.specialty)) continue
      insertQueue.run(appointmentId, candidate.id)
      allocatedPatientIds.push(candidate.id)
    }
    db.exec('COMMIT')
    const appointment = db.prepare('SELECT id, date, doctor, specialty, problems, time, location, capacity FROM appointments WHERE id = ?').get(appointmentId)
    return { ...appointment, allocatedPatientIds }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function listWaitingPatients() {
  return db.prepare(`SELECT p.id, p.initials, p.name, p.cpf, p.birth_date AS birthDate, p.phone,
    p.exam, p.specialty, p.problem, p.urgency, p.reason, p.status, p.created_at AS waitingSince
    FROM patients p
    WHERE NOT EXISTS (SELECT 1 FROM queue_entries q WHERE q.patient_id = p.id)
    ORDER BY CASE p.urgency WHEN 'Alta' THEN 0 WHEN 'Media' THEN 1 ELSE 2 END,
    p.created_at ASC, p.id ASC`).all()
}
export function deleteAppointment(id) {
  return db.prepare('DELETE FROM appointments WHERE id = ?').run(id).changes > 0
}
export function listQueues() {
  return db.prepare('SELECT appointment_id AS appointmentId, patient_id AS patientId FROM queue_entries ORDER BY id').all()
}
export function addQueueEntry(appointmentId, patientId) {
  db.prepare('INSERT OR IGNORE INTO queue_entries (appointment_id, patient_id) VALUES (?, ?)').run(appointmentId, patientId)
  return db.prepare('SELECT appointment_id AS appointmentId, patient_id AS patientId FROM queue_entries WHERE appointment_id = ? AND patient_id = ?').get(appointmentId, patientId)
}
export function removeQueueEntry(appointmentId, patientId) {
  return db.prepare('DELETE FROM queue_entries WHERE appointment_id = ? AND patient_id = ?').run(appointmentId, patientId).changes > 0
}
