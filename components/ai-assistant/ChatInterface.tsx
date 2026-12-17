"use client";

import { useMutation } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getDepartment } from "@/constants/departments";
import { ApiError } from "@/lib/api-client";
import { sendChat } from "@/services/ai.service";
import type { ChatMessage } from "@/types";

const STARTERS = [
  "I have had a fever and sore throat for three days",
  "Which department should I visit for persistent headaches?",
  "My father has high blood pressure — what specialist do we need?",
  "What is the process for booking a pediatrician online?",
];

const EMERGENCY_PATTERN =
  /(can'?t breathe|cannot breathe|chest pain|unconscious|severe bleeding|stroke|heart attack|seizure|emergency|poisoning|suicid)/i;

interface DisplayMessage extends ChatMessage {
  departmentSlug?: string;
}

let messageCounter = 0;
function nextId(): string {
  messageCounter += 1;
  return `msg-${messageCounter}`;
}

/**
 * Interactive AI health triage chat. Always displays the safety disclaimer
 * and never frames replies as a confirmed diagnosis.
 */
export function ChatInterface() {
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [emergencyFlag, setEmergencyFlag] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const chatMutation = useMutation({
    mutationFn: sendChat,
  });

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, chatMutation.isPending]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || chatMutation.isPending) return;

    const isEmergency = EMERGENCY_PATTERN.test(content);
    setEmergencyFlag(isEmergency);

    const userMessage: DisplayMessage = {
      id: nextId(),
      role: "user",
      content,
      createdAt: new Date().toISOString(),
    };

    const history = [...messages, userMessage];
    setMessages(history);
    setDraft("");

    try {
      const result = await chatMutation.mutateAsync(
        history.map(({ role, content: body }) => ({ role, content: body })),
      );
      const reply = result.data;
      const departmentSlug = reply?.recommendedDepartment
        ? getDepartment(
            reply.recommendedDepartment.toLowerCase().replace(/\s+/g, "-"),
          )?.slug ??
          getDepartment(reply.recommendedDepartment.toLowerCase())?.slug
        : undefined;

      const assistantMessage: DisplayMessage = {
        id: nextId(),
        role: "assistant",
        content:
          reply?.reply ??
          "I could not generate a response right now. Please try again.",
        createdAt: new Date().toISOString(),
        recommendedDepartment: reply?.recommendedDepartment,
        departmentSlug,
        recommendedSpecialistIds: reply?.recommendedSpecialistIds,
      };
      setMessages((current) => [...current, assistantMessage]);
    } catch (error) {
      // Surface the real failure instead of one generic sentence: the
      // backend distinguishes role (403), rate limits (429) and outages.
      let content: string;
      if (error instanceof ApiError && error.status === 403) {
        content =
          "AI triage is available to patient accounts only. Sign in with a patient account to use this assistant — and remember, guidance here is never a diagnosis.";
      } else if (error instanceof ApiError && error.status === 429) {
        content =
          "You have reached the AI rate limit (10 requests per hour). Please wait a little before asking again — your symptoms are not lost.";
      } else if (error instanceof ApiError && error.status !== 0) {
        content = `${error.message} Please try again — if your symptoms are urgent, contact a healthcare professional directly.`;
      } else {
        content =
          "I could not reach the CareSync AI service. Please try again in a moment — if your symptoms are urgent, contact a healthcare professional directly.";
      }
      setMessages((current) => [
        ...current,
        {
          id: nextId(),
          role: "assistant",
          content,
          createdAt: new Date().toISOString(),
        },
      ]);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void send(draft);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void send(draft);
    }
  }

  return (
    <div className="space-y-4">
      {/* Safety disclaimer — always visible */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-xl border border-amber-500/40 bg-amber-500/8 p-4"
      >
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        <div className="text-sm">
          <p className="font-semibold text-amber-700 dark:text-amber-400">
            AI guidance only — not a medical diagnosis
          </p>
          <p className="mt-0.5 text-muted-foreground">
            CareSync&apos;s assistant provides initial triage guidance and
            department suggestions. It does{" "}
            <strong>not</strong> replace professional medical advice,
            diagnosis or treatment.{" "}
            <strong>
              If you have emergency symptoms, seek urgent professional medical
              care immediately
            </strong>{" "}
            or contact your local emergency services.
          </p>
        </div>
      </div>

      {/* Emergency alert */}
      {emergencyFlag && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-destructive/40 bg-destructive/8 p-4"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="text-sm">
            <p className="font-semibold text-destructive">
              Your message may describe an emergency
            </p>
            <p className="mt-0.5 text-muted-foreground">
              Please stop and contact emergency services or go to the nearest
              emergency department now. The assistant below is not equipped to
              handle emergencies.
            </p>
          </div>
        </div>
      )}

      {/* Chat window */}
      <div className="flex h-[540px] flex-col overflow-hidden rounded-xl border bg-card shadow-sm">
        {/* Header */}
        <div className="flex items-center gap-2.5 border-b bg-muted/40 px-4 py-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/12 text-primary">
            <Sparkles className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-sm font-semibold">CareSync Health Assistant</p>
            <p className="text-xs text-muted-foreground">
              Triage guidance · department & specialist suggestions
            </p>
          </div>
        </div>

        {/* Messages */}
        <div
          ref={scrollRef}
          className="flex-1 space-y-4 overflow-y-auto p-4"
          aria-live="polite"
        >
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Bot className="h-6 w-6" />
              </span>
              <p className="mt-3 text-sm font-semibold">
                Describe your symptoms to get started
              </p>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                I&apos;ll suggest a department and the specialists available on
                CareSync. For emergencies, please seek immediate care.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    onClick={() => void send(starter)}
                    className="cursor-pointer rounded-full border bg-background px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    {starter}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <ChatBubble key={message.id} message={message} />
          ))}

          {chatMutation.isPending && (
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
                <Bot className="h-4 w-4" />
              </span>
              <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-muted px-4 py-3">
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:0ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:150ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground [animation-delay:300ms]" />
              </div>
            </div>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="border-t bg-muted/30 p-3"
          aria-label="Message the AI assistant"
        >
          <div className="flex items-end gap-2">
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              rows={2}
              maxLength={2000}
              placeholder="Describe your symptoms or ask a health question… (Enter to send, Shift+Enter for a new line)"
              aria-label="Your message"
              className="min-h-[52px] resize-none bg-card"
            />
            <Button
              type="submit"
              size="icon"
              className="h-[52px] w-[52px] shrink-0"
              disabled={chatMutation.isPending || !draft.trim()}
              aria-label="Send message"
            >
              {chatMutation.isPending ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
            </Button>
          </div>
          <p className="mt-1.5 text-center text-[11px] text-muted-foreground">
            AI responses may be imperfect — always confirm with a licensed
            professional.
          </p>
        </form>
      </div>
    </div>
  );
}

function ChatBubble({ message }: { message: DisplayMessage }) {
  const isUser = message.role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
          <p className="whitespace-pre-line">{message.content}</p>
        </div>
      </div>
    );
  }

  const departmentSlug =
    message.departmentSlug ??
    (message.recommendedDepartment
      ? message.recommendedDepartment.toLowerCase().replace(/\s+/g, "-")
      : undefined);

  return (
    <div className="flex items-start gap-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/12 text-primary">
        <Bot className="h-4 w-4" />
      </span>
      <div className="max-w-[85%] space-y-2.5">
        <div className="rounded-2xl rounded-tl-sm bg-muted px-4 py-2.5 text-sm">
          <p className="whitespace-pre-line">{message.content}</p>
          <p className="mt-2 border-t border-border/60 pt-1.5 text-[11px] text-muted-foreground">
            General guidance only — not a confirmed diagnosis.
          </p>
        </div>

        {message.recommendedDepartment && (
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link
                href={`/find-specialists?department=${departmentSlug ?? ""}`}
              >
                View {message.recommendedDepartment} specialists
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link href="/find-specialists">
                Browse all specialists
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
