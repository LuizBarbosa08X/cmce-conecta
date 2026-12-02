const base = 'http://localhost:3001'
const assert = (condition, message) => { if (!condition) throw new Error(message) }

const health = await (await fetch(`${base}/api/health`)).json()
assert(health.ok && health.database === 'sqlite', 'Health/database failed')

const patientResponse = await fetch(`${base}/api/patients`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: 'Paciente Teste Persistencia',
    cpf: '123.456.789-00',
    birthDate: '14/06/1978',
    phone: '(88) 99999-0000',
    exam: 'Ultrassonografia abdominal',
    specialty: 'Gastroenterologia',
    problem: 'Dor abdominal persistente',
    urgency: 'Alta',
  }),
})
const patient = await patientResponse.json()
assert(patientResponse.status === 201, `Patient create failed: ${JSON.stringify(patient)}`)
assert(patient.cpf === '123.456.789-00' && patient.birthDate === '14/06/1978' && patient.specialty === 'Gastroenterologia', 'Patient document fields were not saved')
const patients = await (await fetch(`${base}/api/patients`)).json()
assert(patients.some((item) => item.id === patient.id && item.cpf === patient.cpf), 'Patient data was not persisted')
await fetch(`${base}/api/patients/${patient.id}`, { method: 'DELETE' })

const appointmentResponse = await fetch(`${base}/api/appointments`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    date: '2027-01-20',
    doctor: 'Dra. Teste',
    specialty: 'Clínica geral',
    problems: 'Avaliação geral',
    time: '08:00 - 12:00',
    location: 'CMCE - Sala teste',
    capacity: 5,
  }),
})
const appointment = await appointmentResponse.json()
assert(appointmentResponse.status === 201, `Appointment create failed: ${JSON.stringify(appointment)}`)

const queueResponse = await fetch(`${base}/api/appointments/${appointment.id}/queue`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ patientId: 1 }),
})
assert(queueResponse.status === 201, 'Queue link create failed')

const queues = await (await fetch(`${base}/api/queues`)).json()
assert(queues.some((item) => item.appointmentId === appointment.id && item.patientId === 1), 'Queue link was not persisted')

await fetch(`${base}/api/appointments/${appointment.id}/queue/1`, { method: 'DELETE' })
await fetch(`${base}/api/appointments/${appointment.id}`, { method: 'DELETE' })
const waitlistPatients = []
for (const [name, urgency] of [['Teste Espera Baixa', 'Baixa'], ['Teste Espera Alta', 'Alta'], ['Teste Espera Media', 'Media']]) {
  const response = await fetch(`${base}/api/patients`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, exam: 'Consulta neurologica', specialty: 'Neurologia', urgency }),
  })
  const saved = await response.json()
  assert(response.status === 201, `Waitlist patient create failed: ${JSON.stringify(saved)}`)
  waitlistPatients.push(saved)
}
const waitlistAppointmentResponse = await fetch(`${base}/api/appointments`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ date: '2027-02-15', doctor: 'Dra. Teste Neurologia', specialty: 'Neurologia', problems: 'Avaliacao neurologica', time: '08:00 - 12:00', location: 'CMCE - Sala teste', capacity: 2 }),
})
const waitlistAppointment = await waitlistAppointmentResponse.json()
assert(waitlistAppointmentResponse.status === 201, 'Waitlist appointment create failed')
assert(waitlistAppointment.allocatedPatientIds.length === 2, 'Appointment should allocate exactly two available slots')
assert(waitlistAppointment.allocatedPatientIds[0] === waitlistPatients[1].id && waitlistAppointment.allocatedPatientIds[1] === waitlistPatients[2].id, 'Urgency and registration order were not respected')
const waitingAfterAllocation = await (await fetch(`${base}/api/waiting-list`)).json()
assert(waitingAfterAllocation.some((item) => item.id === waitlistPatients[0].id), 'Unallocated patient should remain waiting')
assert(!waitingAfterAllocation.some((item) => waitlistAppointment.allocatedPatientIds.includes(item.id)), 'Allocated patients should leave waiting list')
await fetch(`${base}/api/appointments/${waitlistAppointment.id}`, { method: 'DELETE' })
for (const item of waitlistPatients) await fetch(`${base}/api/patients/${item.id}`, { method: 'DELETE' })

const existingAgendaResponse = await fetch(`${base}/api/appointments`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ date: '2027-03-10', doctor: 'Dr. Teste Dermato', specialty: 'Dermatologia', problems: 'Avaliacao dermatologica', time: '08:00 - 12:00', location: 'CMCE - Sala teste', capacity: 1 }),
})
const existingAgenda = await existingAgendaResponse.json()
const directPatientResponse = await fetch(`${base}/api/patients`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'Teste Entrada Direta', exam: 'Consulta dermatologica', specialty: 'Dermatologia', urgency: 'Alta' }),
})
const directPatient = await directPatientResponse.json()
assert(directPatient.assignedAppointmentId === existingAgenda.id, 'New patient should be linked directly to an existing matching agenda')
await fetch(`${base}/api/appointments/${existingAgenda.id}`, { method: 'DELETE' })
await fetch(`${base}/api/patients/${directPatient.id}`, { method: 'DELETE' })
console.log('OK: patient persistence, queue, automatic waitlist allocation, urgency order and remaining waitlist')
