import AgentClient from "./AgentClient";
import { PageGate } from "@/components/basecamp/PageGate";

export default async function AgentPage({ searchParams }: { searchParams?: Promise<{ session?: string; prompt?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex-1 w-full bg-background min-h-0">
      <PageGate variant="split">
        <AgentClient initialSession={params?.session} initialPrompt={params?.prompt} />
      </PageGate>
    </main>
  );
}
