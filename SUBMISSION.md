# Assessment submission

- Source repository: https://github.com/faizansaiyed123/AI-Native-Full-Stack-Developer
- Live URL: Not deployed yet. Vercel project creation is blocked until the Vercel team has a GitHub Login Connection for this repository.
- Walkthrough video: Pending recording and upload.
- Google Drive folder: Add the assessment folder link after uploading the source and supporting notes.
- Demo credentials: No passwords. Switch seeded users in the application:
  - Alex Morgan — alex@demo.local — owner of the sample document
  - Sam Lee — sam@demo.local — editor of the sample document
  - Taylor Reed — taylor@demo.local — viewer of the sample document
- Local setup: See the Backend and Frontend sections in README.md.

## Current scope

The repository contains the document CRUD API, Tiptap JSON persistence, UTF-8 text import API, owner/editor/viewer permission enforcement, seeded demo users, an Alembic migration, the Next.js workspace/editor/sharing UI, and automated tests.

## Verified checks

- Backend CI on PostgreSQL 16: migration and seed succeeded; 5 API tests passed.
- Frontend CI: dependency installation, TypeScript check, and production build passed.
- Latest green CI runs for commit 09fa619:
  - Backend: https://github.com/faizansaiyed123/AI-Native-Full-Stack-Developer/actions/runs/46043674867
  - Frontend: https://github.com/faizansaiyed123/AI-Native-Full-Stack-Developer/actions/runs/46043674900
- Manual browser walkthrough and live deployment have not yet been completed.

## Remaining work (next 2–4 hours)

1. Add a GitHub Login Connection to the Vercel team, then create the frontend and FastAPI projects from this repository. Connect a managed PostgreSQL database (Neon has been suggested as an option), configure deployment environment variables, and verify the deployed health endpoint and persistence.
2. Run a browser walkthrough as Alex, Sam, and Taylor: create, format, refresh, edit/view, share, change permission, and revoke. Check mobile layout and save-error handling.
3. Upload the source and supporting notes to the assessment Google Drive folder.
4. Record the 3–5 minute walkthrough and replace the placeholder video URL.

## Known limitations

- The X-User-Id mechanism is a demo identity switch, not real authentication.
- File import currently supports UTF-8 .txt files up to 1 MB.
- Real-time simultaneous editing, comments, and version history are not included.
- A public live deployment and manual browser verification are not yet available.
