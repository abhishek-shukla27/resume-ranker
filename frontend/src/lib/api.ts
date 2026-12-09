import { signOut, type Auth, type User } from "firebase/auth";

import { ApiError } from "@/lib/errors";
import { getFirebaseAuth } from "@/lib/firebase";
import type { CreateWorkspaceResponse, MeResponse } from "@/lib/types";

const BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000"
).replace(/\/+$/, "");

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  user?: User | null;
  auth?: Auth;
}

async function parseErrorResponse(response: Response): Promise<ApiError> {
  try {
    const data = (await response.json()) as {
      error?: {
        code?: string;
        message?: string;
        fields?: Record<string, string[]>;
      };
    };
    const code = data?.error?.code || "request_failed";
    const message = data?.error?.message || "Something went wrong. Please try again.";
    const fields = data?.error?.fields;
    return new ApiError(response.status, code, message, fields);
  } catch {
    return new ApiError(
      response.status,
      "request_failed",
      "Something went wrong. Please try again.",
    );
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const auth = options.auth ?? getFirebaseAuth();
  const user = options.user ?? auth.currentUser;
  if (!user) {
    throw new ApiError(401, "not_authenticated", "Sign in to continue.");
  }

  const doFetch = async (forceRefresh: boolean): Promise<Response> => {
    const token = await user.getIdToken(forceRefresh);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
    };
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    return fetch(`${BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  };

  let response = await doFetch(false);
  if (response.status === 401) {
    response = await doFetch(true);
    if (response.status === 401) {
      await signOut(auth);
      throw await parseErrorResponse(response);
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response);
  }

  return (await response.json()) as T;
}

export function getMe(user?: User | null, auth?: Auth): Promise<MeResponse> {
  return apiRequest<MeResponse>("/api/v1/me/", { method: "GET", user, auth });
}

export function updateMe(
  fullName: string,
  user?: User | null,
  auth?: Auth,
): Promise<MeResponse> {
  return apiRequest<MeResponse>("/api/v1/me/", {
    method: "PATCH",
    body: { full_name: fullName },
    user,
    auth,
  });
}

export function createWorkspace(
  name: string,
  fullName?: string,
  user?: User | null,
  auth?: Auth,
): Promise<CreateWorkspaceResponse> {
  const payload: Record<string, string> = { name };
  if (fullName !== undefined && fullName.trim() !== "") {
    payload.full_name = fullName;
  }
  return apiRequest<CreateWorkspaceResponse>("/api/v1/onboarding/organization/", {
    method: "POST",
    body: payload,
    user,
    auth,
  });
}
