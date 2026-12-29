# Support Agent

An AI support agent that answers questions from uploaded company documents
and creates support tickets when it cannot help.

**Live demo:** https://support-agent-dhiraj.vercel.app

> Note: The backend is on a free server that sleeps when idle.
> The first reply can take up to a minute.

## What it does

- Upload a PDF (for example a company policy document)
- Ask questions in chat, answers come from the document with sources shown
- If the document has no answer, the agent offers to create a support ticket
- Ticket is created only after the user confirms and gives an email
- Ask for ticket status by email
- Chat history is saved and restored after page refresh

## How it works

1. PDF text is extracted and split into chunks of 800 characters
   with 100 characters overlap
2. Each chunk is converted into an embedding (768 dimensions)
   using Gemini
3. Embeddings are stored in PostgreSQL with the pgvector extension
4. On a question, the agent searches for the closest chunks
   using vector distance, with a threshold so unrelated
   chunks are not used
5. The agent is given three tools and decides which one to call:
   - `searchDocuments` to find answers in uploaded PDFs
   - `createTicket` to create a support ticket
   - `checkTicketStatus` to look up tickets by email
6. The model only decides the tool call. My backend code
   executes the tool and sends the result back to the model

## Tech stack

- Frontend: Next.js, React, TypeScript, Tailwind CSS
- Backend: Node.js, express, TypeScript
- Database: PostgreSQL with pgvector, Prisma ORM
- AI: Gemini API for chat and embeddings
- Deployment: Vercel (frontend), Render (backend), Neon (database)

## Project structure

apps/
web/ Next.js frontend
api/ Express backend
packages/
shared/ Shared code

## API

All endpoints are versioned under `/api/v1`.

- POST /api/v1/documents/upload - upload a PDF
- POST /api/v1/agent/chat - send a chat message
- GET /api/v1/agent/conversations/:id/messages - chat history
- GET /health - health check with database status

## Security

- Helmet security headers
- CORS restricted to the frontend URL
- Rate limiting on agent and document routes
- Request body size limit
- Environment variables validated at startup

## Run locally

Backend needs a `.env` file in `apps/api`:

DATABASE_URL=
GEMINI_API_KEY=
PORT=4000

Optional, defaults are used if not set:

GEMINI_MODEL=gemini-3.5-flash-lite
FRONTEND_URL=http://localhost:3000

Frontend needs `.env.local` in `apps/web`:

NEXT_PUBLIC_API_URL=http://localhost:4000

Then:

npm install
cd apps/api && npx prisma migrate dev && npm run dev
cd apps/web && npm run dev

## Known limitations

- No login. Anyone can upload documents and check ticket
  status by email. In a real product, upload would be
  admin-only and customers would chat as guests.
- Email is only format-checked, not verified.
- Replies arrive all at once, no streaming yet.
- Source and ticket cards disappear after page refresh,
  only chat text is restored.
- npm audit shows vulnerabilities in transitive dependencies
  of Prisma CLI. The fix needs a Prisma major upgrade,
  planned separately instead of force fixing.

## Future work

- Admin login for document upload and ticket management
- Streaming replies with status updates like
  "Searching documents..."
- One open ticket per email until resolved
- Email verification before ticket creation
- Evaluation set to measure answer quality
