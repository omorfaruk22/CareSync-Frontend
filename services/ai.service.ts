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

/* ------------------------------------------------------------------ */
/* Cross-device chat history (docs/ai-chat-history.md)                 */
/*                                                                     */
/* Display-only: turns expire 30 minutes after the server saves them,  */
/* never enter model context, and are only written for successful      */
/* exchanges. Ownership comes from the session cookie — the client     */
/* never sends user ids or timestamps.                                 */
/* ------------------------------------------------------------------ */

export interface AiHistoryTurn {
  turnId: string;
  question: string;
  reply: string;
  recommendedDepartment?: string;
  createdAt: string;
  expiresAt: string;
}

function mapHistoryTurn(raw: unknown): AiHistoryTurn | null {
  if (typeof raw !== "object" || raw === null) return null;
  const row = raw as Record<string, unknown>;
  const turnId = typeof row.turnId === "string" ? row.turnId : "";
  const question = typeof row.question === "string" ? row.question : "";
  const reply = typeof row.reply === "string" ? row.reply : "";
  if (!turnId || !question || !reply) return null;
  return {
    turnId,
    question,
    reply,
    recommendedDepartment:
      typeof row.recommendedDepartment === "string"
        ? row.recommendedDepartment
        : undefined,
    createdAt:
      typeof row.createdAt === "string"
        ? row.createdAt
        : new Date().toISOString(),
    expiresAt:
      typeof row.expiresAt === "string"
        ? row.expiresAt
        : new Date(Date.now() + 30 * 60_000).toISOString(),
  };
}

/** GET /ai/history — at most 100 unexpired turns, oldest first. */
export async function getChatHistory(): Promise<ApiEnvelope<AiHistoryTurn[]>> {
  const res = await api.get<ApiEnvelope<unknown[]>>("/ai/history");
  const rows = Array.isArray(res.data) ? res.data : [];
  return {
    ...res,
    data: rows
      .map(mapHistoryTurn)
      .filter((turn): turn is AiHistoryTurn => turn !== null),
  };
}

/**
 * POST /ai/history — idempotent per `turnId` (a retry with the same UUID
 * does not extend the 30-minute expiry). Only call this after a reply has
 * been successfully displayed.
 */
export async function saveChatTurn(turn: {
  turnId: string;
  question: string;
  reply: string;
  recommendedDepartment?: string;
}): Promise<void> {
  await api.post("/ai/history", {
    turnId: turn.turnId,
    question: turn.question.slice(0, 2000),
    reply: turn.reply.slice(0, 5000),
    ...(turn.recommendedDepartment
      ? { recommendedDepartment: turn.recommendedDepartment.slice(0, 100) }
      : {}),
  });
}

/** DELETE /ai/history — immediately remove all of the patient's turns. */
export async function clearChatHistory(): Promise<void> {
  await api.delete("/ai/history");
}
