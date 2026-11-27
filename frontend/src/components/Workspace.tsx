"use client";

import {
  AlertCircle,
  FileText,
  FolderOpen,
  Plus,
  Search,
  Upload,
  Users,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";

import DocumentEditor from "@/components/DocumentEditor";
import ShareDialog from "@/components/ShareDialog";
import {
  createDocument,
  deleteDocument,
  getDemoUsers,
  getDocument,
  getDocuments,
  importTextDocument,
} from "@/lib/api";
import type { DemoUser, DocumentRecord } from "@/lib/types";

type WorkspaceView = "all" | "shared";

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently";
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function Workspace() {
  const [users, setUsers] = useState<DemoUser[]>([]);
  const [userId, setUserId] = useState("");
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [activeDocument, setActiveDocument] = useState<DocumentRecord | null>(null);
  const [view, setView] = useState<WorkspaceView>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingDocuments, setLoadingDocuments] = useState(false);
  const [openingDocumentId, setOpeningDocumentId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [error, setError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let mounted = true;

    getDemoUsers()
      .then((demoUsers) => {
        if (!mounted) return;
        setUsers(demoUsers);
        const savedUserId = window.localStorage.getItem("collab-docs-user");
        const selected =
          demoUsers.find((user) => user.id === savedUserId) ?? demoUsers[0];
        if (selected) setUserId(selected.id);
      })
      .catch((cause: unknown) => {
        if (mounted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load demo users.",
          );
        }
      })
      .finally(() => {
        if (mounted) setLoadingUsers(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!userId) return;

    let mounted = true;
    setLoadingDocuments(true);
    setActiveDocument(null);
    setError("");

    getDocuments(userId)
      .then((items) => {
        if (mounted) setDocuments(items);
      })
      .catch((cause: unknown) => {
        if (mounted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load documents.",
          );
          setDocuments([]);
        }
      })
      .finally(() => {
        if (mounted) setLoadingDocuments(false);
      });

    return () => {
      mounted = false;
    };
  }, [userId]);

  const currentUser = users.find((user) => user.id === userId) ?? null;

  const visibleDocuments = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    return documents.filter((document) => {
      const matchesView =
        view === "all" ? true : document.access_role !== "owner";
      const matchesSearch =
        !normalizedSearch ||
        document.title.toLowerCase().includes(normalizedSearch);
      return matchesView && matchesSearch;
    });
  }, [documents, searchTerm, view]);

  function changeUser(nextUserId: string) {
    setUserId(nextUserId);
    window.localStorage.setItem("collab-docs-user", nextUserId);
    setActiveDocument(null);
    setShareOpen(false);
  }

  async function handleCreateDocument() {
    if (!userId || creating) return;
    setCreating(true);
    setError("");
    try {
      const document = await createDocument(userId);
      setDocuments((existing) => [
        document,
        ...existing.filter((item) => item.id !== document.id),
      ]);
      setView("all");
      setSearchTerm("");
      setActiveDocument(document);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not create the document.",
      );
    } finally {
      setCreating(false);
    }
  }

  async function openDocument(documentId: string) {
    if (!userId || openingDocumentId) return;
    setOpeningDocumentId(documentId);
    setError("");
    try {
      const document = await getDocument(userId, documentId);
      setActiveDocument(document);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not open the document.",
      );
    } finally {
      setOpeningDocumentId(null);
    }
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    const input = event.currentTarget;
    if (!file || !userId) return;

    setImporting(true);
    setError("");
    try {
      const document = await importTextDocument(userId, file);
      setDocuments((existing) => [document, ...existing]);
      setView("all");
      setSearchTerm("");
      setActiveDocument(document);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not import this file.",
      );
    } finally {
      setImporting(false);
      input.value = "";
    }
  }

  function handleDocumentSaved(updated: DocumentRecord) {
    setDocuments((existing) =>
      existing.map((item) => (item.id === updated.id ? updated : item)),
    );
    setActiveDocument(updated);
  }

  async function handleDeleteDocument(documentId: string) {
    if (!userId) return;
    await deleteDocument(userId, documentId);
    setDocuments((existing) =>
      existing.filter((item) => item.id !== documentId),
    );
    setActiveDocument(null);
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <div className="brand-mark">
            <FileText size={19} strokeWidth={2.2} />
          </div>
          <span className="brand-name">folio</span>
          <span className="brand-plan">WORKSPACE</span>
        </div>

        <button
          className="primary-button sidebar-create"
          onClick={handleCreateDocument}
          disabled={!userId || creating}
        >
          <Plus size={17} />
          <span>{creating ? "Creating..." : "New document"}</span>
        </button>

        <div className="sidebar-section-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Document views">
          <button
            className={view === "all" ? "nav-item active" : "nav-item"}
            onClick={() => {
              setView("all");
              setActiveDocument(null);
            }}
          >
            <FolderOpen size={17} />
            <span>All documents</span>
            <span className="nav-count">{documents.length}</span>
          </button>
          <button
            className={view === "shared" ? "nav-item active" : "nav-item"}
            onClick={() => {
              setView("shared");
              setActiveDocument(null);
            }}
          >
            <Users size={17} />
            <span>Shared with me</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-section-label">DEMO IDENTITY</div>
          <div className="user-switcher">
            <div className="avatar avatar-small">
              {currentUser ? getInitials(currentUser.display_name) : "…"}
            </div>
            <div className="user-switcher-copy">
              <span className="user-switcher-name">
                {currentUser?.display_name ?? "Loading user"}
              </span>
              <span className="user-switcher-email">
                {currentUser?.email ?? " "}
              </span>
            </div>
            <select
              className="user-switcher-select"
              aria-label="Switch demo user"
              value={userId}
              onChange={(event) => changeUser(event.target.value)}
              disabled={loadingUsers || users.length === 0}
            >
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.display_name}
                </option>
              ))}
            </select>
          </div>
          <p className="demo-caption">
            Demo identities only · Not production authentication
          </p>
        </div>
      </aside>

      <main className="main-panel">
        {activeDocument && userId ? (
          <DocumentEditor
            key={activeDocument.id + ":" + userId}
            document={activeDocument}
            userId={userId}
            onBack={() => setActiveDocument(null)}
            onSaved={handleDocumentSaved}
            onShare={() => setShareOpen(true)}
            onDelete={() => handleDeleteDocument(activeDocument.id)}
          />
        ) : (
          <div className="workspace-page">
            <header className="workspace-topbar">
              <div className="breadcrumb">
                <span>Workspace</span>
                <span className="breadcrumb-divider">/</span>
                <strong>{view === "all" ? "All documents" : "Shared with me"}</strong>
              </div>
              <div className="topbar-actions">
                <span className="connection-indicator">
                  <span className="connection-dot" />
                  Demo workspace
                </span>
                <div className="avatar avatar-top">
                  {currentUser ? getInitials(currentUser.display_name) : "…"}
                </div>
              </div>
            </header>

            <section className="page-content">
              <div className="page-heading-row">
                <div>
                  <p className="eyebrow">YOUR TEAM'S THINKING, ORGANIZED</p>
                  <h1>
                    {view === "all" ? "Your documents" : "Shared with you"}
                  </h1>
                  <p className="page-subtitle">
                    {view === "all"
                      ? "Create, write, and keep important work moving."
                      : "Documents other people have shared with this account."}
                  </p>
                </div>
                <div className="page-heading-actions">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".txt,text/plain"
                    className="visually-hidden"
                    onChange={handleImport}
                  />
                  <button
                    className="secondary-button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={!userId || importing}
                  >
                    <Upload size={16} />
                    {importing ? "Importing..." : "Import .txt"}
                  </button>
                  <button
                    className="primary-button"
                    onClick={handleCreateDocument}
                    disabled={!userId || creating}
                  >
                    <Plus size={17} />
                    {creating ? "Creating..." : "New document"}
                  </button>
                </div>
              </div>

              {error && (
                <div className="error-banner" role="alert">
                  <AlertCircle size={17} />
                  <span>{error}</span>
                  <button
                    className="icon-button error-dismiss"
                    onClick={() => setError("")}
                    aria-label="Dismiss error"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="document-toolbar">
                <div className="document-count">
                  <span className="count-number">
                    {visibleDocuments.length.toString().padStart(2, "0")}
                  </span>
                  <span>
                    {visibleDocuments.length === 1 ? "document" : "documents"}
                  </span>
                </div>
                <label className="search-field">
                  <Search size={16} />
                  <input
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search documents"
                    aria-label="Search documents"
                  />
                </label>
              </div>

              {loadingDocuments || loadingUsers ? (
                <div className="loading-state">
                  <div className="loading-spinner" />
                  <span>Loading your workspace…</span>
                </div>
              ) : visibleDocuments.length > 0 ? (
                <div className="document-grid">
                  {visibleDocuments.map((document) => (
                    <button
                      className="document-card"
                      key={document.id}
                      onClick={() => openDocument(document.id)}
                      disabled={openingDocumentId === document.id}
                    >
                      <div className="document-card-top">
                        <div className="document-icon">
                          <FileText size={19} />
                        </div>
                        <span
                          className={
                            document.access_role === "owner"
                              ? "role-pill role-owner"
                              : "role-pill role-shared"
                          }
                        >
                          {document.access_role === "owner"
                            ? "Owner"
                            : document.access_role}
                        </span>
                      </div>
                      <div className="document-card-copy">
                        <h2>{document.title}</h2>
                        <p>
                          {document.access_role === "owner"
                            ? "Created by you"
                            : "Shared document"}
                        </p>
                      </div>
                      <div className="document-card-footer">
                        <span>
                          <span className="document-status-dot" />
                          {openingDocumentId === document.id
                            ? "Opening…"
                            : "Saved"}
                        </span>
                        <span>{formatDate(document.updated_at)}</span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-state-icon">
                    <FileText size={25} />
                  </div>
                  <h2>
                    {searchTerm
                      ? "No matching documents"
                      : view === "shared"
                        ? "Nothing shared yet"
                        : "Start with a blank page"}
                  </h2>
                  <p>
                    {searchTerm
                      ? "Try another title or clear your search."
                      : view === "shared"
                        ? "When someone shares a document with this account, it will appear here."
                        : "Create a document or import a UTF-8 text file to get started."}
                  </p>
                  {!searchTerm && view === "all" && (
                    <div className="empty-state-actions">
                      <button
                        className="primary-button"
                        onClick={handleCreateDocument}
                        disabled={!userId || creating}
                      >
                        <Plus size={16} />
                        Create a document
                      </button>
                      <button
                        className="text-button"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <Upload size={15} />
                        Import a .txt file
                      </button>
                    </div>
                  )}
                </div>
              )}

              <footer className="workspace-footer">
                <span>Private by default. Shared only when you choose.</span>
                <span>Folio · Document workspace</span>
              </footer>
            </section>
          </div>
        )}
      </main>

      {shareOpen && activeDocument && userId && (
        <ShareDialog
          document={activeDocument}
          currentUserId={userId}
          users={users}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}
