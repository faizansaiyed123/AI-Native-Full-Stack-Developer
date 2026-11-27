# Assessment submission

- Source repository: https://github.com/faizansaiyed123/AI-Native-Full-Stack-Developer
- Live URL: Pending deployment
- Walkthrough video: Pending recording and upload
- Google Drive folder: Add the assessment folder link after uploading the source and supporting notes.
- Demo credentials: No passwords. Switch seeded users in the application:
  - Alex Morgan — alex@demo.local — owner of the sample document
  - Sam Lee — sam@demo.local — editor of the sample document
  - Taylor Reed — taylor@demo.local — viewer of the sample document
- Local setup: See the Backend and Frontend sections in README.md.

## Current scope

The repository contains the document CRUD API, Tiptap JSON persistence, UTF-8 text import API, owner/editor/viewer permission enforcement, seeded demo users, an Alembic migration, the Next.js workspace/editor/sharing UI, and initial automated tests.

## Verification and remaining work

Do not treat this feature list as a claim that every flow has passed end-to-end verification. Test execution, browser walkthrough, and deployment status must be recorded here after they are checked.

Next verification steps:
1. Run PostgreSQL-backed backend CI and the frontend typecheck/build.
2. Run the browser flow as Alex, Sam, and Taylor: create, format, refresh, edit/view, share, and revoke.
3. Deploy the frontend and API, confirm the live health endpoint and database persistence, then record the live URL.
4. Record a 3–5 minute walkthrough and add its URL above.

## Known limitations

- The X-User-Id mechanism is a demo identity switch, not real authentication.
- File import currently supports UTF-8 .txt files up to 1 MB.
- Real-time simultaneous editing, comments, and version history are not included.
