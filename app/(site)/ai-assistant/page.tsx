import type { Metadata } from "next";

import { ChatInterface } from "@/components/ai-assistant/ChatInterface";
import { PageHeader } from "@/components/shared/PageHeader";

export const metadata: Metadata = {
  title: "AI Health Assistant",
  description:
    "Describe your symptoms to CareSync's AI Health Assistant for initial triage guidance, department recommendations and specialist suggestions — with clear safety disclaimers.",
  alternates: { canonical: "/ai-assistant" },
};

/** AI Health Assistant chat page. */
export default function AiAssistantPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="AI Health Assistant"
        title="Describe symptoms, get pointed the right way"
        description="Our assistant suggests medical departments and CareSync specialists based on what you describe. Guidance only — always confirm with a licensed professional."
      />
      <div className="mx-auto max-w-3xl">
        <ChatInterface />
      </div>
    </div>
  );
}
