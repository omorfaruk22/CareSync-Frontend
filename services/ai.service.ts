import { api, ApiEnvelope } from "@/lib/api-client";
import type { ChatMessage, ChatReply } from "@/types";

/**
 * CareSync AI Health Assistant. The API key lives on the backend — the
 * frontend only forwards the conversation to POST /ai/chat.
 */
export async function sendChat(
  messages: Pick<ChatMessage, "role" | "content">[],
): Promise<ApiEnvelope<ChatReply>> {
  return api.post<ApiEnvelope<ChatReply>>("/ai/chat", { messages });
}
