import StudyClient from "./StudyClient";
import { PageGate } from "@/components/basecamp/PageGate";

export default async function StudyPage({ searchParams }: { searchParams?: Promise<{ lecture?: string; tab?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex-1 w-full bg-background min-h-0">
      <PageGate variant="split">
        <StudyClient initialLecture={params?.lecture} initialTab={params?.tab} />
      </PageGate>
    </main>
  );
}
