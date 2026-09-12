import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-gutter py-space-xl">
      <div className="w-full max-w-2xl">
        <div className="bg-surface-container-lowest border border-border rounded-[2px] shadow-sm overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-primary via-primary-container to-tertiary-container" />

          <div className="p-8 sm:p-10 flex flex-col gap-8">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-[2px] bg-primary-container flex items-center justify-center text-on-primary">
                <span className="material-symbols-outlined text-[24px]">school</span>
              </div>
              <span className="font-headline-sm text-headline-sm text-secondary tracking-tight">BaseCamp</span>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-headline-lg text-headline-lg text-secondary leading-tight max-w-[24ch]">
                Your AI study partner, always in session.
              </h1>
              <p className="font-body-md text-body-md text-foreground-muted max-w-[48ch] leading-relaxed">
                Record lectures, generate notes and practice questions, track deadlines, and manage your finances — all from one agent-driven workspace.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link href="/study" className="group p-4 rounded-[2px] bg-surface-container-high/60 hover:bg-surface-container border border-border hover:border-outline transition-colors flex flex-col gap-2">
                <span className="w-8 h-8 rounded-[2px] bg-primary-container text-on-primary flex items-center justify-center"><span className="material-symbols-outlined text-[18px]">menu_book</span></span>
                <span className="font-label-lg text-label-lg text-secondary group-hover:text-primary">Study</span>
                <span className="font-body-sm text-body-sm text-foreground-muted">Courses, notes & practice</span>
              </Link>
              <Link href="/agent" className="group p-4 rounded-[2px] bg-surface-container-high/60 hover:bg-surface-container border border-border hover:border-outline transition-colors flex flex-col gap-2">
                <span className="w-8 h-8 rounded-[2px] bg-secondary-container text-on-secondary-container flex items-center justify-center"><span className="material-symbols-outlined text-[18px]">chat</span></span>
                <span className="font-label-lg text-label-lg text-secondary group-hover:text-primary">Agent</span>
                <span className="font-body-sm text-body-sm text-foreground-muted">Ask, delegate, get answers</span>
              </Link>
              <Link href="/calendar" className="group p-4 rounded-[2px] bg-surface-container-high/60 hover:bg-surface-container border border-border hover:border-outline transition-colors flex flex-col gap-2">
                <span className="w-8 h-8 rounded-[2px] bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center"><span className="material-symbols-outlined text-[18px]">calendar_today</span></span>
                <span className="font-label-lg text-label-lg text-secondary group-hover:text-primary">Calendar</span>
                <span className="font-body-sm text-body-sm text-foreground-muted">Deadlines & schedule</span>
              </Link>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-border">
              <Link href="/agent" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-[2px] bg-primary-container text-surface-container-high font-label-lg shadow-sm hover:brightness-105 active:scale-[0.99] transition-all">
                <span className="material-symbols-outlined text-[18px]">login</span>
                Enter Workspace
              </Link>
              <span className="sm:ml-auto font-tabular-counter text-tabular-counter text-foreground-muted">Signed in as Julian Vance</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
