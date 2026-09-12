import { Sidebar } from "@/components/basecamp/Sidebar";
import { Header } from "@/components/basecamp/Header";
import StudyClient from "./StudyClient";

export default function StudyPage() {
  return (
    <>
      <Sidebar active="study" />
      <div className="pl-[220px] flex flex-col min-h-screen">
        <Header />
        <main className="flex-1 w-full bg-background min-h-0 px-gutter py-space-xl">
          <StudyClient />
        </main>
      </div>
    </>
  );
}
