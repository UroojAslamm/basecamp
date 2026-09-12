import RecordClient from "./RecordClient";
import { PageGate } from "@/components/basecamp/PageGate";

export default function RecordPage() {
  return (
    <main className="flex-1 w-full bg-background min-h-0 px-container-padding-mobile sm:px-gutter py-6 sm:py-space-xl pb-[calc(var(--app-bottom)+2rem)]">
      <PageGate>
        <RecordClient />
      </PageGate>
    </main>
  );
}
