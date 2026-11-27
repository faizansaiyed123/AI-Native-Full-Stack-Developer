import type {
  DemoUser,
  DocumentRecord,
  DocumentShare,
  SharePermission,
} from "@/lib/types";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(
  path: string,
  userId: string | null,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  if (userId) headers.set("X-User-Id", userId);
  if (options.body && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(API_BASE_URL + "/api/v1" + path, {
      ...options,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error(
      "Could not reach the API. Check that the backend is running and NEXT_PUBLIC_API_URL is correct.",
    );
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as
      | { detail?: string }
      | null;
    throw new ApiError(
      payload?.detail || "Request failed (" + response.status + ").",
      response.status,
    );
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function getDemoUsers(): Promise<DemoUser[]> {
  return request("/users/demo", null);
}

export function getDocuments(userId: string): Promise<DocumentRecord[]> {
  return request("/documents", userId);
}

export function createDocument(
  userId: string,
  title = "Untitled document",
): Promise<DocumentRecord> {
  return request("/documents", userId, {
    method: "POST",
    body: JSON.stringify({ title }),
  });
}

export function getDocument(
  userId: string,
  documentId: string,
): Promise<DocumentRecord> {
  return request("/documents/" + encodeURIComponent(documentId), userId);
}

export function updateDocument(
  userId: string,
  documentId: string,
  changes: { title?: string; content?: DocumentRecord["content"] },
): Promise<DocumentRecord> {
  return request("/documents/" + encodeURIComponent(documentId), userId, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteDocument(
  userId: string,
  documentId: string,
): Promise<void> {
  return request("/documents/" + encodeURIComponent(documentId), userId, {
    method: "DELETE",
  });
}

export function importTextDocument(
  userId: string,
  file: File,
): Promise<DocumentRecord> {
  const formData = new FormData();
  formData.append("file", file);
  return request("/documents/import", userId, {
    method: "POST",
    body: formData,
  });
}

export function getDocumentShares(
  userId: string,
  documentId: string,
): Promise<DocumentShare[]> {
  return request(
    "/documents/" + encodeURIComponent(documentId) + "/shares",
    userId,
  );
}

export function setDocumentShare(
  userId: string,
  documentId: string,
  sharedUserId: string,
  permission: SharePermission,
): Promise<DocumentShare> {
  return request(
    "/documents/" + encodeURIComponent(documentId) + "/shares",
    userId,
    {
      method: "POST",
      body: JSON.stringify({
        user_id: sharedUserId,
        permission,
      }),
    },
  );
}

export function removeDocumentShare(
  userId: string,
  documentId: string,
  sharedUserId: string,
): Promise<void> {
  return request(
    "/documents/" +
      encodeURIComponent(documentId) +
      "/shares/" +
      encodeURIComponent(sharedUserId),
    userId,
    { method: "DELETE" },
  );
}
