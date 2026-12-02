import { useEffect, useState } from "react";
import "./App.css";

const monthNames = [
  "Janeiro",
  "Fevereiro",
  "Marco",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];
const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sab"];
const formatDate = (date) => date.toISOString().slice(0, 10);
const normalizeText = (value) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const specialtyProblems = {
  cardiologista: "Dor no peito, falta de ar",
  mastologista: "Acompanhamento mamario, nodulo mamario",
  oftalmologista: "Alteracao visual, dor ocular",
  ginecologista: "Acompanhamento ginecologico",
  neurologista: "Dor de cabeca, tontura",
};
const inferProblems = (specialty) => specialtyProblems[normalizeText(specialty)] || "Avaliacao especializada";

function NavIcon({ name }) {
  const common = { width: 17, height: 17, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  const paths = {
    "Visao geral": <><path d="M3.5 12 12 4l8.5 8-8.5 8-8.5-8Z" /><circle cx="12" cy="12" r="2.2" /></>,
    "Fila de pacientes": <><path d="M8 6h12M8 12h12M8 18h12" /><circle cx="4" cy="6" r=".8" fill="currentColor" /><circle cx="4" cy="12" r=".8" fill="currentColor" /><circle cx="4" cy="18" r=".8" fill="currentColor" /></>,
    "Lista de espera": <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.5 2" /></>,
    "Agenda medica": <><rect x="3.5" y="5" width="17" height="16" rx="2" /><path d="M7.5 3v4M16.5 3v4M3.5 9.5h17M8 13h3M8 16.5h3" /></>,
    Documentos: <><path d="M7 3.5h7l5 5V20a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 20V5a1.5 1.5 0 0 1 2-1.5Z" /><path d="M14 3.8V9h5M8.5 13h7M8.5 16.5h7" /></>,
    Mensagens: <><path d="M20.5 11.5a8.3 8.3 0 0 1-12.2 7.3L3.5 20l1.2-4.2a8.3 8.3 0 1 1 15.8-4.3Z" /><path d="M8 11.5h8M8 8.5h5" /></>,
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function Calendar({
  appointments,
  selectedDate,
  setSelectedDate,
  month,
  setMonth,
}) {
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = Array.from({ length: firstDay + daysInMonth }, (_, index) =>
    index < firstDay ? null : index - firstDay + 1,
  );
  const appointmentsOn = (day) =>
    appointments.filter(
      (item) => item.date === formatDate(new Date(year, monthIndex, day)),
    );
  const changeMonth = (amount) =>
    setMonth(
      (current) =>
        new Date(current.getFullYear(), current.getMonth() + amount, 1),
    );

  return (
    <div className="calendar-wrap">
      <div className="calendar-header">
        <button className="calendar-arrow" onClick={() => changeMonth(-1)}>
          ‹
        </button>
        <h3>
          {monthNames[monthIndex]} <span>{year}</span>
        </h3>
        <button className="calendar-arrow" onClick={() => changeMonth(1)}>
          ›
        </button>
        <button
          className="today-button"
          onClick={() => setMonth(new Date(2026, 7, 1))}
        >
          Hoje
        </button>
      </div>
      <div className="calendar-grid calendar-weekdays">
        {weekDays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <div className="calendar-grid calendar-days">
        {cells.map((day, index) => {
          const date = day ? formatDate(new Date(year, monthIndex, day)) : "";
          const items = day ? appointmentsOn(day) : [];
          return (
            <button
              className={`calendar-day ${date === selectedDate ? "selected" : ""} ${date === "2026-08-27" ? "today" : ""}`}
              key={`${date}-${index}`}
              onClick={() => day && setSelectedDate(date)}
              disabled={!day}
            >
              <span>{day}</span>
              {items.length > 0 && (
                <div className="event-dots">
                  {items.slice(0, 3).map((item) => (
                    <i key={item.id} title={item.doctor} />
                  ))}
                </div>
              )}
              {items.length > 0 && (
                <small>
                  {items.length} medico{items.length > 1 ? "s" : ""}
                </small>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function AppointmentForm({ selectedDate, onClose, onSave }) {
  const [form, setForm] = useState({
    date: selectedDate,
    doctor: "",
    specialty: "",
    time: "",
    location: "",
    capacity: "",
  });
  const update = (field, value) =>
    setForm((current) => ({ ...current, [field]: value }));
  const submit = (event) => {
    event.preventDefault();
    if (Object.values(form).some((value) => !String(value).trim())) return;
    onSave({ ...form, problems: inferProblems(form.specialty), capacity: Number(form.capacity) });
    onClose();
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form
        className="modal appointment-form"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
      >
        <button type="button" className="modal-close" onClick={onClose}>
          ×
        </button>
        <p className="eyebrow">NOVA AGENDA</p>
        <h2>Cadastrar visita médica</h2>
        <p className="modal-copy">
          Informe quando o médico estará no CMCE e qual será a capacidade de
          atendimento.
        </p>
        <label>
          Data da visita
          <input
            required
            type="date"
            value={form.date}
            onChange={(event) => update("date", event.target.value)}
          />
        </label>
        <label>
          Nome do médico
          <input
            required
            value={form.doctor}
            onChange={(event) => update("doctor", event.target.value)}
            placeholder="Ex.: Dr. Carlos Oliveira"
          />
        </label>
        <label>
          Especialidade
          <input
            required
            value={form.specialty}
            onChange={(event) => update("specialty", event.target.value)}
            placeholder="Ex.: Neurologista"
          />
        </label>
        <div className="form-row">
          <label>
            Horário
            <input
              required
              value={form.time}
              onChange={(event) => update("time", event.target.value)}
              placeholder="08:00 - 12:00"
            />
          </label>
          <label>
            Vagas
            <input
              required
              type="number"
              min="1"
              value={form.capacity}
              onChange={(event) => update("capacity", event.target.value)}
              placeholder="24"
            />
          </label>
        </div>
        <label>
          Local de atendimento
          <input
            required
            value={form.location}
            onChange={(event) => update("location", event.target.value)}
            placeholder="CMCE - Sala 3"
          />
        </label>
        <button className="primary-button form-submit" type="submit">
          Salvar na agenda
        </button>
      </form>
    </div>
  );
}

function QueueTools({ search, setSearch, urgency, setUrgency }) {
  return <div className="queue-tools"><label className="search-field"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar paciente..." /></label><select value={urgency} onChange={(event) => setUrgency(event.target.value)}><option value="Todos">Todas as prioridades</option><option value="Alta">Alta urgencia</option><option value="Media">Media urgencia</option></select></div>
}

function DocumentsView({ showToast, onSavePatient }) {
  const [document, setDocument] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [approved, setApproved] = useState(false);
  const [extractedData, setExtractedData] = useState({ name: "Maria Aparecida", cpf: "", birthDate: "14/06/1978", phone: "", exam: "Ultrassonografia abdominal", problem: "Dor abdominal persistente", urgency: "Alta", specialty: "Gastroenterologia" });
  const updateExtracted = (field, value) => setExtractedData((current) => ({ ...current, [field]: value }));

  const uploadDocument = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setDocument(file);
    setApproved(false);
    setProcessing(true);
    window.setTimeout(() => setProcessing(false), 1300);
  };

  return <div className="documents-workspace">
    <label className="upload-zone"><input type="file" accept="application/pdf,image/png,image/jpeg" onChange={uploadDocument} /><span className="upload-icon">↑</span><strong>{document ? "Trocar ficha" : "Anexar ficha de referência"}</strong><small>PDF, JPG ou PNG · até 10 MB</small></label>
    {processing && <div className="processing-box"><span className="loading-dot" /><div><strong>A IA está lendo sua ficha...</strong><small>Extraindo informações do documento</small></div></div>}
    {document && !processing && <div className="review-area"><div className="file-preview"><div className="pdf-sheet"><span>PDF</span><strong>{document.name}</strong><small>Documento anexado</small><div className="fake-lines" /></div></div><div className="extracted-form"><div className="review-heading"><div><p className="eyebrow">LEITURA CONCLUÍDA</p><h3>Revise os dados extraídos</h3><p>Confirme as informações antes de enviar o paciente para a fila.</p></div><span className="confidence">94% confiança</span></div>{Object.entries(extractedData).map(([field, value]) => <label key={field}>{({ name: "Nome completo", cpf: "CPF", birthDate: "Data de nascimento", phone: "Telefone", exam: "Exame solicitado", problem: "Problema relatado", urgency: "Urgência", specialty: "Especialidade" })[field]}{field === "urgency" ? <select value={value} onChange={(event) => updateExtracted(field, event.target.value)}><option value="Alta">Alta</option><option value="Media">Média</option><option value="Baixa">Baixa</option></select> : <input value={value} onChange={(event) => updateExtracted(field, event.target.value)} />}</label>)}<div className="review-actions"><button className="outline-button" onClick={() => { setDocument(null); showToast("Ficha removida."); }}>Descartar</button><button className="primary-button" disabled={approved || !extractedData.name.trim() || !extractedData.exam.trim()} onClick={async () => { const saved = await onSavePatient({ ...extractedData, reason: "Cadastro realizado a partir de ficha digitalizada" }); if (saved) { setApproved(true); showToast("Ficha aprovada e paciente salvo no banco de dados."); } }}>{approved ? "Paciente cadastrado" : "Aprovar e cadastrar paciente"}</button></div></div></div>}
    {!document && !processing && <div className="document-empty"><span>AI</span><strong>A IA preencherá os dados da ficha</strong><p>Depois da leitura, você poderá revisar cada informação antes de aprovar.</p></div>}
  </div>;
}

function App() {
  const [activeView, setActiveView] = useState("Visao geral");
  const [showAddPatient, setShowAddPatient] = useState(false);
  const [showAppointmentForm, setShowAppointmentForm] = useState(false);
  const [sentPatients, setSentPatients] = useState([]);
  const [patients, setPatients] = useState([]);
  const [waitingPatients, setWaitingPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [doctorQueues, setDoctorQueues] = useState({});
  const [newPatient, setNewPatient] = useState({ name: "", cpf: "", birthDate: "", phone: "", exam: "", specialty: "", problem: "", urgency: "Media", reason: "" });
  const [selectedDate, setSelectedDate] = useState("2026-08-28");
  const [selectedDoctorId, setSelectedDoctorId] = useState(null);
  const [patientSearch, setPatientSearch] = useState("");
  const [urgencyFilter, setUrgencyFilter] = useState("Todos");
  const [toast, setToast] = useState("");
  const [recentlyAddedPatientId, setRecentlyAddedPatientId] = useState(null);
  const [messageLog, setMessageLog] = useState([]);
  const [month, setMonth] = useState(new Date());
  useEffect(() => {
    let active = true;
    Promise.all(["/api/patients", "/api/appointments", "/api/queues", "/api/waiting-list"].map((url) => fetch(url).then((response) => { if (!response.ok) throw new Error("Falha ao carregar dados"); return response.json(); })))
      .then(([patientData, appointmentData, queueData, waitingData]) => {
        if (!active) return;
        setPatients(patientData);
        setWaitingPatients(waitingData);
        setAppointments(appointmentData);
        setDoctorQueues(queueData.reduce((queues, entry) => ({ ...queues, [entry.appointmentId]: [...(queues[entry.appointmentId] || []), entry.patientId] }), {}));
        if (appointmentData.length) {
          const firstDate = appointmentData[0].date;
          setSelectedDate(firstDate);
          setMonth(new Date(`${firstDate}T12:00:00`));
        }
      })
      .catch(() => { if (active) setToast("Não foi possível carregar os dados salvos. Verifique se a API está ativa."); });
    return () => { active = false; };
  }, []);
  const selectedAppointments = appointments.filter(
    (item) => item.date === selectedDate,
  );
  const selectedDoctor =
    appointments.find((item) => item.id === selectedDoctorId) ||
    selectedAppointments[0];
  const compatiblePatients = selectedDoctor
    ? patients.filter((patient) =>
        normalizeText(patient.specialty || "") ===
        normalizeText(selectedDoctor.specialty || ""),
      )
    : [];
  const queuedPatientIds = selectedDoctor ? doctorQueues[selectedDoctor.id] || [] : [];
  const queuedPatients = compatiblePatients.filter((patient) => queuedPatientIds.includes(patient.id));
  const assignedPatientIds = Object.values(doctorQueues).flat();
  const availablePatients = compatiblePatients.filter((patient) => !assignedPatientIds.includes(patient.id));
  const filteredPatients = patients.filter((patient) => (urgencyFilter === "Todos" || patient.urgency === urgencyFilter) && normalizeText(`${patient.name} ${patient.exam} ${patient.problem}`).includes(normalizeText(patientSearch)));
  const showToast = (message) => { setToast(message); window.setTimeout(() => setToast(""), 3000); };
  const removePatientFromQueue = async (patientId) => {
    try {
      const response = await fetch(`/api/appointments/${selectedDoctor.id}/queue/${patientId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Falha ao remover vínculo");
      setDoctorQueues((current) => ({ ...current, [selectedDoctor.id]: (current[selectedDoctor.id] || []).filter((id) => id !== patientId) }));
      const waitingResponse = await fetch("/api/waiting-list");
      if (waitingResponse.ok) setWaitingPatients(await waitingResponse.json());
    } catch { showToast("Não foi possível retirar o paciente da fila."); }
  };
  const sendWhatsApp = async (patientId, appointment = selectedDoctor) => {
    const patient = patients.find((item) => item.id === patientId);
    if (!patient || !appointment) return;
    try {
      const response = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: patient.phone,
          patientName: patient.name,
          doctor: appointment.doctor,
          date: new Date(`${appointment.date}T12:00:00`).toLocaleDateString("pt-BR"),
          time: appointment.time,
          location: appointment.location,
        }),
      });
      if (!response.ok) throw new Error("Falha no envio");
      setSentPatients((current) =>
        current.includes(patientId) ? current : [...current, patientId],
      );
      setMessageLog((current) => [{ id: Date.now(), patient: patient.name, status: "Enviado", date: new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) }, ...current]);
      showToast(`Mensagem preparada para ${patient.name}.`);
    } catch {
      window.alert(
        "Não foi possível enviar agora. Inicie o backend com npm run server.",
      );
    }
  };
  const addPatientToQueue = async (patientId) => {
    if (!selectedDoctor || (doctorQueues[selectedDoctor.id] || []).includes(patientId)) return;
    try {
      const response = await fetch(`/api/appointments/${selectedDoctor.id}/queue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ patientId }) });
      if (!response.ok) throw new Error("Falha ao vincular paciente");
      setDoctorQueues((current) => ({ ...current, [selectedDoctor.id]: [...(current[selectedDoctor.id] || []), patientId] }));
      setRecentlyAddedPatientId(patientId);
      window.setTimeout(() => setRecentlyAddedPatientId(null), 5000);
      showToast(`${patients.find((patient) => patient.id === patientId)?.name} adicionado à fila.`);
    } catch { showToast("Não foi possível adicionar o paciente à fila."); }
  };
  const removePatient = async (patientId) => {
    try {
      const response = await fetch(`/api/patients/${patientId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Falha ao excluir paciente");
      setPatients((current) => current.filter((patient) => patient.id !== patientId));
      setDoctorQueues((current) => Object.fromEntries(Object.entries(current).map(([id, ids]) => [id, ids.filter((id) => id !== patientId)])));
      setWaitingPatients((current) => current.filter((patient) => patient.id !== patientId));
      showToast("Paciente removido.");
    } catch { showToast("Não foi possível remover o paciente."); }
  };
  const persistPatient = async (patientData) => {
    if (!patientData.name?.trim() || !patientData.exam?.trim()) { showToast("Informe o nome completo e o exame solicitado."); return false; }
    try {
      const response = await fetch("/api/patients", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patientData) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Falha ao cadastrar paciente");
      setPatients((current) => [data, ...current]);
      if (data.assignedAppointmentId) {
        setDoctorQueues((current) => ({ ...current, [data.assignedAppointmentId]: [...(current[data.assignedAppointmentId] || []), data.id] }));
      }
      const waitingResponse = await fetch("/api/waiting-list");
      if (waitingResponse.ok) setWaitingPatients(await waitingResponse.json());
      return true;
    } catch (error) { showToast(error.message || "Não foi possível cadastrar o paciente."); return false; }
  };
  const savePatient = async () => {
    const saved = await persistPatient(newPatient);
    if (!saved) return;
    setNewPatient({ name: "", cpf: "", birthDate: "", phone: "", exam: "", specialty: "", problem: "", urgency: "Media", reason: "" });
    setShowAddPatient(false);
    showToast("Paciente cadastrado e salvo no banco de dados.");
  };
  const addAppointment = async (appointment) => {
    try {
      const response = await fetch("/api/appointments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(appointment) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Falha ao salvar agenda");
      setAppointments((current) => [...current, data]);
      if (data.allocatedPatientIds?.length) {
        setDoctorQueues((current) => ({ ...current, [data.id]: data.allocatedPatientIds }));
        const waitingResponse = await fetch("/api/waiting-list");
        if (waitingResponse.ok) setWaitingPatients(await waitingResponse.json());
      }
      setSelectedDoctorId(data.id);
      setSelectedDate(data.date);
      setMonth(new Date(`${data.date}T12:00:00`));
      showToast(data.allocatedPatientIds?.length ? `Agenda criada: ${data.allocatedPatientIds.length} paciente(s) encaminhado(s) automaticamente.` : "Agenda médica salva. Não havia pacientes compatíveis na lista de espera.");
    } catch (error) { showToast(error.message || "Não foi possível salvar a agenda."); }
  };
  const deleteAppointment = async (appointmentId) => {
    try {
      const response = await fetch(`/api/appointments/${appointmentId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Falha ao excluir agenda");
      setAppointments((current) => current.filter((entry) => entry.id !== appointmentId));
      setDoctorQueues((current) => { const next = { ...current }; delete next[appointmentId]; return next; });
      const waitingResponse = await fetch("/api/waiting-list");
      if (waitingResponse.ok) setWaitingPatients(await waitingResponse.json());
      if (selectedDoctorId === appointmentId) setSelectedDoctorId(null);
      showToast("Agenda removida.");
    } catch { showToast("Não foi possível remover a agenda."); }
  };
  const selectedLabel = new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
    "pt-BR",
    { day: "2-digit", month: "long", year: "numeric" },
  );

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">+</span>
          <span>
            CMCE
            <br />
            <b>Conecta</b>
          </span>
        </div>
        <div className="workspace-label">GESTAO DE ATENDIMENTOS</div>
        <nav>
          {[
            "Visao geral",
            "Fila de pacientes",
            "Lista de espera",
            "Agenda medica",
            "Documentos",
            "Mensagens",
          ].map((item) => (
            <button
              className={activeView === item ? "nav-item active" : "nav-item"}
              onClick={() => setActiveView(item)}
              key={item}
            >
              <span className="nav-icon">
                <NavIcon name={item} />
              </span>
              {item}
              {item === "Mensagens" && <span className="nav-badge">3</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-icon">?</div>
          <div>
            <strong>Precisa de ajuda?</strong>
            <small>Fale com o suporte</small>
          </div>
        </div>
      </aside>
      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            CMCE Conecta <span>/</span> {activeView}
          </div>
          <div className="header-actions">
            <button className="icon-button">⌕</button>
            <button className="icon-button notification">
              ♧<i />
            </button>
            <div className="profile">
              <div className="avatar">AS</div>
              <div>
                <strong>Ana Souza</strong>
                <small>Administradora</small>
              </div>
              <span>⌄</span>
            </div>
          </div>
        </header>
        <div className="page-wrap">
          <section className="welcome">
            <div>
              <p className="eyebrow">QUARTA-FEIRA, 27 DE AGOSTO DE 2026</p>
              <h1>
                {activeView === "Agenda medica"
                  ? "Agenda dos médicos"
                  : "Bom dia, Ana."}
              </h1>
              <p className="subtitle">
                {activeView === "Agenda medica"
                  ? "Visualize os dias de atendimento e organize as próximas visitas."
                  : "Aqui esta o resumo dos atendimentos do CMCE hoje."}
              </p>
            </div>
            {activeView !== "Agenda medica" && (
              <button
                className="primary-button"
                onClick={() => setShowAddPatient(true)}
              >
                <span>+</span> Adicionar paciente
              </button>
            )}
          </section>
          {activeView === "Agenda medica" ? (
            <section className="agenda-layout">
              <div className="panel calendar-panel">
                <Calendar
                  appointments={appointments}
                  selectedDate={selectedDate}
                  setSelectedDate={(date) => {
                    setSelectedDate(date);
                    setSelectedDoctorId(null);
                  }}
                  month={month}
                  setMonth={setMonth}
                />
              </div>
              <div className="agenda-details">
                <div className="panel day-panel">
                  <div className="panel-heading">
                    <div>
                      <p className="eyebrow">DIA SELECIONADO</p>
                      <h2>{selectedLabel}</h2>
                      <p>
                        {selectedAppointments.length
                          ? `${selectedAppointments.length} agenda${selectedAppointments.length > 1 ? "s" : ""} cadastrada${selectedAppointments.length > 1 ? "s" : ""}`
                          : "Nenhum médico cadastrado neste dia"}
                      </p>
                    </div>
                    <button
                      className="primary-button"
                      onClick={() => setShowAppointmentForm(true)}
                    >
                      <span>+</span> Adicionar médico
                    </button>
                  </div>
                  {selectedAppointments.length ? (
                    selectedAppointments.map((item) => (
                      <div
                        className={`appointment-detail ${selectedDoctorId === item.id ? "doctor-selected" : ""}`}
                        key={item.id}
                        role="button"
                        tabIndex="0"
                        onClick={() => setSelectedDoctorId(item.id)}
                      >
                        <div className="doctor-avatar">
                          {item.doctor
                            .split(" ")
                            .slice(-2)
                            .map((name) => name[0])
                            .join("")
                            .slice(0, 2)}
                        </div>
                        <div className="appointment-main">
                          <strong>{item.doctor}</strong>
                          <span>{item.specialty}</span>
                          <div className="appointment-meta">
                            <b>◷ {item.time}</b>
                            <b>⌖ {item.location}</b>
                            <b>♙ {item.capacity} vagas</b>
                          </div>
                        </div>
                        <button
                          className="remove-appointment"
                          onClick={() => deleteAppointment(item.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="empty-agenda">
                      <div className="empty-calendar">＋</div>
                      <strong>Dia livre para atendimento</strong>
                      <p>
                        Cadastre um médico para começar a organizar esta data.
                      </p>
                      <button
                        className="outline-button"
                        onClick={() => setShowAppointmentForm(true)}
                      >
                        Cadastrar médico
                      </button>
                    </div>
                  )}
                </div>
                {selectedDoctor && (
                  <div className="panel linked-patients-panel">
                    <div className="panel-heading">
                      <div>
                        <p className="eyebrow">FILA COMPATÍVEL</p>
                        <h2>Pacientes para {selectedDoctor.doctor}</h2>
                        <p>Problemas atendidos: {selectedDoctor.problems}</p>
                      </div>
                      <span className="linked-count">{queuedPatients.length}</span>
                    </div>
                    {recentlyAddedPatientId && selectedDoctor && (
                      <div className="queue-confirmation" role="status">
                        <span className="confirmation-check">✓</span>
                        <div>
                          <strong>
                            {patients.find((patient) => patient.id === recentlyAddedPatientId)?.name} entrou na fila
                          </strong>
                          <span>O paciente já está vinculado a este atendimento.</span>
                        </div>
                        <button
                          className="confirmation-action"
                          onClick={() => sendWhatsApp(recentlyAddedPatientId, selectedDoctor)}
                        >
                          Enviar WhatsApp
                        </button>
                      </div>
                    )}
                    {queuedPatients.length ? queuedPatients.map((patient) => (
                      <div className={`linked-patient ${recentlyAddedPatientId === patient.id ? "recently-added" : ""}`} key={patient.id}>
                        <div className="patient-avatar">{patient.initials}</div>
                        <div className="patient-info"><strong>{patient.name}</strong><span>{patient.problem}</span></div>
                        <span className={`urgency ${patient.urgency.toLowerCase()}`}>{patient.urgency}</span>
                        <span className="linked-reason">{patient.reason}</span>
                        <button className="queue-action send-queue" onClick={(event) => { event.stopPropagation(); sendWhatsApp(patient.id, selectedDoctor); }}>Enviar WhatsApp</button>
                        <button className="queue-action remove-queue" onClick={(event) => { event.stopPropagation(); removePatientFromQueue(patient.id); }}>Retirar</button>
                      </div>
                    )) : <p className="no-linked-patients">Nenhum paciente foi adicionado à fila deste médico.</p>}
                    <div className="available-patients"><strong>Pacientes compatíveis disponíveis</strong><p className="queue-note">Adicione o paciente à fila. O WhatsApp será enviado somente quando você clicar no botão de envio.</p>{availablePatients.length ? availablePatients.map((patient) => <div className="available-row" key={patient.id}><span>{patient.name}</span><small>{patient.problem}</small><button className="queue-action add-queue" onClick={() => addPatientToQueue(patient.id)}>Adicionar à fila</button></div>) : <p>Nenhum outro paciente compatível na fila geral.</p>}</div>
                  </div>
                )}
                <div className="panel upcoming-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Próximas visitas</h2>
                      <p>Visão rápida dos próximos atendimentos</p>
                    </div>
                  </div>
                  {appointments
                    .slice()
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((item) => (
                      <button
                        className="upcoming-row"
                        key={item.id}
                        onClick={() => {
                          setSelectedDate(item.date);
                          setMonth(new Date(`${item.date}T12:00:00`));
                        }}
                      >
                        <span className="mini-date">
                          {item.date.slice(8, 10)}
                          <small>
                            {monthNames[
                              Number(item.date.slice(5, 7)) - 1
                            ].slice(0, 3)}
                          </small>
                        </span>
                        <span>
                          <strong>{item.doctor}</strong>
                          <small>
                            {item.specialty} · {item.time}
                          </small>
                        </span>
                        <span className="upcoming-arrow">→</span>
                      </button>
                    ))}
                </div>
              </div>
            </section>
          ) : activeView !== "Visao geral" ? (
            <section className="view-panel panel">
              <div className="panel-heading">
                <div>
                  <p className="eyebrow">CMCE CONECTA</p>
                  <h2>{activeView}</h2>
                  <p>
                    Esta area esta pronta para organizar o fluxo de atendimento.
                  </p>
                </div>
              </div>
              {activeView === "Lista de espera" && (
                <>
                  <div className="panel-heading"><div><p className="eyebrow">AGUARDANDO NOVA AGENDA</p><h2>Pacientes na lista de espera</h2><p>Prioridade por urgência e, em caso de empate, pela ordem de cadastro.</p></div><span className="linked-count">{waitingPatients.length}</span></div>
                  <div className="patient-list">
                    {waitingPatients.map((patient, index) => (
                      <div className="patient-row" key={patient.id}>
                        <span className="rank">{String(index + 1).padStart(2, "0")}</span>
                        <div className="patient-avatar">{patient.initials}</div>
                        <div className="patient-info"><strong>{patient.name}</strong><span>{patient.specialty || "Especialidade não informada"} · {patient.exam}</span></div>
                        <span className={`urgency ${patient.urgency.toLowerCase()}`}>{patient.urgency}</span>
                        <span className="patient-reason">{patient.reason}</span>
                        <span className="status">Aguardando agenda</span>
                      </div>
                    ))}
                    {!waitingPatients.length && <p className="no-results">Não há pacientes aguardando agenda no momento.</p>}
                  </div>
                </>
              )}
              {activeView === "Fila de pacientes" && (
                <>
                <QueueTools search={patientSearch} setSearch={setPatientSearch} urgency={urgencyFilter} setUrgency={setUrgencyFilter} />
                <div className="patient-list">
                  {filteredPatients.map((patient, index) => (
                    <div className="patient-row" key={patient.id}>
                      <span className="rank">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="patient-avatar">{patient.initials}</div>
                      <div className="patient-info">
                        <strong>{patient.name}</strong>
                        <span>{patient.exam}</span>
                      </div>
                      <span
                        className={`urgency ${patient.urgency.toLowerCase()}`}
                      >
                        {patient.urgency}
                      </span>
                      <span className="patient-reason">{patient.reason}</span>
                      <span className="status">
                        <i />
                        {patient.status}
                      </span>
                      <div className="row-actions">
                        <button onClick={() => removePatient(patient.id)}>
                          −
                        </button>
                      </div>
                    </div>
                  ))}
                  {!filteredPatients.length && <p className="no-results">Nenhum paciente encontrado com esses filtros.</p>}
                </div>
                </>
              )}
              {activeView === "Documentos" && (
                <DocumentsView showToast={showToast} onSavePatient={persistPatient} />
              )}
              {activeView === "Mensagens" && (
                <div className="message-center">
                  <div>
                    <span className="whatsapp-mark">◔</span>
                    <strong>
                      {messageLog.length ? `${messageLog.length} mensagens enviadas nesta sessão` : "09 confirmações pendentes"}
                      <small>
                        Envie uma mensagem e aguarde a resposta do paciente.
                      </small>
                    </strong>
                  </div>
                  <button
                    className="primary-button"
                    onClick={() =>
                      patients
                        .filter((patient) => patient.status !== "Confirmado")
                        .forEach((patient) => sendWhatsApp(patient.id))
                    }
                  >
                    Enviar lembretes
                  </button>
                  <div className="message-history">{messageLog.length ? messageLog.slice(0, 5).map((entry) => <div key={entry.id}><span>{entry.patient}</span><small>{entry.status} às {entry.date}</small></div>) : <p>Nenhuma mensagem enviada nesta sessão.</p>}</div>
                </div>
              )}
            </section>
          ) : (
            <>
              <section className="metric-grid">
                {[
                  ["⌁", "blue", "Pacientes na fila", patients.length, "↑ 12%"],
                  ["✓", "green", "Atendimentos confirmados", "18", "↑ 8%"],
                  ["◷", "orange", "Aguardando confirmacao", "09", "↓ 3%"],
                  ["□", "purple", "Documentos recebidos", "24", "↑ 18%"],
                ].map(([icon, color, label, value, change]) => (
                  <div className="metric-card" key={label}>
                    <div className={`metric-icon ${color}`}>{icon}</div>
                    <div>
                      <span>{label}</span>
                      <strong>{value}</strong>
                      <small
                        className={
                          change.startsWith("↑") ? "positive" : "negative"
                        }
                      >
                        {change} <em>vs. semana passada</em>
                      </small>
                    </div>
                  </div>
                ))}
              </section>
              <div className="content-grid">
                <section className="panel queue-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Fila de prioridade</h2>
                      <p>Pacientes aguardando agendamento</p>
                    </div>
                  </div>
                  <div className="patient-list">
                    {patients.map((patient, index) => (
                      <div className="patient-row" key={patient.id}>
                        <span className="rank">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="patient-avatar">{patient.initials}</div>
                        <div className="patient-info">
                          <strong>{patient.name}</strong>
                          <span>{patient.exam}</span>
                        </div>
                        <span
                          className={`urgency ${patient.urgency.toLowerCase()}`}
                        >
                          {patient.urgency}
                        </span>
                        <span className="patient-reason">{patient.reason}</span>
                        <span
                          className={`status ${patient.status === "Confirmado" ? "confirmed" : ""}`}
                        >
                          <i />
                          {sentPatients.includes(patient.id)
                            ? "WhatsApp enviado"
                            : patient.status}
                        </span>
                        <div className="row-actions">
                          <button onClick={() => removePatient(patient.id)}>
                            −
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
                <aside className="side-column">
                  <section className="panel schedule-panel">
                    <div className="panel-heading">
                      <div>
                        <h2>Próximo atendimento</h2>
                        <p>Agenda médica</p>
                      </div>
                    </div>
                    <div className="doctor-card">
                      <div className="doctor-avatar">RM</div>
                      <div>
                        <strong>
                          {appointments[0]?.doctor || "Nenhum médico"}
                        </strong>
                        <span>
                          {appointments[0]?.specialty || "Cadastre uma agenda"}
                        </span>
                      </div>
                    </div>
                    <div className="appointment">
                      <div className="date-box">
                        <strong>
                          {appointments[0]?.date.slice(8, 10) || "--"}
                        </strong>
                        <span>
                          {appointments[0]
                            ? monthNames[
                                Number(appointments[0].date.slice(5, 7)) - 1
                              ]
                                .slice(0, 3)
                                .toUpperCase()
                            : "---"}
                        </span>
                      </div>
                      <div>
                        <strong>
                          {appointments[0]?.time || "Sem horário definido"}
                        </strong>
                        <span>
                          {appointments[0]?.location || "Sem local definido"}
                        </span>
                      </div>
                    </div>
                    <button
                      className="outline-button"
                      onClick={() => setActiveView("Agenda medica")}
                    >
                      Ver agenda completa <span>→</span>
                    </button>
                  </section>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>
      {showAddPatient && (
        <div
          className="modal-backdrop"
          onClick={() => setShowAddPatient(false)}
        >
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <button
              className="modal-close"
              onClick={() => setShowAddPatient(false)}
            >
              ×
            </button>
            <p className="eyebrow">NOVO REGISTRO</p>
            <h2>Adicionar paciente</h2>
            <p className="modal-copy">
              Inclua uma pessoa na fila para que a equipe possa analisar e
              organizar o atendimento.
            </p>
            <label>
              Nome completo
              <input value={newPatient.name} onChange={(event) => setNewPatient((current) => ({ ...current, name: event.target.value }))} placeholder="Nome conforme documento" required />
            </label>
            <label>
              CPF
              <input value={newPatient.cpf} onChange={(event) => setNewPatient((current) => ({ ...current, cpf: event.target.value }))} placeholder="000.000.000-00" />
            </label>
            <label>
              Data de nascimento
              <input value={newPatient.birthDate} onChange={(event) => setNewPatient((current) => ({ ...current, birthDate: event.target.value }))} placeholder="DD/MM/AAAA" />
            </label>
            <label>
              Telefone
              <input value={newPatient.phone} onChange={(event) => setNewPatient((current) => ({ ...current, phone: event.target.value }))} placeholder="(88) 99999-9999" />
            </label>
            <label>
              Exame solicitado
              <input value={newPatient.exam} onChange={(event) => setNewPatient((current) => ({ ...current, exam: event.target.value }))} placeholder="Ex.: Ultrassonografia abdominal" required />
            </label>
            <label>
              Especialidade
              <input value={newPatient.specialty} onChange={(event) => setNewPatient((current) => ({ ...current, specialty: event.target.value }))} placeholder="Ex.: Gastroenterologia" />
            </label>
            <label>
              Problema relatado
              <input value={newPatient.problem} onChange={(event) => setNewPatient((current) => ({ ...current, problem: event.target.value }))} placeholder="Descreva brevemente" />
            </label>
            <label>
              Urgência
              <select value={newPatient.urgency} onChange={(event) => setNewPatient((current) => ({ ...current, urgency: event.target.value }))}><option value="Alta">Alta</option><option value="Media">Média</option><option value="Baixa">Baixa</option></select>
            </label>
            <button className="primary-button" onClick={savePatient}>Salvar paciente</button>
          </div>
        </div>
      )}
      {showAppointmentForm && (
        <AppointmentForm
          selectedDate={selectedDate}
          onClose={() => setShowAppointmentForm(false)}
          onSave={addAppointment}
        />
      )}
      {toast && <div className="toast" role="status">✓ {toast}</div>}
    </div>
  );
}

export default App;
