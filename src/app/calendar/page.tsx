import { Sidebar } from "@/components/basecamp/Sidebar";
import { Header } from "@/components/basecamp/Header";
import CalendarClient from "./CalendarClient";

export default async function CalendarPage({ searchParams }: { searchParams?: Promise<{ edit?: string }> }) {
  const params = await searchParams;
  return (
    <>
      <Sidebar active="calendar" />
      <div className="pl-[220px] flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 w-full bg-background min-h-0 px-gutter py-space-xl">
          <CalendarClient initialEditId={params?.edit} />
        </main>
      </div>
    </>
  );
}
