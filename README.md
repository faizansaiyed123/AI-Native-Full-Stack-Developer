# Collaborative Document Editor

A focused take-home implementation of a lightweight collaborative document editor.

## Product scope

The application will support document creation and editing, rich-text persistence, importing plain-text and Markdown files, and sharing documents with seeded users. It is intentionally scoped to the assessment requirements rather than attempting to reproduce all of Google Docs.

## Architecture

- **Frontend:** Next.js, TypeScript, and Tiptap
- **Backend:** FastAPI with Pydantic validation
- **Database:** PostgreSQL with SQLAlchemy 2 and Alembic migrations
- **Tests:** Pytest for API and service-level behaviour

The API will own access control. A user may access a document only as its owner or through an explicit share record. Rich-text content will be stored as structured JSON so formatting can be restored when a document is reopened.

## Project status

Implementation is in progress. Setup instructions, seeded-user credentials, deployment details, and verified feature coverage will be documented here as they become available.