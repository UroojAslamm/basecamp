import { Sidebar } from "@/components/basecamp/Sidebar";
import { Header } from "@/components/basecamp/Header";

const studyInnerHtml = `<div class="flex flex-col w-full">
<div class="grid grid-cols-10 gap-0 -mx-gutter -my-space-xl min-h-[calc(100vh-4rem)]">
<!-- Left Panel: Course File-Tree (30% -> col-span-3) -->
<aside class="col-span-3 bg-surface-container-high/60 border-r border-border p-5 flex flex-col justify-between">
<div class="flex flex-col gap-6">
<!-- Panel Header -->
<div class="flex items-center justify-between gap-2 pb-4 border-b border-border/70">
<div class="flex items-center gap-2">
<span class="material-symbols-outlined text-primary text-[22px]">auto_stories</span>
<h2 class="font-headline-sm text-headline-sm text-secondary tracking-tight">My Courses</h2>
</div>
<button class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-outline hover:bg-surface-variant/50 transition-all font-label-md text-label-md shadow-sm" type="button">
<span class="material-symbols-outlined text-[15px]">add</span>
<span>Add Course</span>
</button>
</div>
<!-- Academic Metadata & Filter Bar -->
<div class="flex items-center justify-between text-foreground-muted font-tabular-counter text-tabular-counter px-1">
<span class="uppercase tracking-widest font-label-kicker text-label-kicker text-foreground-muted">Autumn Term • 2024</span>
<span class="bg-surface-variant/80 text-secondary px-2 py-0.5 rounded font-tabular-counter text-[11px]">3 Active</span>
</div>
<!-- Tree Navigation Structure -->
<div class="flex flex-col gap-3 font-body-sm text-body-sm select-none">
<!-- COURSE 1: CS 301 (Expanded) -->
<div class="flex flex-col rounded-lg bg-surface-container-lowest/70 border border-border/70 overflow-hidden shadow-sm">
<button class="w-full flex items-center justify-between px-3 py-2.5 text-left bg-surface-variant/50 text-secondary hover:text-primary transition-colors" type="button">
<div class="flex items-center gap-2 min-w-0">
<span class="material-symbols-outlined text-[16px] text-primary transition-transform rotate-90">expand_more</span>
<span class="font-label-lg text-label-lg font-semibold truncate text-secondary">CS 301: Distributed Systems</span>
</div>
<span class="font-tabular-counter text-[11px] text-foreground-muted">4/6</span>
</button>
<!-- Nested Week Level -->
<div class="flex flex-col pl-4 pr-2.5 py-2 space-y-2 border-t border-border/50 bg-surface-container-lowest">
<div class="flex items-center gap-2 text-secondary font-medium pt-1">
<span class="material-symbols-outlined text-[14px] text-foreground-muted">folder_open</span>
<span class="font-label-md text-label-md">Week 04: Consensus Protocols</span>
</div>
<!-- Nested Chapter Level -->
<div class="pl-3.5 ml-2 border-l border-border/80 flex flex-col space-y-1.5 pt-1 pb-1">
<div class="flex items-center gap-2 text-foreground-muted">
<span class="material-symbols-outlined text-[14px]">subdirectory_arrow_right</span>
<span class="font-label-kicker text-label-kicker uppercase tracking-wider text-secondary/80">Chapter 2: Raft Algorithm</span>
</div>
<!-- Lecture Rows with Distinct States -->
<div class="flex flex-col space-y-1 pl-1 pt-1">
<!-- Lecture 1: Complete -->
<a class="group flex items-center justify-between p-2 rounded-lg hover:bg-surface-variant/60 transition-colors" href="#">
<div class="flex items-center gap-2.5 min-w-0">
<span class="w-2.5 h-2.5 rounded-full bg-primary flex-shrink-0" title="Complete"></span>
<span class="truncate text-secondary group-hover:text-primary font-body-sm text-body-sm">Leader Election</span>
</div>
<span class="material-symbols-outlined text-[15px] text-foreground-muted group-hover:text-primary">check_circle</span>
</a>
<!-- Lecture 2: Processing (Active selection) -->
<div class="flex items-center justify-between p-2 rounded-lg bg-surface-container text-primary font-medium border-l-2 border-primary">
<div class="flex items-center gap-2.5 min-w-0">
<span class="w-3 h-3 rounded-full border-2 border-t-primary border-r-transparent border-b-primary border-l-transparent animate-spin flex-shrink-0" title="Processing Lecture Audio"></span>
<span class="truncate text-on-surface font-body-sm text-body-sm font-semibold">Log Replication &amp; Safety</span>
</div>
<span class="font-tabular-counter text-[11px] text-primary/80 uppercase font-bold tracking-tight">Active</span>
</div>
<!-- Lecture 3: Not Recorded -->
<a class="group flex items-center justify-between p-2 rounded-lg hover:bg-surface-variant/40 transition-colors opacity-75 hover:opacity-100" href="#">
<div class="flex items-center gap-2.5 min-w-0">
<span class="w-2.5 h-2.5 rounded-full border border-border flex-shrink-0" title="Not Recorded"></span>
<span class="truncate text-foreground-muted group-hover:text-secondary font-body-sm text-body-sm">Cluster Membership Changes</span>
</div>
<span class="material-symbols-outlined text-[15px] text-foreground-muted">radio_button_unchecked</span>
</a>
</div>
</div>
</div>
</div>
<!-- COURSE 2: ECON 210 (Collapsed) -->
<div class="flex flex-col rounded-lg bg-surface-container-lowest/50 border border-border/70 overflow-hidden">
<button class="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-surface-variant/40 transition-colors group" type="button">
<div class="flex items-center gap-2 min-w-0">
<span class="material-symbols-outlined text-[16px] text-foreground-muted group-hover:text-primary transition-transform">chevron_right</span>
<span class="font-label-lg text-label-lg truncate text-secondary group-hover:text-primary">ECON 210: Behavioral Macroeconomics</span>
</div>
<span class="font-tabular-counter text-[11px] text-foreground-muted">8 wks</span>
</button>
</div>
<!-- COURSE 3: PHIL 140 (Collapsed) -->
<div class="flex flex-col rounded-lg bg-surface-container-lowest/50 border border-border/70 overflow-hidden">
<button class="w-full flex items-center justify-between px-3 py-2.5 text-left hover:bg-surface-variant/40 transition-colors group" type="button">
<div class="flex items-center gap-2 min-w-0">
<span class="material-symbols-outlined text-[16px] text-foreground-muted group-hover:text-primary transition-transform">chevron_right</span>
<span class="font-label-lg text-label-lg truncate text-secondary group-hover:text-primary">PHIL 140: Epistemology &amp; Logic</span>
</div>
<span class="font-tabular-counter text-[11px] text-foreground-muted">12 wks</span>
</button>
</div>
</div>
</div>
<!-- Left Panel Bottom Quick Metric Card -->
<div class="mt-8 p-3.5 rounded-lg bg-surface-container-lowest border border-border flex items-center gap-3">
<div class="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container">
<span class="material-symbols-outlined text-[18px]">psychology</span>
</div>
<div class="flex flex-col min-w-0">
<span class="font-label-md text-label-md font-medium text-secondary truncate">Synthesis Retention</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">87.4% • Mastery Tier</span>
</div>
</div>
</aside>
<!-- Right Panel: Lecture Viewer & Study Workspace (70% -> col-span-7) -->
<section class="col-span-7 p-6 flex flex-col gap-6 bg-background">
<!-- Top Breadcrumb & Lecture Header -->
<div class="flex flex-col gap-2 border-b border-border pb-5">
<div class="flex items-center justify-between">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted tracking-widest">Distributed Ledger &amp; Fault Tolerance Series</span>
<div class="flex items-center gap-2">
<span class="w-2 h-2 rounded-full bg-tertiary animate-pulse"></span>
<span class="font-tabular-counter text-tabular-counter text-secondary font-medium">Synced with Audio Transcript #042</span>
</div>
</div>
<div class="flex items-center justify-between gap-4 pt-1">
<h1 class="font-headline-md text-headline-md text-secondary tracking-tight">
            CS 301 <span class="text-foreground-muted font-normal font-sans text-xl mx-1">//</span> Raft Consensus &amp; State Machine Safety
          </h1>
<button class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface-container-lowest text-secondary hover:text-primary text-body-sm transition-colors shadow-sm" type="button">
<span class="material-symbols-outlined text-[16px]">bookmark_border</span>
<span>Pin Note</span>
</button>
</div>
<!-- Tab Row -->
<div class="flex items-center gap-3 pt-3">
<button class="px-3.5 py-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-variant/40 font-label-lg text-label-lg transition-colors flex items-center gap-1.5" type="button">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">subtitles</span>
<span>Transcript</span>
</button>
<button class="px-3.5 py-1.5 rounded-lg text-secondary hover:text-primary hover:bg-surface-variant/40 font-label-lg text-label-lg transition-colors flex items-center gap-1.5" type="button">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">edit_note</span>
<span>Notes</span>
<span class="text-[10px] font-tabular-counter bg-surface-variant px-1.5 py-0.2 rounded text-secondary">14</span>
</button>
<button class="px-3.5 py-1.5 rounded-lg bg-primary-container text-surface-container-high font-label-lg text-label-lg font-medium shadow-sm flex items-center gap-1.5" type="button">
<span class="material-symbols-outlined text-[16px]">quiz</span>
<span>Practice Questions</span>
<span class="bg-surface-container-high/20 px-1.5 py-0.5 rounded text-[11px] font-tabular-counter">2 / 5</span>
</button>
</div>
</div>
<!-- Practice Questions Stack View -->
<div class="flex flex-col gap-6 max-w-4xl">
<!-- CARD 1 -->
<article class="bg-surface-container-lowest border border-border rounded-lg p-5 shadow-sm flex flex-col gap-5 hover:border-outline transition-colors">
<!-- Card Header & Badge -->
<div class="flex items-start justify-between gap-4">
<div class="flex items-center gap-2">
<span class="font-tabular-counter text-tabular-counter font-semibold text-primary bg-primary-fixed px-2 py-0.5 rounded">Question 01</span>
<span class="font-label-kicker text-label-kicker text-foreground-muted uppercase">Topic: Commit Constraints</span>
</div>
<span class="px-2.5 py-0.5 rounded-full border border-tertiary/30 bg-tertiary-fixed text-on-tertiary-fixed font-label-md text-label-md font-semibold tracking-wide uppercase text-[11px]">
              Advanced
            </span>
</div>
<!-- Question Body -->
<div class="text-on-surface font-headline-sm text-[18px] leading-relaxed">
            Under Raft, what condition must be satisfied before a leader can safely commit a log entry originating from its current term?
          </div>
<!-- Multiple Choice Options -->
<form class="flex flex-col gap-2.5 pt-1" onsubmit="event.preventDefault();">
<label class="group flex items-start gap-3 p-3 rounded-lg border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
<input class="mt-1 accent-primary h-4 w-4 text-primary focus:ring-primary-container" name="q1" type="radio" value="A"/>
<div class="flex gap-2 text-secondary group-hover:text-on-surface">
<span class="font-tabular-counter font-semibold text-primary">A.</span>
<span class="font-body-md text-body-md">The entry must be copied to at least one backup replica node and acknowledged via heartbeat ping.</span>
</div>
</label>
<label class="group flex items-start gap-3 p-3 rounded-lg border border-primary bg-surface-container-low/70 cursor-pointer transition-all">
<input checked="" class="mt-1 accent-primary h-4 w-4 text-primary focus:ring-primary-container" name="q1" type="radio" value="B"/>
<div class="flex gap-2 text-on-surface">
<span class="font-tabular-counter font-semibold text-primary">B.</span>
<span class="font-body-md text-body-md">The entry must be replicated on a majority of the servers by the leader of the current term.</span>
</div>
</label>
<label class="group flex items-start gap-3 p-3 rounded-lg border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
<input class="mt-1 accent-primary h-4 w-4 text-primary focus:ring-primary-container" name="q1" type="radio" value="C"/>
<div class="flex gap-2 text-secondary group-hover:text-on-surface">
<span class="font-tabular-counter font-semibold text-primary">C.</span>
<span class="font-body-md text-body-md">All followers must respond with an explicit AppendEntries authorization reply before client acknowledgement.</span>
</div>
</label>
<label class="group flex items-start gap-3 p-3 rounded-lg border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
<input class="mt-1 accent-primary h-4 w-4 text-primary focus:ring-primary-container" name="q1" type="radio" value="D"/>
<div class="flex gap-2 text-secondary group-hover:text-on-surface">
<span class="font-tabular-counter font-semibold text-primary">D.</span>
<span class="font-body-md text-body-md">The entry must first be verified by the candidate with the highest log index across previous terms.</span>
</div>
</label>
</form>
<!-- Action Footer -->
<div class="flex items-center justify-between pt-2 border-t border-border/60">
<div class="flex items-center gap-1.5 text-foreground-muted font-tabular-counter text-tabular-counter">
<span class="material-symbols-outlined text-[16px]">info</span>
<span>Ref: Ongaro &amp; Ousterhout §5.4.2</span>
</div>
<button class="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-primary hover:bg-surface-container transition-all font-label-md text-label-md font-medium shadow-sm" type="button">
<span class="material-symbols-outlined text-[16px] text-primary">verified</span>
<span>Check Answer</span>
</button>
</div>
</article>
<!-- CARD 2 -->
<article class="bg-surface-container-lowest border border-border rounded-lg p-5 shadow-sm flex flex-col gap-5 hover:border-outline transition-colors">
<!-- Card Header & Badge -->
<div class="flex items-start justify-between gap-4">
<div class="flex items-center gap-2">
<span class="font-tabular-counter text-tabular-counter font-semibold text-primary bg-primary-fixed px-2 py-0.5 rounded">Question 02</span>
<span class="font-label-kicker text-label-kicker text-foreground-muted uppercase">Topic: Election Mechanics</span>
</div>
<span class="px-2.5 py-0.5 rounded-full border border-secondary-fixed-dim bg-secondary-fixed text-on-secondary-fixed font-label-md text-label-md font-semibold tracking-wide uppercase text-[11px]">
              Medium
            </span>
</div>
<!-- Question Body -->
<div class="text-on-surface font-headline-sm text-[18px] leading-relaxed">
            How does Raft resolve split votes when two candidate nodes simultaneously broadcast election requests and split the cluster evenly?
          </div>
<!-- Multiple Choice Options -->
<form class="flex flex-col gap-2.5 pt-1" onsubmit="event.preventDefault();">
<label class="group flex items-start gap-3 p-3 rounded-lg border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
<input class="mt-1 accent-primary h-4 w-4 text-primary focus:ring-primary-container" name="q2" type="radio" value="A"/>
<div class="flex gap-2 text-secondary group-hover:text-on-surface">
<span class="font-tabular-counter font-semibold text-primary">A.</span>
<span class="font-body-md text-body-md">The cluster falls back to Paxos consensus to elect an authoritative coordinator node.</span>
</div>
</label>
<label class="group flex items-start gap-3 p-3 rounded-lg border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
<input class="mt-1 accent-primary h-4 w-4 text-primary focus:ring-primary-container" name="q2" type="radio" value="B"/>
<div class="flex gap-2 text-secondary group-hover:text-on-surface">
<span class="font-tabular-counter font-semibold text-primary">B.</span>
<span class="font-body-md text-body-md">By using randomized election timeouts chosen uniformly from a fixed duration range (e.g., 150-300ms).</span>
</div>
</label>
<label class="group flex items-start gap-3 p-3 rounded-lg border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
<input class="mt-1 accent-primary h-4 w-4 text-primary focus:ring-primary-container" name="q2" type="radio" value="C"/>
<div class="flex gap-2 text-secondary group-hover:text-on-surface">
<span class="font-tabular-counter font-semibold text-primary">C.</span>
<span class="font-body-md text-body-md">The candidate with the lowest numerical IP address is deterministically awarded the leadership charter.</span>
</div>
</label>
<label class="group flex items-start gap-3 p-3 rounded-lg border border-border/80 hover:border-primary hover:bg-surface-container-low/50 cursor-pointer transition-all">
<input class="mt-1 accent-primary h-4 w-4 text-primary focus:ring-primary-container" name="q2" type="radio" value="D"/>
<div class="flex gap-2 text-secondary group-hover:text-on-surface">
<span class="font-tabular-counter font-semibold text-primary">D.</span>
<span class="font-body-md text-body-md">The term resets to zero and followers force all existing uncommitted entries to be purged from memory.</span>
</div>
</label>
</form>
<!-- Action Footer -->
<div class="flex items-center justify-between pt-2 border-t border-border/60">
<div class="flex items-center gap-1.5 text-foreground-muted font-tabular-counter text-tabular-counter">
<span class="material-symbols-outlined text-[16px]">info</span>
<span>Ref: Raft Summary Table 2</span>
</div>
<button class="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-surface-container-lowest text-secondary hover:text-primary hover:border-primary hover:bg-surface-container transition-all font-label-md text-label-md font-medium shadow-sm" type="button">
<span class="material-symbols-outlined text-[16px] text-primary">verified</span>
<span>Check Answer</span>
</button>
</div>
</article>
<!-- Generate More Section -->
<div class="pt-2 pb-6 flex flex-col items-center justify-center">
<button class="w-full py-3.5 px-6 rounded-lg bg-surface-container-lowest border border-dashed border-border hover:border-primary hover:bg-surface-container-low text-secondary hover:text-primary flex items-center justify-center gap-2.5 transition-all shadow-sm group" type="button">
<span class="material-symbols-outlined text-[20px] text-primary group-hover:rotate-12 transition-transform">auto_awesome</span>
<span class="font-label-lg text-label-lg font-semibold tracking-wide">Generate More Practice Questions</span>
<span class="text-foreground-muted font-tabular-counter text-[12px] bg-surface-variant px-2 py-0.5 rounded">Neural Engine v3.2</span>
</button>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted pt-2 text-center">
            Questions synthesized directly from lecture audio timestamps 18:24 – 34:10
          </span>
</div>
</div>
</section>
</div>
</div>`;

export default function StudyPage(){return (<>
  <Sidebar active="study" />
  <div className="pl-[220px] flex flex-col min-h-screen">
    <Header />
    <main className="flex-1 w-full bg-background min-h-0 px-gutter py-space-xl">
      <div className="flex flex-col w-full" dangerouslySetInnerHTML={{__html: studyInnerHtml}} />
    </main>
  </div>
</>);}
