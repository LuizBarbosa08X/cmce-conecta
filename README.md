# CMCE Conecta

Sistema web para organização da fila de pacientes e da agenda médica do CMCE.

## Requisitos

- Node.js 22.13 ou superior
- npm

## Executar localmente

```bash
npm install
npm run dev:full
```

A interface fica em http://localhost:5173 e a API em http://localhost:3001.

## Banco de dados

O projeto utiliza SQLite por meio do módulo nativo `node:sqlite`. Na primeira inicialização, o servidor cria automaticamente o arquivo:

`server/data/cmce.sqlite`

O banco contém:

- `patients`: cadastro dos pacientes e informações da solicitação.
- `appointments`: agendas, profissionais, datas, horários, locais e capacidades.
- `queue_entries`: vínculo entre pacientes e agendas.

Os registros iniciais são dados fictícios para demonstração. Não utilize dados reais de pacientes enquanto o sistema não tiver autenticação, controle de permissões, proteção adequada e validação de segurança/LGPD.

Para escolher outro caminho para o arquivo, configure `DB_PATH` no ambiente do servidor. O arquivo SQLite está no `.gitignore` para evitar o envio de dados ao repositório.

## Endpoints principais

- `GET /api/health`
- `GET /api/patients` e `POST /api/patients`
- `DELETE /api/patients/:id`
- `GET /api/appointments` e `POST /api/appointments`
- `DELETE /api/appointments/:id`
- `GET /api/queues`
- `POST /api/appointments/:id/queue`
- `DELETE /api/appointments/:appointmentId/queue/:patientId`

## Teste rápido da API

Com o servidor em execução, rode:

```bash
node server/smoke-test.js
```

O teste verifica a API, a criação de uma agenda e a persistência dos vínculos de fila; os registros temporários são removidos ao final.

## Backup

Para fazer backup, pare o servidor e copie o arquivo `server/data/cmce.sqlite` para um local seguro. Em uma implantação real, configure também backups automáticos e protegidos.
