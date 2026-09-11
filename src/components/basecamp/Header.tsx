export function Header() {
  return (
    <header className="sticky top-0 h-16 bg-surface/90 backdrop-blur-md border-b border-border z-40 flex items-center justify-between px-gutter shrink-0">
      <div className="flex items-center gap-space-md">
        <div className="flex items-center gap-space-xs bg-surface-container-lowest border border-border px-space-sm py-1.5 rounded">
          <span className="material-symbols-outlined text-[16px] text-foreground-muted">terminal</span>
          <span className="font-tabular-counter text-tabular-counter text-secondary font-medium">Agent Session Active</span>
        </div>
      </div>
      <div className="flex items-center gap-space-md">
        <button data-bell style={{position:"relative"}} className="flex items-center justify-center w-8 h-8 rounded border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors" type="button" title="Alarms">
          <span className="material-symbols-outlined text-[18px]">notifications</span>
        </button>
        <button className="flex items-center justify-center w-8 h-8 rounded border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors" type="button">
          <span className="material-symbols-outlined text-[18px]">settings</span>
        </button>
        <div className="h-5 w-[1px] bg-border"></div>
        <div className="flex items-center gap-space-sm">
          <div className="text-right hidden sm:flex flex-col">
            <span className="font-label-md text-label-md text-secondary leading-none">Julian Vance</span>
            <span className="font-tabular-counter text-tabular-counter text-foreground-muted">Scholar — Tier I</span>
          </div>
          <img alt="Profile" className="w-8 h-8 rounded-full object-cover ring-1 ring-border" src="https://lh3.googleusercontent.com/aida-public/AB6AXuADbwBXMhg7arMFogT8oEP_XSrjB_zPYesFtw69BUwielkRPFtcILlVGCTkmI0mRr9TqtNITBfx3KqnS8Q_pRQBeW6kK1wv__YPtZEx2D-N34jPhfTBAuFGBCjy8b1xrTV670ooOo0Bp83z5kakAgprY92aOjflO2cUx3Etgb2gnWmCthx0OTKrHUu3JTlMrycfWTr3oiEGBA0K1MTFVuO-rlLoD5RdAwlAV1wbmMZkqiLPLZiaakYc" />
        </div>
      </div>
    </header>
  );
}