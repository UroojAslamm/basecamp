import { Sidebar } from "@/components/basecamp/Sidebar";
import { Header } from "@/components/basecamp/Header";

const innerHtml = `<div class="flex flex-col w-full">
<!-- Dynamic Sub-Navigation Bar & Agent Dispatch Header -->
<div class="flex items-center justify-between pb-space-lg mb-space-md">
<div class="flex items-center gap-space-md">
<div class="flex items-center gap-space-xs">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted">Workspace</span>
<span class="text-foreground-muted font-body-sm">/</span>
<span class="font-headline-sm text-headline-sm text-secondary">Autonomous Agent</span>
</div>
<span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-surface-container text-primary font-tabular-counter text-tabular-counter shadow-sm">
<span class="w-1.5 h-1.5 rounded-full bg-primary animate-ping"></span>
        Active Dispatch
      </span>
</div>
<div class="flex items-center gap-space-sm">
<div class="flex items-center bg-surface-container px-3 py-1 rounded shadow-sm">
<span class="material-symbols-outlined text-[16px] text-secondary mr-2">memory</span>
<span class="font-label-md text-label-md text-secondary">Claude 3.5 Sonnet • High Precision</span>
</div>
<button class="p-2 rounded bg-surface-container-low text-secondary hover:text-primary transition-colors shadow-sm" title="Session Context Audit" type="button">
<span class="material-symbols-outlined text-[18px]">history_edu</span>
</button>
<button class="p-2 rounded bg-surface-container-low text-secondary hover:text-primary transition-colors shadow-sm" title="Agent Settings" type="button">
<span class="material-symbols-outlined text-[18px]">tune</span>
</button>
</div>
</div>
<!-- Main Workstation Layout: 2-Column Split (Chat Sidebar Index + Active Session Stage) -->
<div class="grid grid-cols-12 gap-gutter items-start">
<!-- Left Column: Session Drawer & Topic Ledger (3 cols) -->
<div class="col-span-12 lg:col-span-3 flex flex-col gap-space-md">
<!-- New Chat Action -->
<button class="w-full flex items-center justify-center gap-space-sm bg-primary-container text-surface-container-high py-2.5 px-space-md rounded shadow-sm hover:brightness-105 active:scale-[0.99] transition-all" type="button">
<span class="material-symbols-outlined text-[18px]">add</span>
<span class="font-label-lg text-label-lg tracking-tight">New Inquiry</span>
</button>
<!-- Topic Registry Card -->
<div class="bg-surface-container-lowest rounded-lg p-space-md shadow-sm flex flex-col gap-space-sm">
<div class="flex items-center justify-between pb-space-xs">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted">Recent Dialogues</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">3 active</span>
</div>
<div class="flex flex-col gap-1.5">
<!-- Item 1: Active -->
<div class="p-2.5 rounded bg-surface-container-low text-on-surface shadow-xs cursor-pointer">
<div class="flex items-start justify-between gap-1">
<span class="font-label-md text-label-md text-primary truncate font-medium">Quarterly Tax Projections</span>
<span class="w-2 h-2 rounded-full bg-primary mt-1 shrink-0"></span>
</div>
<div class="flex items-center justify-between mt-1">
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">2h ago</span>
<span class="font-tabular-counter text-[11px] text-foreground-muted font-medium bg-surface-container px-1.5 py-0.2 rounded">Finance</span>
</div>
</div>
<!-- Item 2 -->
<div class="p-2.5 rounded hover:bg-surface-container-low/60 text-secondary transition-colors cursor-pointer group">
<div class="flex items-start justify-between gap-1">
<span class="font-label-md text-label-md text-secondary group-hover:text-primary transition-colors truncate">Macroeconomics Quiz Review</span>
</div>
<div class="flex items-center justify-between mt-1">
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Yesterday</span>
<span class="font-tabular-counter text-[11px] text-foreground-muted group-hover:text-secondary bg-surface-container-high/40 px-1.5 py-0.2 rounded">Study</span>
</div>
</div>
<!-- Item 3 -->
<div class="p-2.5 rounded hover:bg-surface-container-low/60 text-secondary transition-colors cursor-pointer group">
<div class="flex items-start justify-between gap-1">
<span class="font-label-md text-label-md text-secondary group-hover:text-primary transition-colors truncate">Investment Thesis Draft</span>
</div>
<div class="flex items-center justify-between mt-1">
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">3d ago</span>
<span class="font-tabular-counter text-[11px] text-foreground-muted group-hover:text-secondary bg-surface-container-high/40 px-1.5 py-0.2 rounded">Finance</span>
</div>
</div>
<!-- Item 4 -->
<div class="p-2.5 rounded hover:bg-surface-container-low/60 text-secondary transition-colors cursor-pointer group">
<div class="flex items-start justify-between gap-1">
<span class="font-label-md text-label-md text-secondary group-hover:text-primary transition-colors truncate">Syllabus Synchronization</span>
</div>
<div class="flex items-center justify-between mt-1">
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">5d ago</span>
<span class="font-tabular-counter text-[11px] text-foreground-muted group-hover:text-secondary bg-surface-container-high/40 px-1.5 py-0.2 rounded">Calendar</span>
</div>
</div>
</div>
<!-- System Diagnostic Cardlet -->
<div class="mt-space-md p-space-sm rounded bg-surface-container flex flex-col gap-2">
<div class="flex items-center justify-between">
<span class="font-label-kicker text-[9px] uppercase tracking-widest text-foreground-muted">Ledger Sync</span>
<span class="font-tabular-counter text-[11px] text-secondary font-medium">99.4% Accurate</span>
</div>
<div class="w-full bg-surface-dim h-1.5 rounded-full overflow-hidden">
<div class="bg-primary h-full rounded-full" style="width: 78%;"></div>
</div>
<span class="font-tabular-counter text-[10px] text-foreground-muted">14 receipts, 2 transcripts processed</span>
</div>
</div>
<!-- Quick Document Anchor Attachment -->
<div class="bg-surface-container-lowest rounded-lg p-space-md shadow-sm">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-2">Grounding Sources</span>
<div class="flex flex-col gap-2">
<div class="flex items-center gap-2 p-1.5 rounded bg-surface-container-low text-secondary text-body-sm">
<span class="material-symbols-outlined text-[16px] text-primary">description</span>
<span class="truncate font-tabular-counter text-[12px]">Form_1040_ES_2024.pdf</span>
</div>
<div class="flex items-center gap-2 p-1.5 rounded bg-surface-container-low text-secondary text-body-sm">
<span class="material-symbols-outlined text-[16px] text-primary">account_balance_wallet</span>
<span class="truncate font-tabular-counter text-[12px]">Ledger_Q3_Synthesized.csv</span>
</div>
</div>
</div>
</div>
<!-- Right Column: Conversational Thread & Command Composer (9 cols) -->
<div class="col-span-12 lg:col-span-9 flex flex-col bg-surface-container-lowest rounded-xl shadow-md overflow-hidden">
<!-- Thread Top Bar -->
<div class="px-space-lg py-space-md bg-surface-container-low flex items-center justify-between shadow-xs">
<div class="flex items-center gap-space-sm">
<span class="w-2.5 h-2.5 rounded-full bg-secondary-container flex items-center justify-center">
<span class="w-1.5 h-1.5 rounded-full bg-secondary"></span>
</span>
<div>
<h2 class="font-headline-sm text-headline-sm text-secondary leading-tight">Q3 Surplus &amp; Tax Liabilities</h2>
<p class="font-body-sm text-body-sm text-foreground-muted">Active Session #BC-8921 • Autonomous Bookkeeping &amp; Portfolio Allocation</p>
</div>
</div>
<div class="flex items-center gap-2">
<button class="px-3 py-1 rounded bg-surface-container text-secondary text-label-md hover:bg-surface-variant transition-colors flex items-center gap-1">
<span class="material-symbols-outlined text-[15px]">download</span>
<span>Export Log</span>
</button>
</div>
</div>
<!-- Scrollable Message Canvas -->
<div class="p-space-lg flex flex-col gap-space-lg overflow-y-auto max-h-[640px]">
<!-- 1. User Message: Right-Aligned -->
<div class="flex flex-col items-end gap-1.5 ml-12">
<div class="flex items-center gap-2 mb-0.5">
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Julian Vance • 10:14 AM</span>
</div>
<div class="bg-primary-container text-surface-container-high px-space-lg py-space-md rounded-2xl rounded-tr-xs shadow-sm max-w-2xl">
<p class="font-body-md text-body-md leading-relaxed">
              I just wrapped up reconciling our consulting retainers for September. We have an unexpected surplus of roughly $4,250 after setting aside business operational costs. Can you cross-reference this against our estimated quarterly state and federal obligations?
            </p>
</div>
<span class="font-tabular-counter text-[11px] text-foreground-muted flex items-center gap-1">
<span class="material-symbols-outlined text-[13px] text-primary">done_all</span> Delivered &amp; Indexed
          </span>
</div>
<!-- 2. Centered Gray System Note Pill -->
<div class="flex items-center justify-center my-space-xs">
<div class="flex items-center gap-3 w-full max-w-lg">
<div class="h-[1px] bg-surface-container flex-1"></div>
<div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-container text-foreground-muted italic font-body-sm text-[12px] shadow-xs">
<span class="material-symbols-outlined text-[14px] text-primary">alt_route</span>
<span>Routed query to specialized BaseCamp Finance Neural Engine</span>
</div>
<div class="h-[1px] bg-surface-container flex-1"></div>
</div>
</div>
<!-- 3. Assistant Message: Left-Aligned with Avatar -->
<div class="flex items-start gap-space-md max-w-3xl mr-12">
<div class="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 shadow-sm mt-1">
<span class="material-symbols-outlined text-[20px]">smart_toy</span>
</div>
<div class="flex flex-col gap-1.5 flex-1">
<div class="flex items-center gap-2 mb-0.5">
<span class="font-label-md text-label-md text-secondary font-semibold">BaseCamp Intelligence</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">• 10:15 AM</span>
<span class="px-2 py-0.2 rounded-full bg-surface-container text-[10px] font-tabular-counter text-secondary font-medium">Confidence 98.2%</span>
</div>
<div class="bg-surface-container-lowest rounded-2xl rounded-tl-xs p-space-lg shadow-sm flex flex-col gap-space-md">
<p class="font-body-md text-body-md text-on-surface leading-relaxed">
                I have reviewed your September invoice reconciliations and cross-referenced your YTD gross revenue against IRS Schedule C projections.
              </p>
<!-- In-line Data Synthesis Chartlet -->
<div class="bg-surface-container-low p-space-md rounded-lg flex flex-col gap-space-sm shadow-xs">
<div class="flex items-center justify-between">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted">Calculated Tax Position</span>
<span class="font-tabular-counter text-tabular-counter text-primary font-medium">Q3 Final Settlement</span>
</div>
<div class="grid grid-cols-3 gap-space-md pt-1">
<div class="flex flex-col">
<span class="font-tabular-counter text-[11px] text-foreground-muted">Net Surplus</span>
<span class="font-headline-sm text-[20px] text-secondary font-semibold">+$4,250.00</span>
</div>
<div class="flex flex-col">
<span class="font-tabular-counter text-[11px] text-foreground-muted">Est. Fed Liability</span>
<span class="font-headline-sm text-[20px] text-tertiary font-semibold">$1,840.00</span>
</div>
<div class="flex flex-col">
<span class="font-tabular-counter text-[11px] text-foreground-muted">Discretionary Net</span>
<span class="font-headline-sm text-[20px] text-primary font-semibold">$2,410.00</span>
</div>
</div>
<!-- Subtle Data Visualization Bar -->
<div class="w-full bg-surface-container h-2 rounded-full overflow-hidden flex mt-1">
<div class="bg-tertiary h-full" style="width: 43%;" title="Mandatory Tax Reserve"></div>
<div class="bg-primary h-full" style="width: 57%;" title="Available Discretionary"></div>
</div>
<div class="flex justify-between items-center text-[11px] font-tabular-counter text-foreground-muted">
<span>43% Mandatory Tax Reserve ($1,840)</span>
<span>57% Liquid Free Surplus ($2,410)</span>
</div>
</div>
<p class="font-body-md text-body-md text-on-surface leading-relaxed">
                Your mandatory quarterly payment deadline is October 15. The remaining <strong class="text-secondary font-semibold">$2,410</strong> is completely unencumbered capital.
              </p>
</div>
</div>
</div>
<!-- 4. Clarifying Question Callout Banner from Assistant -->
<div class="flex items-start gap-space-md max-w-3xl mr-12 -mt-2">
<div class="w-9 h-9 shrink-0"></div> <!-- Alignment spacer matching avatar -->
<div class="flex-1 bg-surface-container-low rounded-xl p-space-md shadow-xs relative overflow-hidden">
<!-- Left accent stripe bar -->
<div class="absolute left-0 top-0 bottom-0 w-1.5 bg-primary"></div>
<div class="flex items-start gap-3 pl-2">
<span class="material-symbols-outlined text-[20px] text-primary mt-0.5">help_outline</span>
<div class="flex flex-col gap-2">
<div class="flex items-center gap-2">
<span class="font-label-kicker text-label-kicker uppercase text-primary tracking-widest font-semibold">Action Required • Decision Protocol</span>
</div>
<p class="font-body-md text-body-md text-secondary font-medium leading-relaxed">
                  Would you like me to allocate this surplus to your high-yield savings goal or apply it to next month's estimated tax liability?
                </p>
<div class="flex flex-wrap gap-2 pt-1">
<button class="px-3 py-1.5 rounded bg-primary text-surface-container-high font-label-md text-label-md hover:brightness-110 active:scale-95 transition-all shadow-xs" type="button">
                    Deposit to High-Yield Savings
                  </button>
<button class="px-3 py-1.5 rounded bg-surface-container-lowest text-secondary font-label-md text-label-md hover:bg-surface-variant transition-all shadow-xs" type="button">
                    Offset Estimated Tax
                  </button>
<button class="px-3 py-1.5 rounded bg-surface-container-lowest text-foreground-muted font-label-md text-label-md hover:text-secondary transition-all" type="button">
                    Custom Split (50/50)
                  </button>
</div>
</div>
</div>
</div>
</div>
</div>
<!-- Thread Bottom Composer Stage -->
<div class="p-space-lg bg-surface-container-low/70 flex flex-col gap-space-sm">
<!-- Prompt Suggestions / Quick Chips -->
<div class="flex items-center gap-2 overflow-x-auto pb-1 text-nowrap">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted shrink-0">Suggestions:</span>
<button class="px-3 py-1 rounded-full bg-surface-container-lowest text-secondary hover:text-primary font-body-sm text-[12px] shadow-xs hover:shadow transition-all">
            “Simulate 4.85% APY yield on $2,410”
          </button>
<button class="px-3 py-1 rounded-full bg-surface-container-lowest text-secondary hover:text-primary font-body-sm text-[12px] shadow-xs hover:shadow transition-all">
            “Generate Form 1040-ES voucher payment link”
          </button>
<button class="px-3 py-1 rounded-full bg-surface-container-lowest text-secondary hover:text-primary font-body-sm text-[12px] shadow-xs hover:shadow transition-all">
            “Re-run projections with Roth IRA max-out”
          </button>
</div>
<!-- Composer Box Input Surface -->
<div class="relative bg-surface-container-lowest rounded-lg shadow-sm p-2 flex flex-col gap-2 focus-within:shadow-md transition-shadow">
<textarea class="w-full resize-none bg-transparent font-body-md text-body-md text-secondary placeholder:text-foreground-muted focus:outline-none px-space-sm pt- space-xs" placeholder="Ask BaseCamp or delegate a task..." rows="2"></textarea>
<div class="flex items-center justify-between px-space-sm pb-1">
<div class="flex items-center gap-1 text-foreground-muted">
<button class="p-1.5 rounded hover:bg-surface-container-low hover:text-secondary transition-colors" title="Attach Document" type="button">
<span class="material-symbols-outlined text-[18px]">attach_file</span>
</button>
<button class="p-1.5 rounded hover:bg-surface-container-low hover:text-secondary transition-colors" title="Select Grounding Database" type="button">
<span class="material-symbols-outlined text-[18px]">dataset</span>
</button>
<button class="p-1.5 rounded hover:bg-surface-container-low hover:text-secondary transition-colors" title="Deep Reasoning Mode" type="button">
<span class="material-symbols-outlined text-[18px]">psychology</span>
</button>
</div>
<div class="flex items-center gap-space-sm">
<!-- Circular Mic Hold Button -->
<button class="w-8 h-8 rounded-full bg-surface-container-low text-secondary flex items-center justify-center hover:bg-surface-container hover:text-primary active:scale-95 transition-all shadow-xs" title="Hold to Record Voice Prompt" type="button">
<span class="material-symbols-outlined text-[18px]">mic</span>
</button>
<!-- Solid Primary Send Button -->
<button class="flex items-center gap-1.5 bg-primary-container text-surface-container-high px-space-md py-1.5 rounded font-label-md text-label-md hover:brightness-105 active:scale-95 transition-all shadow-sm" type="button">
<span>Send</span>
<span class="material-symbols-outlined text-[16px]">arrow_upward</span>
</button>
</div>
</div>
</div>
<div class="flex items-center justify-between px-1">
<span class="font-tabular-counter text-[11px] text-foreground-muted">BaseCamp Agent can execute actions directly across calendar and tax ledgers.</span>
<span class="font-tabular-counter text-[11px] text-foreground-muted">Press ↵ to send, Shift+↵ for newline</span>
</div>
</div>
</div>
</div>
</div>`;

export default function Page(){return (<>
  <Sidebar active="agent" />
  <div className="pl-[220px] flex flex-col min-h-screen">
    <Header />
    <main className="flex-1 w-full bg-background min-h-0 px-gutter py-space-xl">
      <div className="flex flex-col w-full" dangerouslySetInnerHTML={{__html: innerHtml}} />
    </main>
  </div>
</>);}
