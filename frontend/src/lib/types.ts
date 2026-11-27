import type { JSONContent } from "@tiptap/core";

export type AccessRole = "owner" | "editor" | "viewer";
export type SharePermission = "editor" | "viewer";

export interface DemoUser {
  id: string;
  email: string;
  display_name: string;
}

export interface DocumentRecord {
  id: string;
  owner_id: string;
  title: string;
  content: JSONContent;
  access_role: AccessRole;
  created_at: string;
  updated_at: string;
}

export interface DocumentShare {
  user_id: string;
  email: string;
  display_name: string;
  permission: SharePermission;
  created_at: string;
}
