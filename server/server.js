import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import {
  addQueueEntry,
  createAppointment,
  createPatient,
  db,
  deleteAppointment,
  deletePatient,
  listAppointments,
  listPatients,
  listQueues,
  listWaitingPatients,
  removeQueueEntry,
} from './database.js'

const app = express()
const port = process.env.PORT || 3001
const hasWhatsAppCredentials = Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID)

app.use(cors())
app.use(express.json({ limit: '1mb' }))

app.get('/api/health', (_request, response) => {
  response.json({ ok: true, database: 'sqlite', whatsappConfigured: hasWhatsAppCredentials })
})

app.get('/api/patients', (_request, response) => response.json(listPatients()))
app.get('/api/waiting-list', (_request, response) => response.json(listWaitingPatients()))
app.post('/api/patients', (request, response) => {
  const { name, exam } = request.body || {}
  if (typeof name !== 'string' || !name.trim() || typeof exam !== 'string' || !exam.trim()) {
    return response.status(400).json({ error: 'Informe o nome do paciente e o exame solicitado.' })
  }
  return response.status(201).json(createPatient(request.body))
})
app.delete('/api/patients/:id', (request, response) => {
  const id = Number(request.params.id)
  if (!Number.isInteger(id) || id <= 0) return response.status(400).json({ error: 'ID inválido.' })
  if (!deletePatient(id)) return response.status(404).json({ error: 'Paciente não encontrado.' })
  return response.sendStatus(204)
})

app.get('/api/appointments', (_request, response) => response.json(listAppointments()))
app.post('/api/appointments', (request, response) => {
  const item = request.body || {}
  const required = ['date', 'doctor', 'specialty', 'time', 'location']
  if (required.some((field) => typeof item[field] !== 'string' || !item[field].trim()) ||
      !Number.isInteger(Number(item.capacity)) || Number(item.capacity) < 1) {
    return response.status(400).json({ error: 'Preencha todos os campos e informe uma capacidade válida.' })
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return response.status(400).json({ error: 'Data inválida.' })
  return response.status(201).json(createAppointment(item))
})
app.delete('/api/appointments/:id', (request, response) => {
  const id = Number(request.params.id)
  if (!Number.isInteger(id) || id <= 0) return response.status(400).json({ error: 'ID inválido.' })
  if (!deleteAppointment(id)) return response.status(404).json({ error: 'Agenda não encontrada.' })
  return response.sendStatus(204)
})

app.get('/api/queues', (_request, response) => response.json(listQueues()))
app.post('/api/appointments/:id/queue', (request, response) => {
  const appointmentId = Number(request.params.id)
  const patientId = Number(request.body?.patientId)
  if (!Number.isInteger(appointmentId) || !Number.isInteger(patientId) || appointmentId <= 0 || patientId <= 0) {
    return response.status(400).json({ error: 'Agenda ou paciente inválido.' })
  }
  try {
    return response.status(201).json(addQueueEntry(appointmentId, patientId))
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_FOREIGNKEY') return response.status(404).json({ error: 'Agenda ou paciente não encontrado.' })
    throw error
  }
})
app.delete('/api/appointments/:appointmentId/queue/:patientId', (request, response) => {
  const appointmentId = Number(request.params.appointmentId)
  const patientId = Number(request.params.patientId)
  if (!removeQueueEntry(appointmentId, patientId)) return response.status(404).json({ error: 'Vínculo não encontrado.' })
  return response.sendStatus(204)
})

app.post('/api/whatsapp/send', async (request, response) => {
  const { to, patientName, doctor, date, time, location } = request.body
  if (!to || !patientName || !doctor || !date || !time || !location) {
    return response.status(400).json({ error: 'Informe telefone, paciente, médico, data, horário e local.' })
  }
  const message = `Olá, ${patientName}! Seu atendimento no CMCE foi agendado. Médico: ${doctor}. Data: ${date}. Horário: ${time}. Local: ${location}. Responda 1 para confirmar, 2 para não comparecer ou 3 para reagendar.`
  if (!hasWhatsAppCredentials) {
    return response.json({ simulated: true, message, status: 'Mensagem simulada. Configure o .env para enviar pela Meta.' })
  }
  try {
    const apiVersion = process.env.WHATSAPP_API_VERSION || 'v23.0'
    const url = `https://graph.facebook.com/${apiVersion}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
    const apiResponse = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messaging_product: 'whatsapp', to, type: 'text', text: { body: message } }),
    })
    const data = await apiResponse.json()
    if (!apiResponse.ok) return response.status(apiResponse.status).json({ error: data.error?.message || 'A Meta recusou o envio.' })
    return response.json({ simulated: false, messageId: data.messages?.[0]?.id, status: 'Mensagem enviada.' })
  } catch (error) {
    return response.status(502).json({ error: `Não foi possível conectar à Meta: ${error.message}` })
  }
})

app.get('/api/whatsapp/webhook', (request, response) => {
  const mode = request.query['hub.mode']
  const token = request.query['hub.verify_token']
  const challenge = request.query['hub.challenge']
  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) return response.status(200).send(challenge)
  return response.sendStatus(403)
})
app.post('/api/whatsapp/webhook', (request, response) => {
  console.log('Atualização recebida do WhatsApp:', JSON.stringify(request.body))
  response.sendStatus(200)
})

app.use((error, _request, response, _next) => {
  console.error('Erro na API:', error)
  response.status(500).json({ error: 'Erro interno do servidor.' })
})

app.listen(port, () => console.log(`CMCE Conecta API em http://localhost:${port}`))
process.on('SIGINT', () => { db.close(); process.exit(0) })
process.on('SIGTERM', () => { db.close(); process.exit(0) })
