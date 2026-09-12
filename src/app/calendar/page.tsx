import CalendarClient from "./CalendarClient";

export default async function CalendarPage({ searchParams }: { searchParams?: Promise<{ edit?: string }> }) {
  const params = await searchParams;
  return (
    <main className="flex-1 w-full bg-background min-h-0 px-gutter py-space-xl">
      <CalendarClient initialEditId={params?.edit} />
    </main>
  );
}
