# Collaborative Document Editor

A focused take-home implementation of a lightweight collaborative document editor. The product scope is deliberately limited to the assessment: document editing and persistence, text-file import, and owner/editor/viewer sharing.

## Stack

- **Frontend:** Next.js, TypeScript, and Tiptap (implementation in progress)
- **Backend:** FastAPI, Pydantic, and SQLAlchemy 2
- **Database:** PostgreSQL with Alembic migrations
- **Tests:** Pytest; API tests use an isolated SQLite database and do not require a running PostgreSQL instance

## Backend setup

Requirements: Python 3.12 or newer and PostgreSQL.

1. Create a PostgreSQL database named \`document_editor\`.
2. Open a terminal in the \`backend\` directory.
3. Create and activate a virtual environment:
   \`\`\`bash
   python -m venv .venv
   # macOS/Linux
   source .venv/bin/activate
   # Windows PowerShell
   .venv\Scripts\Activate.ps1
   \`\`\`
4. Install dependencies and create the local environment file:
   \`\`\`bash
   pip install -r requirements.txt
   cp .env.example .env
   \`\`\`
   On Windows, copy \`.env.example\` to \`.env\` using File Explorer or \`Copy-Item\`.
5. Set \`DATABASE_URL\` in \`.env\` to match your PostgreSQL credentials.
6. Apply the schema and insert demo users:
   \`\`\`bash
   alembic upgrade head
   python -m app.seed
   \`\`\`
7. Start the API:
   \`\`\`bash
   uvicorn app.main:app --reload
   \`\`\`

The API runs at \`http://localhost:8000\`; interactive API documentation is at \`http://localhost:8000/api/docs\`.

## Demo users

The assessment uses seeded demo identities rather than a full authentication system. Send the selected user's ID in the \`X-User-Id\` header.

| User | Email | User ID | Access to the sample document |
|---|---|---|---|
| Alex Morgan | alex@demo.local | \`00000000-0000-4000-8000-000000000001\` | Owner |
| Sam Lee | sam@demo.local | \`00000000-0000-4000-8000-000000000002\` | Editor |
| Taylor Reed | taylor@demo.local | \`00000000-0000-4000-8000-000000000003\` | Viewer |

This header is only a convenient identity switch for the assessment demo. It is not authentication and must be replaced with a real identity provider before production use.

## API capabilities

- \`GET /api/v1/users/demo\` — list the seeded demo users.
- \`GET /api/v1/documents\` — list documents owned by or shared with the current demo user.
- \`POST /api/v1/documents\` — create a document.
- \`GET /api/v1/documents/{document_id}\` — reopen a document.
- \`PATCH /api/v1/documents/{document_id}\` — rename or save its Tiptap JSON content.
- \`DELETE /api/v1/documents/{document_id}\` — delete a document (owner only).
- \`POST /api/v1/documents/import\` — import a UTF-8 \`.txt\` file (maximum 1 MB).
- \`GET/POST /api/v1/documents/{document_id}/shares\` — inspect or grant editor/viewer access (owner only).
- \`DELETE /api/v1/documents/{document_id}/shares/{user_id}\` — revoke access (owner only).

The API returns 404 for documents the current user cannot access, avoiding disclosure that another user's document exists. Viewers can read but cannot edit. Editors can read and edit but cannot manage sharing or delete the document.

Rich text is stored as structured Tiptap JSON in PostgreSQL's JSON column, not as rendered HTML. The import workflow currently supports UTF-8 plain-text files only; the editor creates one paragraph per line.

## Tests

From the \`backend\` directory:

\`\`\`bash
pytest
\`\`\`

The API tests create an isolated in-memory SQLite database. They cover document persistence/reopening, owner/editor/viewer permissions, inaccessible documents, missing demo identity, and text-file import.

## Project notes

- [Architecture](docs/ARCHITECTURE.md)
- [AI-native workflow note](docs/AI_WORKFLOW.md)
- [Submission checklist](SUBMISSION.md) (to be completed before hand-in)
- [Video URL](VIDEO_URL.txt) (to be completed before hand-in)

Frontend, deployment, and final submission details will be added as those parts are implemented and verified.
