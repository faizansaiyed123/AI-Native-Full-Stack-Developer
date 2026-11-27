# Collaborative Document Editor

A focused take-home implementation of a lightweight collaborative document editor. The scope is deliberately limited to document editing and persistence, text-file import, and owner/editor/viewer sharing.

## Stack

- Frontend: Next.js, TypeScript, and Tiptap
- Backend: FastAPI, Pydantic, and SQLAlchemy 2
- Database: PostgreSQL with Alembic migrations
- Tests: Pytest; API tests use an isolated SQLite database

## Run locally

Requirements: Python 3.12 or newer, Node.js 20.9 or newer, and PostgreSQL.

### Backend

1. Create a PostgreSQL database named document_editor.
2. Open a terminal in the backend directory.
3. Create and activate a virtual environment:
   - Run: python -m venv .venv
   - macOS/Linux: source .venv/bin/activate
   - Windows PowerShell: .venv\Scripts\Activate.ps1
4. Install dependencies: pip install -r requirements.txt
5. Copy .env.example to .env and set DATABASE_URL to match your PostgreSQL credentials.
6. Apply the schema and seed demo users:
   - alembic upgrade head
   - python -m app.seed
7. Start the API: uvicorn app.main:app --reload

The API runs at http://localhost:8000. Interactive API documentation is at http://localhost:8000/api/docs.

### Frontend

In a second terminal:

1. Open the frontend directory.
2. Install dependencies with npm install.
3. Copy .env.local.example to .env.local.
4. Start the frontend with npm run dev.

On Windows, use Copy-Item .env.local.example .env.local. The frontend runs at http://localhost:3000 and uses NEXT_PUBLIC_API_URL=http://localhost:8000 by default.

## Demo users

The assessment uses seeded demo identities rather than a full authentication system. Switch identities from the bottom of the left sidebar.

| User | Email | User ID | Access to sample document |
|---|---|---|---|
| Alex Morgan | alex@demo.local | 00000000-0000-4000-8000-000000000001 | Owner |
| Sam Lee | sam@demo.local | 00000000-0000-4000-8000-000000000002 | Editor |
| Taylor Reed | taylor@demo.local | 00000000-0000-4000-8000-000000000003 | Viewer |

The frontend sends the selected ID using the X-User-Id header. This is only a convenient identity switch for the assessment demo. It is not authentication and must be replaced with a real identity provider before production use.

## Implemented flows

- Create a document and edit it in the browser.
- Rename documents and persist rich text as Tiptap JSON.
- Save edits automatically; the editor reports save errors and flushes pending changes before navigating away.
- Reopen saved documents after refresh.
- Format text with bold, italic, underline, headings, bulleted lists, and numbered lists.
- Import a UTF-8 .txt file (maximum 1 MB). Each input line becomes a paragraph.
- Share a document with a seeded user as editor or viewer, change their permission, and revoke access.
- See owned and shared documents separately and switch between seeded identities.

## API capabilities

- GET /api/v1/users/demo — list seeded demo users.
- GET /api/v1/documents — list documents owned by or shared with the current user.
- POST /api/v1/documents — create a document.
- GET /api/v1/documents/{document_id} — reopen a document.
- PATCH /api/v1/documents/{document_id} — rename or save Tiptap JSON content.
- DELETE /api/v1/documents/{document_id} — delete a document (owner only).
- POST /api/v1/documents/import — import a UTF-8 .txt file (maximum 1 MB).
- GET/POST /api/v1/documents/{document_id}/shares — inspect or grant editor/viewer access (owner only).
- DELETE /api/v1/documents/{document_id}/shares/{user_id} — revoke access (owner only).

The API returns 404 for documents the current user cannot access. Viewers can read but cannot edit. Editors can read and edit but cannot manage sharing or delete the document. Restrictions are enforced on the backend, not only by hiding frontend controls.

Rich text is stored as structured Tiptap JSON in PostgreSQL's JSON column, not as rendered HTML. The import workflow currently supports UTF-8 plain-text files only.

## Tests and CI

From the backend directory, run pytest. The API tests cover document persistence/reopening, owner/editor/viewer permissions, inaccessible documents, missing demo identity, UTF-8 text import, owner-only share management, and revocation.

Both CI workflows passed on the latest verified application commit (09fa619):
- Backend CI: PostgreSQL 16 migration and demo seeding succeeded; 5 API tests passed. [Run](https://github.com/faizansaiyed123/AI-Native-Full-Stack-Developer/actions/runs/46043674867)
- Frontend CI: npm install, TypeScript check, and Next.js production build succeeded. [Run](https://github.com/faizansaiyed123/AI-Native-Full-Stack-Developer/actions/runs/46043674900)

The backend run reported one non-failing Starlette deprecation warning from the httpx-based TestClient.

## Project notes

- Architecture: docs/ARCHITECTURE.md
- AI-native workflow note: docs/AI_WORKFLOW.md
- Submission details: SUBMISSION.md
- Video URL: VIDEO_URL.txt

The demo identity header is not suitable for production authentication. Real-time co-editing, comments, version history, and production identity management are intentionally outside this assessment scope.
