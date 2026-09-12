import CalendarClient from "./CalendarClient";
import { PageGate } from "@/components/basecamp/PageGate";

export default async function CalendarPage({ searchParams }: { searchParams?: Promise<{ edit?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex-1 w-full bg-background min-h-0 px-container-padding-mobile sm:px-gutter py-6 sm:py-space-xl pb-[calc(var(--app-bottom)+2rem)]">
      <PageGate>
        <CalendarClient initialEditId={params?.edit} />
      </PageGate>
    </main>
  );
}
