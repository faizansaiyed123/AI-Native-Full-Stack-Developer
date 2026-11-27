"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { LoaderCircle, ShieldCheck, UserPlus, X } from "lucide-react";

import {
  getDocumentShares,
  removeDocumentShare,
  setDocumentShare,
} from "@/lib/api";
import type {
  DemoUser,
  DocumentRecord,
  DocumentShare,
  SharePermission,
} from "@/lib/types";

interface ShareDialogProps {
  document: DocumentRecord;
  currentUserId: string;
  users: DemoUser[];
  onClose: () => void;
}

function initials(name: string): string {
  return name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function ShareDialog({
  document,
  currentUserId,
  users,
  onClose,
}: ShareDialogProps) {
  const [shares, setShares] = useState<DocumentShare[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [permission, setPermission] = useState<SharePermission>("editor");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const owner = users.find((user) => user.id === document.owner_id);
  const availableUsers = useMemo(
    () => users.filter((user) => user.id !== document.owner_id),
    [users, document.owner_id],
  );

  useEffect(() => {
    let mounted = true;
    getDocumentShares(currentUserId, document.id)
      .then((items) => {
        if (mounted) setShares(items);
      })
      .catch((cause: unknown) => {
        if (mounted) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not load document access.",
          );
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [currentUserId, document.id]);

  async function handleGrantAccess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedUserId || saving) return;

    setSaving(true);
    setError("");
    setNotice("");
    try {
      await setDocumentShare(
        currentUserId,
        document.id,
        selectedUserId,
        permission,
      );
      const updatedShares = await getDocumentShares(currentUserId, document.id);
      setShares(updatedShares);
      setNotice("Access updated.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not update access.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRemoveShare(sharedUserId: string) {
    if (saving) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await removeDocumentShare(currentUserId, document.id, sharedUserId);
      setShares((existing) =>
        existing.filter((share) => share.user_id !== sharedUserId),
      );
      setNotice("Access removed.");
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Could not remove access.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="share-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
      >
        <header className="dialog-header">
          <div className="dialog-heading-icon">
            <ShieldCheck size={19} />
          </div>
          <div className="dialog-heading-copy">
            <h2 id="share-dialog-title">Share document</h2>
            <p>Choose who can access “{document.title}”.</p>
          </div>
          <button
            className="icon-button dialog-close"
            onClick={onClose}
            aria-label="Close sharing dialog"
          >
            <X size={18} />
          </button>
        </header>

        <form className="share-form" onSubmit={handleGrantAccess}>
          <label className="field-label" htmlFor="share-user">
            Add a person
          </label>
          <div className="share-form-row">
            <select
              id="share-user"
              className="form-select"
              value={selectedUserId}
              onChange={(event) => setSelectedUserId(event.target.value)}
              required
            >
              <option value="">Choose a demo user</option>
              {availableUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.display_name} · {user.email}
                </option>
              ))}
            </select>
            <select
              className="form-select permission-select"
              aria-label="Permission level"
              value={permission}
              onChange={(event) =>
                setPermission(event.target.value as SharePermission)
              }
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>
          <button
            className="primary-button share-submit"
            type="submit"
            disabled={!selectedUserId || saving}
          >
            {saving ? (
              <LoaderCircle className="spin" size={16} />
            ) : (
              <UserPlus size={16} />
            )}
            Grant access
          </button>
        </form>

        <div className="sharing-list-section">
          <div className="sharing-list-heading">
            <h3>People with access</h3>
            <span>{shares.length + 1}</span>
          </div>

          <div className="sharing-list">
            <div className="sharing-person">
              <div className="avatar avatar-small owner-avatar">
                {owner ? initials(owner.display_name) : "OW"}
              </div>
              <div className="sharing-person-copy">
                <strong>{owner?.display_name ?? "Document owner"}</strong>
                <span>{owner?.email ?? "Owner"}</span>
              </div>
              <span className="sharing-role owner-text">Owner</span>
            </div>

            {loading ? (
              <div className="sharing-loading">
                <LoaderCircle className="spin" size={16} />
                Loading access…
              </div>
            ) : shares.length ? (
              shares.map((share) => (
                <div className="sharing-person" key={share.user_id}>
                  <div className="avatar avatar-small shared-avatar">
                    {initials(share.display_name)}
                  </div>
                  <div className="sharing-person-copy">
                    <strong>{share.display_name}</strong>
                    <span>{share.email}</span>
                  </div>
                  <span className="sharing-role">{share.permission}</span>
                  <button
                    className="remove-share-button"
                    onClick={() => handleRemoveShare(share.user_id)}
                    disabled={saving}
                    aria-label={"Remove access for " + share.display_name}
                    title="Remove access"
                  >
                    <X size={15} />
                  </button>
                </div>
              ))
            ) : (
              <p className="no-shares-caption">
                This document is only accessible to its owner until it is shared.
              </p>
            )}
          </div>
        </div>

        {error && <p className="dialog-error" role="alert">{error}</p>}
        {notice && <p className="dialog-notice" role="status">{notice}</p>}

        <footer className="dialog-footer">
          <span>Access is enforced by the API.</span>
          <button className="secondary-button dialog-done" onClick={onClose}>
            Done
          </button>
        </footer>
      </section>
    </div>
  );
}
