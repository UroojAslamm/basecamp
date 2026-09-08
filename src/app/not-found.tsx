import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex">
      <aside className="hidden lg:flex w-[220px] bg-surface-container-high border-r border-border flex-col justify-between select-none shrink-0">
        <div className="flex flex-col h-full overflow-hidden">
          <div className="h-16 flex items-center px-space-lg border-b border-border">
            <span className="font-headline-sm text-headline-sm text-secondary tracking-tight">BaseCamp</span>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center px-space-md gap-space-md">
            <div className="w-12 h-12 rounded-xl bg-primary-container flex items-center justify-center text-on-primary">
              <span className="material-symbols-outlined text-[24px]">school</span>
            </div>
            <div className="text-center">
              <p className="font-label-kicker text-label-kicker uppercase text-foreground-muted">404</p>
              <p className="font-body-sm text-body-sm text-secondary">Path not found</p>
            </div>
            <p className="font-tabular-counter text-tabular-counter text-foreground-muted text-center px-2">Your study partner is here to help</p>
          </div>
          <div className="p-space-sm border-t border-border">
            <div className="flex items-center gap-space-sm px-space-xs py-1.5 rounded bg-surface-container">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
              <span className="font-tabular-counter text-tabular-counter text-foreground-muted">Partner active</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-h-screen">
        <header className="h-16 bg-surface/90 backdrop-blur-md border-b border-border flex items-center justify-between px-gutter shrink-0">
          <div className="flex items-center gap-space-sm">
            <Link href="/" className="font-headline-sm text-headline-sm text-secondary tracking-tight lg:hidden">BaseCamp</Link>
            <div className="hidden sm:flex items-center gap-space-xs bg-surface-container-lowest border border-border px-space-sm py-1.5 rounded">
              <span className="material-symbols-outlined text-[16px] text-foreground-muted">auto_stories</span>
              <span className="font-tabular-counter text-tabular-counter text-secondary font-medium">404 — Your partner couldn&apos;t find this page</span>
            </div>
          </div>
          <div className="flex items-center gap-space-sm">
            <Link href="/study" className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors font-label-md">
              <span className="material-symbols-outlined text-[16px]">home</span> Dashboard
            </Link>
          </div>
        </header>

        <main className="flex-1 bg-background px-gutter py-space-xl flex items-center justify-center">
          <div className="w-full max-w-3xl">
            <div className="bg-surface-container-lowest border border-border rounded-xl shadow-sm overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-primary via-primary-container to-tertiary-container"></div>

              <div className="p-8 sm:p-10 flex flex-col gap-8">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-baseline gap-3">
                      <span className="font-display text-display sm:text-[72px] leading-none tracking-tight text-secondary">404</span>
                      <span className="font-headline-sm text-headline-sm text-primary -mb-1">— let&apos;s get you back</span>
                    </div>
                    <h1 className="font-headline-md text-headline-md text-secondary leading-tight max-w-[28ch]">
                      Your study partner hit a dead end.
                    </h1>
                    <p className="font-body-md text-body-md text-foreground-muted max-w-[48ch] leading-relaxed">
                      This page isn&apos;t available — it may have moved, been renamed, or is still being prepared. No worries, I&apos;ll help you pick up right where you left off.
                    </p>
                  </div>

                  <div className="shrink-0 flex flex-col items-center gap-3">
                    <div className="w-28 h-28 rounded-full bg-surface-container flex items-center justify-center border border-border shadow-inner">
                      <span className="material-symbols-outlined text-[48px] text-primary" style={{ fontVariationSettings: "\"FILL\" 1" }}>psychology</span>
                    </div>
                    <span className="font-tabular-counter text-tabular-counter text-foreground-muted bg-surface-variant px-2 py-0.5 rounded">BaseCamp • Study Partner</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <Link href="/study" className="group p-4 rounded-lg bg-surface-container-high/60 hover:bg-surface-container border border-border hover:border-outline transition-colors flex flex-col gap-2">
                    <span className="w-8 h-8 rounded bg-primary-container text-on-primary flex items-center justify-center"><span className="material-symbols-outlined text-[18px]">menu_book</span></span>
                    <span className="font-label-lg text-label-lg text-secondary group-hover:text-primary">Study</span>
                    <span className="font-body-sm text-body-sm text-foreground-muted">Continue your courses</span>
                  </Link>
                  <Link href="/agent" className="group p-4 rounded-lg bg-surface-container-high/60 hover:bg-surface-container border border-border hover:border-outline transition-colors flex flex-col gap-2">
                    <span className="w-8 h-8 rounded bg-secondary-container text-on-secondary-container flex items-center justify-center"><span className="material-symbols-outlined text-[18px]">chat</span></span>
                    <span className="font-label-lg text-label-lg text-secondary group-hover:text-primary">Ask your partner</span>
                    <span className="font-body-sm text-body-sm text-foreground-muted">Get help & answers</span>
                  </Link>
                  <Link href="/calendar" className="group p-4 rounded-lg bg-surface-container-high/60 hover:bg-surface-container border border-border hover:border-outline transition-colors flex flex-col gap-2">
                    <span className="w-8 h-8 rounded bg-tertiary-fixed text-on-tertiary-fixed flex items-center justify-center"><span className="material-symbols-outlined text-[18px]">calendar_today</span></span>
                    <span className="font-label-lg text-label-lg text-secondary group-hover:text-primary">Calendar</span>
                    <span className="font-body-sm text-body-sm text-foreground-muted">Review your schedule</span>
                  </Link>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 pt-2 border-t border-border">
                  <Link href="/" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-primary-container text-surface-container-high font-label-lg shadow-sm hover:brightness-105 active:scale-[0.99] transition-all">
                    <span className="material-symbols-outlined text-[18px]">cottage</span>
                    Back to BaseCamp
                  </Link>
                  <Link href="/finance" className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-primary font-label-lg transition-colors">
                    <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
                    Open Finance
                  </Link>
                  <span className="sm:ml-auto font-tabular-counter text-tabular-counter text-foreground-muted">BC-404 • Partner active</span>
                </div>
              </div>
            </div>

            <p className="text-center font-tabular-counter text-tabular-counter text-foreground-muted mt-4">
              Tip: looking for a lecture recording? The recording overlay (<span className="text-secondary font-medium">1f2ae...</span>) was intentionally excluded — head to <Link href="/study" className="text-primary hover:underline font-medium">Study</Link> instead.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}