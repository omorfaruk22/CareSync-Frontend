import { api, ApiEnvelope } from "@/lib/api-client";
import type { ChatMessage, ChatReply } from "@/types";

interface RawTriage {
  guidance?: string;
  emergency?: boolean;
  departments?: string[];
  specialists?: Record<string, unknown>[];
  disclaimer?: string;
}

/**
 * CareSync AI Health Assistant. The API key lives on the backend — the
 * frontend sends the latest user question to `POST /ai/triage` and maps the
 * triage payload (guidance + department/specialist recommendations) onto
 * the chat reply contract. The backend's disclaimer travels with every
 * response; the UI also keeps its own always-visible disclaimer banner.
 */
export async function sendChat(
  messages: Pick<ChatMessage, "role" | "content">[],
): Promise<ApiEnvelope<ChatReply>> {
  const lastUser = [...messages]
    .reverse()
    .find((message) => message.role === "user");
  const question = (lastUser?.content ?? "").trim();

  const res = await api.post<ApiEnvelope<RawTriage>>("/ai/triage", {
    question,
  });
  const raw = res.data ?? {};
  const specialists = (raw.specialists ?? []).map((doctor) =>
    String(doctor._id ?? doctor.id ?? ""),
  );

  return {
    ...res,
    data: {
      reply: raw.guidance ?? "",
      recommendedDepartment: raw.departments?.[0],
      recommendedSpecialistIds: specialists.filter(Boolean).length
        ? specialists.filter(Boolean)
        : undefined,
    },
  };
}
