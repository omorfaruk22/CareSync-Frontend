import { api, ApiEnvelope } from "@/lib/api-client";
import { mapUser } from "@/lib/mappers";
import type { User } from "@/types";

export interface ProfilePayload {
  name?: string;
  bio?: string;
  phone?: string;
  avatar?: string;
}

/** Update the authenticated user's profile (backend: PATCH /users/me). */
export async function updateProfile(
  payload: ProfilePayload,
): Promise<ApiEnvelope<User>> {
  const res = await api.patch<ApiEnvelope<Record<string, unknown>>>(
    "/users/me",
    payload,
  );
  return { ...res, data: mapUser(res.data ?? {}) };
}

/**
 * Upload an avatar image through the ImgBB API.
 * The key is public (NEXT_PUBLIC_IMGBB_API_KEY) and only allows image
 * uploads — it is never hardcoded in source.
 */
export async function uploadImageToImgBB(file: File): Promise<string> {
  const key = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!key) {
    throw new Error(
      "Image upload is not configured. Set NEXT_PUBLIC_IMGBB_API_KEY in .env.local.",
    );
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(key)}`,
    { method: "POST", body: formData },
  );

  if (!response.ok) {
    throw new Error("Image upload failed. Please try a different image.");
  }

  const payload = (await response.json().catch(() => null)) as {
    data?: { url?: string };
    error?: { message?: string };
  } | null;

  const url = payload?.data?.url;
  if (!url) {
    throw new Error(
      payload?.error?.message ?? "Image upload failed. Please try again.",
    );
  }
  return url;
}
