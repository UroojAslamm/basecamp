"use client";
import { useState, useEffect } from "react";
export function Header() {
  const [notifOpen, setNotifOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [alarms, setAlarms] = useState<any[]>([]);
  useEffect(()=>{
    const load=()=>{ try{ setAlarms(JSON.parse(localStorage.getItem("basecamp:alarms")||"[]")); }catch{} };
    load();
    window.addEventListener("basecamp:alarms-updated", load);
    window.addEventListener("storage", load);
    return ()=>{ window.removeEventListener("basecamp:alarms-updated", load); window.removeEventListener("storage", load); };
  },[]);
  return (
    <header className="sticky top-0 h-16 bg-surface/90 backdrop-blur-md border-b border-border z-40 flex items-center justify-between px-gutter shrink-0">
      <div className="flex items-center gap-space-md">
        <div className="flex items-center gap-space-xs bg-surface-container-lowest border border-border px-space-sm py-1.5 rounded">
          <span className="material-symbols-outlined text-[16px] text-foreground-muted">terminal</span>
          <span className="font-tabular-counter text-tabular-counter text-secondary font-medium">Agent Session Active</span>
        </div>
      </div>
      <div className="flex items-center gap-space-md">
        <div className="relative">
        <button data-bell onClick={()=>{ setNotifOpen(o=>!o); setSettingsOpen(false); setProfileOpen(false); }} style={{position:"relative"}} className="flex items-center justify-center w-8 h-8 rounded border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors" type="button" title="Notifications">
          <span className="material-symbols-outlined text-[18px]">notifications</span>
          {alarms.filter(a=>a.active).length>0 && <span className="absolute -top-1 -right-1 bg-[#E8846F] text-white text-[10px] min-w-[16px] h-4 rounded-full flex items-center justify-center px-1">{alarms.filter(a=>a.active).length}</span>}
        </button>
        {notifOpen && (
          <div className="absolute right-0 top-10 w-72 bg-white border border-border rounded-lg shadow-lg z-30 overflow-hidden">
            <div className="px-3 py-2 border-b border-border font-semibold text-sm text-secondary">Notifications</div>
            {alarms.length===0 ? <div className="p-4 text-sm text-foreground-muted text-center">No notifications</div> : (
              <div className="max-h-64 overflow-auto">
                {alarms.slice().reverse().map((a:any)=>(
                  <div key={a.id} className="px-3 py-2 border-b border-border/50 flex justify-between items-center gap-2">
                    <div><div className="text-sm text-secondary">{a.title}</div><div className="text-xs text-foreground-muted">{a.date} at {a.time}</div></div>
                    <button onClick={()=>{ const next=alarms.filter(x=>x.id!==a.id); localStorage.setItem("basecamp:alarms", JSON.stringify(next)); setAlarms(next); window.dispatchEvent(new CustomEvent("basecamp:alarms-updated")) }} className="text-xs text-red-500 hover:underline">Dismiss</button>
                  </div>
                ))}
              </div>
            )}
            <button onClick={()=>setNotifOpen(false)} className="w-full py-2 text-xs text-foreground-muted hover:bg-surface-variant">Close</button>
          </div>
        )}
        </div>
        <div className="relative">
        <button onClick={()=>{ setSettingsOpen(o=>!o); setNotifOpen(false); setProfileOpen(false); }} className="flex items-center justify-center w-8 h-8 rounded border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline transition-colors" type="button" title="Settings">
          <span className="material-symbols-outlined text-[18px]">settings</span>
        </button>
        {settingsOpen && (
          <div className="absolute right-0 top-10 w-48 bg-white border border-border rounded-lg shadow-lg z-30 py-1">
            <div className="px-3 py-1.5 text-xs font-semibold text-foreground-muted uppercase">Settings</div>
            <button onClick={()=>{setSettingsOpen(false); alert("About: BaseCamp v0.1 — Academic scheduler with AI alarms");}} className="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant">About</button>
            <button onClick={()=>{setSettingsOpen(false); localStorage.clear(); location.reload();}} className="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant">Reset data</button>
            <button onClick={()=>setSettingsOpen(false)} className="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant">Close</button>
          </div>
        )}
        </div>
        <div className="h-5 w-[1px] bg-border"></div>
        <div className="relative">
        <button onClick={()=>{ setProfileOpen(o=>!o); setNotifOpen(false); setSettingsOpen(false); }} className="flex items-center gap-space-sm hover:opacity-80">
          <div className="text-right hidden sm:flex flex-col">
            <span className="font-label-md text-label-md text-secondary leading-none">Julian Vance</span>
            <span className="font-tabular-counter text-tabular-counter text-foreground-muted">Scholar — Tier I</span>
          </div>
          <img alt="Profile" className="w-8 h-8 rounded-full object-cover ring-1 ring-border" src="https://lh3.googleusercontent.com/aida-public/AB6AXuADbwBXMhg7arMFogT8oEP_XSrjB_zPYesFtw69BUwielkRPFtcILlVGCTkmI0mRr9TqtNITBfx3KqnS8Q_pRQBeW6kK1wv__YPtZEx2D-N34jPhfTBAuFGBCjy8b1xrTV670ooOo0Bp83z5kakAgprY92aOjflO2cUx3Etgb2gnWmCthx0OTKrHUu3JTlMrycfWTr3oiEGBA0K1MTFVuO-rlLoD5RdAwlAV1wbmMZkqiLPLZiaakYc" />
        </button>
        {profileOpen && (
          <div className="absolute right-0 top-10 w-48 bg-white border border-border rounded-lg shadow-lg z-30 py-1">
            <div className="px-3 py-2 border-b border-border"><div className="text-sm font-medium text-secondary">Julian Vance</div><div className="text-xs text-foreground-muted">julian@basecamp.edu</div></div>
            <button onClick={()=>{ const n=prompt("Edit name:", "Julian Vance"); if(n) alert("Profile updated to "+n+" (demo)"); setProfileOpen(false); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant flex items-center gap-2"><span className="material-symbols-outlined text-[16px]">edit</span>Edit profile</button>
            <button onClick={()=>{ alert("Account: Tier I Scholar\nPlan: Free"); setProfileOpen(false); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant flex items-center gap-2"><span className="material-symbols-outlined text-[16px]">person</span>Your account</button>
            <button onClick={()=>{ alert("Logged out (demo)"); setProfileOpen(false); }} className="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant flex items-center gap-2"><span className="material-symbols-outlined text-[16px]">logout</span>Logout</button>
          </div>
        )}
        </div>
      </div>
    </header>
  );
}