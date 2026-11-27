"use client";

import {
  ArrowLeft,
  Bold,
  Check,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  LoaderCircle,
  Pilcrow,
  Redo2,
  Share2,
  Trash2,
  Underline as UnderlineIcon,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";

import { updateDocument } from "@/lib/api";
import type { DocumentRecord } from "@/lib/types";

interface DocumentEditorProps {
  document: DocumentRecord;
  userId: string;
  onBack: () => void;
  onSaved: (document: DocumentRecord) => void;
  onShare: () => void;
  onDelete: () => Promise<void>;
}

interface ToolbarButtonProps {
  label: string;
  icon: LucideIcon;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolbarButton({
  label,
  icon: Icon,
  active = false,
  disabled = false,
  onClick,
}: ToolbarButtonProps) {
  return (
    <button
      type="button"
      className={active ? "editor-tool active" : "editor-tool"}
      aria-label={label}
      aria-pressed={active}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon size={16} strokeWidth={2} />
    </button>
  );
}

export default function DocumentEditor({
  document,
  userId,
  onBack,
  onSaved,
  onShare,
  onDelete,
}: DocumentEditorProps) {
  const [title, setTitle] = useState(document.title);
  const [saveMessage, setSaveMessage] = useState("All changes saved");
  const [saveError, setSaveError] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [toolbarRevision, setToolbarRevision] = useState(0);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const titleSavePromise = useRef<Promise<boolean> | null>(null);
  const saveVersion = useRef(0);
  const contentDirty = useRef(false);
  const mounted = useRef(true);

  const canEdit = document.access_role !== "viewer";
  const isOwner = document.access_role === "owner";

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  useEffect(() => {
    setTitle(document.title);
  }, [document.id, document.title]);

  const editor = useEditor(
    {
      extensions: [
        StarterKit.configure({
          heading: { levels: [1, 2, 3] },
        }),
        Underline,
      ],
      content: document.content,
      editable: canEdit,
      immediatelyRender: false,
      editorProps: {
        attributes: {
          class: "editor-prose",
          spellcheck: "true",
          "aria-label": "Document content",
        },
      },
      onUpdate: ({ editor: currentEditor }) => {
        const content = currentEditor.getJSON();
        const version = ++saveVersion.current;
        contentDirty.current = true;
        setSaveMessage("Unsaved changes");
        setSaveError("");

        if (saveTimer.current) clearTimeout(saveTimer.current);
        saveTimer.current = setTimeout(() => {
          saveTimer.current = null;
          saveQueue.current = saveQueue.current
            .catch(() => undefined)
            .then(async () => {
              if (!mounted.current) return;
              setSaveMessage("Saving changes…");
              try {
                const updated = await updateDocument(userId, document.id, {
                  content,
                });
                if (mounted.current && version === saveVersion.current) {
                  contentDirty.current = false;
                  setSaveMessage("All changes saved");
                  onSaved(updated);
                }
              } catch (cause) {
                if (mounted.current && version === saveVersion.current) {
                  setSaveMessage("Changes not saved");
                  setSaveError(
                    cause instanceof Error
                      ? cause.message
                      : "The latest changes could not be saved.",
                  );
                }
                throw cause;
              }
            });
        }, 700);
      },
      onSelectionUpdate: () => {
        setToolbarRevision((revision) => revision + 1);
      },
      onTransaction: () => {
        setToolbarRevision((revision) => revision + 1);
      },
    },
    [document.id, userId, canEdit],
  );

  async function saveTitle(): Promise<boolean> {
    if (titleSavePromise.current) return titleSavePromise.current;

    const nextTitle = title.trim();
    if (!nextTitle) {
      setTitle(document.title);
      return true;
    }
    if (nextTitle === document.title || !canEdit) return true;

    const task = (async () => {
      setSaveMessage("Saving title…");
      setSaveError("");
      try {
        const updated = await updateDocument(userId, document.id, {
          title: nextTitle,
        });
        if (mounted.current) {
          onSaved(updated);
          setSaveMessage("All changes saved");
        }
        return true;
      } catch (cause) {
        if (mounted.current) {
          setTitle(document.title);
          setSaveMessage("Title not saved");
          setSaveError(
            cause instanceof Error
              ? cause.message
              : "The title could not be saved.",
          );
        }
        return false;
      }
    })();

    titleSavePromise.current = task;
    const result = await task;
    if (titleSavePromise.current === task) {
      titleSavePromise.current = null;
    }
    return result;
  }

  async function flushPendingContent(): Promise<boolean> {
    if (!contentDirty.current || !editor || !canEdit) return true;

    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }

    const version = saveVersion.current;
    const content = editor.getJSON();
    const operation = saveQueue.current
      .catch(() => undefined)
      .then(async () => {
        setSaveMessage("Saving changes…");
        const updated = await updateDocument(userId, document.id, {
          content,
        });
        if (mounted.current && version === saveVersion.current) {
          contentDirty.current = false;
          setSaveMessage("All changes saved");
          setSaveError("");
          onSaved(updated);
        }
      });

    saveQueue.current = operation;

    try {
      await operation;
      return true;
    } catch (cause) {
      if (mounted.current) {
        setSaveMessage("Changes not saved");
        setSaveError(
          cause instanceof Error
            ? cause.message
            : "The latest changes could not be saved.",
        );
      }
      return false;
    }
  }

  async function handleBack() {
    if (leaving) return;
    setLeaving(true);
    editor?.setEditable(false);

    const titleSaved = await saveTitle();
    const contentSaved = await flushPendingContent();

    if (titleSaved && contentSaved) {
      onBack();
    } else {
      editor?.setEditable(canEdit);
      setLeaving(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this document? This cannot be undone.")) return;
    setDeleteBusy(true);
    setSaveError("");
    try {
      await onDelete();
    } catch (cause) {
      setSaveError(
        cause instanceof Error ? cause.message : "The document could not be deleted.",
      );
      setDeleteBusy(false);
    }
  }

  return (
    <div className="editor-page">
      <header className="editor-topbar">
        <div className="editor-topbar-left">
          <button
            className="icon-button back-button"
            onClick={handleBack}
            disabled={leaving}
            aria-label="Back to documents"
          >
            <ArrowLeft size={18} />
          </button>
          <div className="editor-brand-mark">
            <span />
            <span />
            <span />
            <span />
          </div>
          <div className="editor-document-title">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              onBlur={() => void saveTitle()}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
              }}
              aria-label="Document title"
              disabled={!canEdit || leaving}
              maxLength={120}
            />
            <span className="editor-location">Saved in your workspace</span>
          </div>
        </div>

        <div className="editor-topbar-right">
          <div className="save-indicator" aria-live="polite">
            {saveMessage.includes("Saving") ? (
              <LoaderCircle className="spin" size={14} />
            ) : (
              <Check size={14} />
            )}
            <span>{saveMessage}</span>
          </div>
          <span className={"role-pill role-" + document.access_role}>
            {document.access_role}
          </span>
          {isOwner && (
            <button className="primary-button share-button" onClick={onShare}>
              <Share2 size={16} />
              Share
            </button>
          )}
          {isOwner && (
            <button
              className="icon-button danger-icon"
              onClick={handleDelete}
              disabled={deleteBusy}
              aria-label="Delete document"
              title="Delete document"
            >
              <Trash2 size={17} />
            </button>
          )}
        </div>
      </header>

      <div className="editor-workspace">
        <div className="editor-canvas-header">
          <div>
            <p className="eyebrow">DOCUMENT EDITOR</p>
            <p className="editor-hint">
              {canEdit
                ? "Your writing is saved automatically."
                : "You have view-only access to this document."}
            </p>
          </div>
          <span className="document-private-label">
            <span className="document-status-dot" />
            {isOwner ? "Private document" : "Shared with you"}
          </span>
        </div>

        <div className="editor-paper">
          <div
            className="format-toolbar"
            role="toolbar"
            aria-label="Text formatting"
            data-toolbar-revision={toolbarRevision}
          >
            <div className="format-group">
              <ToolbarButton
                label="Paragraph"
                icon={Pilcrow}
                active={Boolean(editor?.isActive("paragraph"))}
                disabled={!editor || !canEdit || leaving}
                onClick={() => editor?.chain().focus().setParagraph().run()}
              />
              <span className="format-divider" />
              <ToolbarButton
                label="Heading 1"
                icon={Heading1}
                active={Boolean(editor?.isActive("heading", { level: 1 }))}
                disabled={!editor || !canEdit || leaving}
                onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
              />
              <ToolbarButton
                label="Heading 2"
                icon={Heading2}
                active={Boolean(editor?.isActive("heading", { level: 2 }))}
                disabled={!editor || !canEdit || leaving}
                onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
              />
            </div>

            <span className="format-divider" />

            <div className="format-group">
              <ToolbarButton
                label="Bold"
                icon={Bold}
                active={Boolean(editor?.isActive("bold"))}
                disabled={!editor || !canEdit || leaving}
                onClick={() => editor?.chain().focus().toggleBold().run()}
              />
              <ToolbarButton
                label="Italic"
                icon={Italic}
                active={Boolean(editor?.isActive("italic"))}
                disabled={!editor || !canEdit || leaving}
                onClick={() => editor?.chain().focus().toggleItalic().run()}
              />
              <ToolbarButton
                label="Underline"
                icon={UnderlineIcon}
                active={Boolean(editor?.isActive("underline"))}
                disabled={!editor || !canEdit || leaving}
                onClick={() => editor?.chain().focus().toggleUnderline().run()}
              />
            </div>

            <span className="format-divider" />

            <div className="format-group">
              <ToolbarButton
                label="Bulleted list"
                icon={List}
                active={Boolean(editor?.isActive("bulletList"))}
                disabled={!editor || !canEdit || leaving}
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
              />
              <ToolbarButton
                label="Numbered list"
                icon={ListOrdered}
                active={Boolean(editor?.isActive("orderedList"))}
                disabled={!editor || !canEdit || leaving}
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
              />
            </div>

            <span className="format-divider" />

            <div className="format-group">
              <ToolbarButton
                label="Undo"
                icon={Undo2}
                disabled={
                  !editor ||
                  !canEdit ||
                  leaving ||
                  !editor.can().chain().focus().undo().run()
                }
                onClick={() => editor?.chain().focus().undo().run()}
              />
              <ToolbarButton
                label="Redo"
                icon={Redo2}
                disabled={
                  !editor ||
                  !canEdit ||
                  leaving ||
                  !editor.can().chain().focus().redo().run()
                }
                onClick={() => editor?.chain().focus().redo().run()}
              />
            </div>
          </div>

          {editor ? (
            <EditorContent editor={editor} />
          ) : (
            <div className="editor-loading">Preparing editor…</div>
          )}
        </div>

        {saveError && (
          <div className="editor-error" role="alert">
            {saveError}
          </div>
        )}
        <div className="editor-footer-note">
          <span>Folio editor</span>
          <span>Rich text · Automatic saving · Persistent documents</span>
        </div>
      </div>
    </div>
  );
}
