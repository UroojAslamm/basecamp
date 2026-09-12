"use client";
import { useEffect } from "react";
import { Sidebar } from "@/components/basecamp/Sidebar";
import { Header } from "@/components/basecamp/Header";
const innerHtml = `<div class="flex flex-col w-full gap-space-lg">
<!-- Header Row -->
<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md pb-space-sm">
<div class="flex flex-col">
<div class="flex items-center gap-space-xs">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted">Academic Schedule</span>
<span class="w-1.5 h-1.5 rounded-full bg-primary/40"></span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Semester I • Wk 8</span>
</div>
<h1 class="font-headline-lg text-headline-lg text-secondary tracking-tight">Calendar</h1>
</div>
<div class="flex flex-wrap items-center gap-space-sm">
<!-- Proactive Suggestions Toggle -->
<div class="flex items-center gap-space-xs bg-surface-container-lowest px-space-sm py-1.5 rounded-md shadow-sm">
<span class="material-symbols-outlined text-[18px] text-tertiary">auto_awesome</span>
<span class="font-label-md text-label-md text-secondary">Proactive Suggestions</span>
<button aria-pressed="true" class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full bg-primary transition-colors duration-200 ease-in-out focus:outline-none" id="toggle-proactive" type="button">
<span class="pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-surface-container-lowest shadow-sm ring-0 transition duration-200 ease-in-out translate-x-4.5 translate-y-[3px]" id="toggle-proactive-knob"></span>
</button>
</div>
<!-- Google Calendar Sync Button -->
<button id="btn-google-sync" class="flex items-center gap-space-xs px-space-sm py-2 rounded-md bg-surface-container-lowest hover:bg-surface-variant text-secondary font-label-lg text-label-lg transition-colors shadow-sm" type="button">
<span class="material-symbols-outlined text-[18px] text-foreground-muted">sync</span>
<span>Sync with Google Calendar</span>
</button>
<!-- Coming Soon Modal -->
<div id="google-sync-modal" class="fixed inset-0 bg-black/40 hidden items-center justify-center z-50">
<div class="bg-surface-container-lowest rounded-xl p-6 shadow-lg max-w-sm w-full mx-4 text-center flex flex-col gap-3">
<p class="font-headline-sm text-secondary">Feature coming soon :D</p>
<button id="google-sync-modal-close" class="px-4 py-2 rounded bg-primary-container text-white text-sm">Close</button>
</div>
</div>
<!-- Add Event Button -->
<button id="btn-add-event" class="flex items-center gap-space-xs px-space-md py-2 rounded-md bg-primary-container hover:bg-primary text-surface-container-high font-label-lg text-label-lg shadow-sm transition-all hover:shadow-md" type="button">
<span class="material-symbols-outlined text-[18px]">add</span>
<span>Add Event</span>
</button>
<!-- Add Event Modal -->
<div id="add-event-modal" class="fixed inset-0 bg-black/40 hidden items-center justify-center z-50">
<div class="bg-surface-container-lowest rounded-xl p-6 shadow-lg max-w-sm w-full mx-4 flex flex-col gap-4">
<p class="font-headline-sm text-secondary">Add Event</p>
<input id="add-event-title" placeholder="Event name" class="border border-border rounded px-3 py-2 text-sm w-full" />
<input id="add-event-date" type="date" class="border border-border rounded px-3 py-2 text-sm w-full" />
<p id="add-event-error" class="text-xs text-red-500 hidden"></p>
<div class="flex gap-2 justify-end">
<button id="add-event-cancel" class="px-4 py-2 rounded bg-surface-variant text-secondary text-sm">Cancel</button>
<button id="add-event-save" class="px-4 py-2 rounded bg-primary-container text-white text-sm">Save</button>
</div>
</div>
</div>
</div>
</div>
<!-- Proactive AI Notice Banner -->
<div class="relative overflow-hidden rounded-md bg-[#FDF5ED] shadow-sm transition-all duration-300" id="ai-notice-banner">
<div class="absolute left-0 top-0 bottom-0 w-1.5 bg-[#E8846F]"></div>
<div class="p-space-lg pl-space-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
<div class="flex items-start gap-space-md flex-1">
<div class="w-10 h-10 rounded-full bg-tertiary-fixed flex items-center justify-center shrink-0 mt-0.5 shadow-sm">
<span class="material-symbols-outlined text-[22px] text-tertiary" style="font-variation-settings: 'FILL' 1;">smart_toy</span>
</div>
<div class="flex flex-col gap-1 max-w-3xl">
<div class="flex items-center gap-space-xs">
<span class="font-label-kicker text-label-kicker uppercase text-tertiary font-semibold">Autonomous Synthesis</span>
<span class="text-foreground-muted text-tabular-counter">• Sleep telemetry synced</span>
</div>
<p class="font-body-md text-body-md text-on-surface leading-relaxed">
            You have an upcoming <strong class="font-semibold text-secondary">Econometrics Midterm Exam</strong> tomorrow at 09:00 AM. Based on your current sleep pattern, would you like me to set a wake-up alarm for 07:15 AM and block a 45-minute morning review session?
          </p>
</div>
</div>
<div class="flex items-center gap-space-sm shrink-0 self-end md:self-center pt-2 md:pt-0">
<button class="px-space-md py-2 rounded-md bg-primary-container hover:bg-primary text-surface-container-high font-label-lg text-label-lg shadow-sm transition-all flex items-center gap-1.5" id="banner-confirm-btn" type="button">
<span class="material-symbols-outlined text-[16px]">alarm</span>
<span>Yes, set alarm</span>
</button>
<button class="px-space-sm py-2 rounded-md bg-transparent hover:bg-surface-variant text-foreground-muted hover:text-secondary font-label-lg text-label-lg transition-colors" id="banner-dismiss-btn" type="button">
          Dismiss
        </button>
</div>
</div>
</div>
<!-- Weekly Range Strip & Overview -->
<div class="bg-surface-container-lowest rounded-md p-space-lg shadow-sm flex flex-col gap-space-md">
<!-- Range Selector Header -->
<div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-space-sm pb-space-sm">
<div class="flex items-center gap-space-sm">
<div class="flex items-center bg-surface-container-high rounded-md p-0.5">
<button class="w-7 h-7 flex items-center justify-center rounded text-secondary hover:text-primary hover:bg-surface-container-lowest transition-colors" title="Previous week" type="button">
<span class="material-symbols-outlined text-[18px]">chevron_left</span>
</button>
<button class="w-7 h-7 flex items-center justify-center rounded text-secondary hover:text-primary hover:bg-surface-container-lowest transition-colors" title="Next week" type="button">
<span class="material-symbols-outlined text-[18px]">chevron_right</span>
</button>
</div>
<h2 class="font-headline-sm text-headline-sm text-secondary">October 24 – October 30, 2025</h2>
</div>
<div class="flex items-center gap-space-xs text-foreground-muted font-label-md text-label-md">
<span class="w-2 h-2 rounded-full bg-tertiary"></span>
<span>4 Scheduled Events</span>
<span class="mx-1">•</span>
<span>7h Total Study Load</span>
</div>
</div>
<!-- 7-Day Matrix Strip -->
<div class="grid grid-cols-7 gap-space-xs text-center pt-space-xs">
<div class="p-space-xs rounded flex flex-col items-center gap-1 hover:bg-surface-variant/40 transition-colors">
<span class="font-label-kicker text-label-kicker text-foreground-muted uppercase">Fri</span>
<span class="font-tabular-counter text-tabular-counter font-semibold text-secondary">24</span>
<span class="w-1 h-1 rounded-full bg-transparent mt-1"></span>
</div>
<div class="p-space-xs rounded flex flex-col items-center gap-1 hover:bg-surface-variant/40 transition-colors">
<span class="font-label-kicker text-label-kicker text-foreground-muted uppercase">Sat</span>
<span class="font-tabular-counter text-tabular-counter font-semibold text-secondary">25</span>
<span class="w-1 h-1 rounded-full bg-transparent mt-1"></span>
</div>
<div class="p-space-xs rounded flex flex-col items-center gap-1 hover:bg-surface-variant/40 transition-colors">
<span class="font-label-kicker text-label-kicker text-foreground-muted uppercase">Sun</span>
<span class="font-tabular-counter text-tabular-counter font-semibold text-secondary">26</span>
<span class="w-1 h-1 rounded-full bg-transparent mt-1"></span>
</div>
<div class="p-space-xs rounded flex flex-col items-center gap-1 hover:bg-surface-variant/40 transition-colors">
<span class="font-label-kicker text-label-kicker text-foreground-muted uppercase">Mon</span>
<span class="font-tabular-counter text-tabular-counter font-semibold text-secondary">27</span>
<span class="w-1.5 h-1.5 rounded-full bg-tertiary mt-0.5"></span>
</div>
<div class="p-space-xs rounded bg-surface-container-high/80 flex flex-col items-center gap-1">
<span class="font-label-kicker text-label-kicker text-primary uppercase font-bold">Tue (Today)</span>
<span class="font-tabular-counter text-tabular-counter font-bold text-primary">28</span>
<span class="w-1.5 h-1.5 rounded-full bg-primary mt-0.5"></span>
</div>
<div class="p-space-xs rounded bg-tertiary-fixed/30 flex flex-col items-center gap-1">
<span class="font-label-kicker text-label-kicker text-tertiary uppercase font-bold">Wed</span>
<span class="font-tabular-counter text-tabular-counter font-bold text-tertiary">29</span>
<div class="flex gap-0.5 mt-0.5">
<span class="w-1 h-1 rounded-full bg-tertiary"></span>
<span class="w-1 h-1 rounded-full bg-secondary"></span>
</div>
</div>
<div class="p-space-xs rounded flex flex-col items-center gap-1 hover:bg-surface-variant/40 transition-colors">
<span class="font-label-kicker text-label-kicker text-foreground-muted uppercase">Thu</span>
<span class="font-tabular-counter text-tabular-counter font-semibold text-secondary">30</span>
<span class="w-1.5 h-1.5 rounded-full bg-secondary mt-0.5"></span>
</div>
</div>
</div>
<!-- Upcoming Schedule Stream -->
<div class="flex flex-col gap-space-md mt-space-xs">
<div class="flex items-center justify-between">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted tracking-[0.25em]">Upcoming Priority Agenda</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Synchronized 3m ago</span>
</div>
<!-- Event 1: Econometrics Midterm Examination -->
<div class="group relative bg-surface-container-lowest hover:bg-[#FFFDFC] rounded-md p-space-lg shadow-sm hover:shadow-md transition-all">
<div class="absolute left-0 top-0 bottom-0 w-1.5 bg-[#8B4513] rounded-l"></div>
<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md pl-space-xs">
<!-- Left Title & Meta -->
<div class="flex items-start gap-space-md flex-1">
<!-- Stylized Date Pill -->
<div class="flex flex-col items-center justify-center w-14 h-16 rounded-md bg-surface-container-high shrink-0 text-center">
<span class="font-label-kicker text-label-kicker uppercase text-tertiary font-bold">Wed</span>
<span class="font-headline-sm text-headline-sm text-secondary font-bold leading-none">29</span>
<span class="font-tabular-counter text-[10px] text-foreground-muted">Oct</span>
</div>
<div class="flex flex-col gap-1">
<div class="flex flex-wrap items-center gap-space-xs">
<!-- Type badge: Exam (bold terracotta/accent styling) -->
<span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase bg-[#E8846F]/20 text-[#72291A]">
                Exam
              </span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Course #EC-402</span>
<span class="w-1 h-1 rounded-full bg-border"></span>
<span class="font-tabular-counter text-tabular-counter text-primary font-medium">Worth 35% of Grade</span>
</div>
<h3 class="font-headline-md text-headline-md text-secondary group-hover:text-primary transition-colors">
              Econometrics Midterm Examination
            </h3>
<div class="flex flex-wrap items-center gap-space-md text-foreground-muted font-body-sm text-body-sm pt-1">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">schedule</span>
<span class="font-tabular-counter text-tabular-counter text-on-surface">Tomorrow, 09:00 AM – 11:30 AM</span>
</div>
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">timelapse</span>
<span class="font-tabular-counter text-tabular-counter">2h 30m</span>
</div>
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">location_on</span>
<span>Harkness Hall • Rm 204</span>
</div>
</div>
</div>
</div>
<!-- Right Side: Agent Indicator & Actions -->
<div class="flex items-center gap-space-md shrink-0 self-end lg:self-center">
<!-- Circular robot icon in corner indicating agent-scheduled -->
<div class="flex items-center gap-2 bg-surface-container-high px-space-sm py-1.5 rounded-full" title="Synthesized and scheduled via BaseCamp Neural">
<div class="w-5 h-5 rounded-full bg-primary text-surface-container-high flex items-center justify-center">
<span class="material-symbols-outlined text-[13px]">smart_toy</span>
</div>
<span class="font-tabular-counter text-[11px] text-secondary font-medium">Agent Scheduled</span>
</div>
<button class="w-8 h-8 rounded-md hover:bg-surface-variant flex items-center justify-center text-foreground-muted hover:text-secondary transition-colors" title="Event details" type="button">
<span class="material-symbols-outlined text-[18px]">more_vert</span>
</button>
</div>
</div>
</div>
<!-- Event 2: Distributed Systems Lecture: Raft -->
<div class="group relative bg-surface-container-lowest hover:bg-[#FFFDFC] rounded-md p-space-lg shadow-sm hover:shadow-md transition-all">
<div class="absolute left-0 top-0 bottom-0 w-1.5 bg-secondary rounded-l"></div>
<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md pl-space-xs">
<!-- Left Title & Meta -->
<div class="flex items-start gap-space-md flex-1">
<div class="flex flex-col items-center justify-center w-14 h-16 rounded-md bg-surface-container-high shrink-0 text-center">
<span class="font-label-kicker text-label-kicker uppercase text-secondary font-bold">Wed</span>
<span class="font-headline-sm text-headline-sm text-secondary font-bold leading-none">29</span>
<span class="font-tabular-counter text-[10px] text-foreground-muted">Oct</span>
</div>
<div class="flex flex-col gap-1">
<div class="flex flex-wrap items-center gap-space-xs">
<!-- Type badge: Class (neutral slate styling) -->
<span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase bg-secondary-container text-on-secondary-container">
                Class
              </span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Course #CS-651</span>
<span class="w-1 h-1 rounded-full bg-border"></span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Consensus Protocol Module</span>
</div>
<h3 class="font-headline-md text-headline-md text-secondary group-hover:text-primary transition-colors">
              Distributed Systems Lecture: Raft
            </h3>
<div class="flex flex-wrap items-center gap-space-md text-foreground-muted font-body-sm text-body-sm pt-1">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">schedule</span>
<span class="font-tabular-counter text-tabular-counter text-on-surface">Tomorrow, 01:00 PM – 02:30 PM</span>
</div>
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">timelapse</span>
<span class="font-tabular-counter text-tabular-counter">1h 30m</span>
</div>
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">location_on</span>
<span>Turing Auditorium • Tier 3</span>
</div>
</div>
</div>
</div>
<!-- Right Side: Standard Controls -->
<div class="flex items-center gap-space-md shrink-0 self-end lg:self-center">
<button class="w-8 h-8 rounded-md hover:bg-surface-variant flex items-center justify-center text-foreground-muted hover:text-secondary transition-colors" title="Event details" type="button">
<span class="material-symbols-outlined text-[18px]">more_vert</span>
</button>
</div>
</div>
</div>
<!-- Event 3: Office Hours with Prof. Hawthorne -->
<div class="group relative bg-surface-container-lowest hover:bg-[#FFFDFC] rounded-md p-space-lg shadow-sm hover:shadow-md transition-all">
<div class="absolute left-0 top-0 bottom-0 w-1.5 bg-[#8B4513] rounded-l"></div>
<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md pl-space-xs">
<!-- Left Title & Meta -->
<div class="flex items-start gap-space-md flex-1">
<div class="flex flex-col items-center justify-center w-14 h-16 rounded-md bg-surface-container-high shrink-0 text-center">
<span class="font-label-kicker text-label-kicker uppercase text-secondary font-bold">Thu</span>
<span class="font-headline-sm text-headline-sm text-secondary font-bold leading-none">30</span>
<span class="font-tabular-counter text-[10px] text-foreground-muted">Oct</span>
</div>
<div class="flex flex-col gap-1">
<div class="flex flex-wrap items-center gap-space-xs">
<!-- Type badge: Personal (neutral pill) -->
<span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase bg-surface-variant text-on-surface-variant">
                Personal
              </span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">One-on-One</span>
<span class="w-1 h-1 rounded-full bg-border"></span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Thesis Consultation</span>
</div>
<h3 class="font-headline-md text-headline-md text-secondary group-hover:text-primary transition-colors">
              Office Hours with Prof. Hawthorne
            </h3>
<div class="flex flex-wrap items-center gap-space-md text-foreground-muted font-body-sm text-body-sm pt-1">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">schedule</span>
<span class="font-tabular-counter text-tabular-counter text-on-surface">Thursday, 03:00 PM – 04:00 PM</span>
</div>
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">timelapse</span>
<span class="font-tabular-counter text-tabular-counter">1h 00m</span>
</div>
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">location_on</span>
<span>Althaus Library • Study Suite 4B</span>
</div>
</div>
</div>
</div>
<!-- Right Side: Circular agent icon indicating auto-booked -->
<div class="flex items-center gap-space-md shrink-0 self-end lg:self-center">
<div class="flex items-center gap-2 bg-surface-container-high px-space-sm py-1.5 rounded-full" title="Auto-booked based on calendar conflict detection">
<div class="w-5 h-5 rounded-full bg-primary text-surface-container-high flex items-center justify-center">
<span class="material-symbols-outlined text-[13px]">smart_toy</span>
</div>
<span class="font-tabular-counter text-[11px] text-secondary font-medium">Auto-Booked</span>
</div>
<button class="w-8 h-8 rounded-md hover:bg-surface-variant flex items-center justify-center text-foreground-muted hover:text-secondary transition-colors" title="Event details" type="button">
<span class="material-symbols-outlined text-[18px]">more_vert</span>
</button>
</div>
</div>
</div>
<!-- Event 4: Macroeconomics Study Group Review -->
<div class="group relative bg-surface-container-lowest hover:bg-[#FFFDFC] rounded-md p-space-lg shadow-sm hover:shadow-md transition-all">
<div class="absolute left-0 top-0 bottom-0 w-1.5 bg-secondary rounded-l"></div>
<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md pl-space-xs">
<!-- Left Title & Meta -->
<div class="flex items-start gap-space-md flex-1">
<div class="flex flex-col items-center justify-center w-14 h-16 rounded-md bg-surface-container-high shrink-0 text-center">
<span class="font-label-kicker text-label-kicker uppercase text-secondary font-bold">Fri</span>
<span class="font-headline-sm text-headline-sm text-secondary font-bold leading-none">31</span>
<span class="font-tabular-counter text-[10px] text-foreground-muted">Oct</span>
</div>
<div class="flex flex-col gap-1">
<div class="flex flex-wrap items-center gap-space-xs">
<!-- Type badge: Class -->
<span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold tracking-wide uppercase bg-secondary-container text-on-secondary-container">
                Class
              </span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Cohort Alpha</span>
<span class="w-1 h-1 rounded-full bg-border"></span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">5 Peers Attending</span>
</div>
<h3 class="font-headline-md text-headline-md text-secondary group-hover:text-primary transition-colors">
              Macroeconomics Study Group Review
            </h3>
<div class="flex flex-wrap items-center gap-space-md text-foreground-muted font-body-sm text-body-sm pt-1">
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">schedule</span>
<span class="font-tabular-counter text-tabular-counter text-on-surface">Friday, 10:00 AM – 12:00 PM</span>
</div>
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">timelapse</span>
<span class="font-tabular-counter text-tabular-counter">2h 00m</span>
</div>
<div class="flex items-center gap-1">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">groups</span>
<span>Common Room B • East Campus</span>
</div>
</div>
</div>
</div>
<!-- Right Side: Controls -->
<div class="flex items-center gap-space-md shrink-0 self-end lg:self-center">
<button class="w-8 h-8 rounded-md hover:bg-surface-variant flex items-center justify-center text-foreground-muted hover:text-secondary transition-colors" title="Event details" type="button">
<span class="material-symbols-outlined text-[18px]">more_vert</span>
</button>
</div>
</div>
</div>
</div>
</div>
<script>
  (function() {
    // Proactive switch toggle
    const toggleBtn = document.getElementById('toggle-proactive');
    const toggleKnob = document.getElementById('toggle-proactive-knob');
    let isActive = true;

    if (toggleBtn && toggleKnob) {
      toggleBtn.addEventListener('click', () => {
        isActive = !isActive;
        toggleBtn.setAttribute('aria-pressed', isActive);
        if (isActive) {
          toggleBtn.classList.remove('bg-surface-variant');
          toggleBtn.classList.add('bg-primary');
          toggleKnob.classList.remove('translate-x-0.5');
          toggleKnob.classList.add('translate-x-4.5');
        } else {
          toggleBtn.classList.remove('bg-primary');
          toggleBtn.classList.add('bg-surface-variant');
          toggleKnob.classList.remove('translate-x-4.5');
          toggleKnob.classList.add('translate-x-0.5');
        }
      });
    }

    // Dismiss notice banner
    const banner = document.getElementById('ai-notice-banner');
    const dismissBtn = document.getElementById('banner-dismiss-btn');
    const confirmBtn = document.getElementById('banner-confirm-btn');

    if (dismissBtn && banner) {
      dismissBtn.addEventListener('click', () => {
        banner.style.opacity = '0';
        banner.style.transform = 'translateY(-8px)';
        setTimeout(() => {
          banner.style.display = 'none';
        }, 300);
      });
    }

    if (confirmBtn && banner) {
      confirmBtn.addEventListener('click', () => {
        // --- in-app alarm feature ---
        const alarms = JSON.parse(localStorage.getItem('basecamp:alarms') || '[]');
        // default alarm from banner: tomorrow 07:15 AM
        const now = new Date();
        const alarmDate = new Date(now); alarmDate.setDate(now.getDate()+1); alarmDate.setHours(7,15,0,0);
        const alarm = { id:'alarm-'+Date.now(), title:'Wake-up: Econometrics Midterm Exam', time:'07:15 AM', date: alarmDate.toISOString().slice(0,10), active:true, createdAt: new Date().toISOString(), timestamp: alarmDate.getTime() };
        if(!alarms.find(a=>a.title===alarm.title && a.date===alarm.date)) { alarms.push(alarm); localStorage.setItem('basecamp:alarms', JSON.stringify(alarms)); window.dispatchEvent(new CustomEvent('basecamp:alarms-updated')); }
        if('Notification' in window && Notification.permission==='default') Notification.requestPermission();
        // play preview beep via Web Audio
        try { const ctx=new (window.AudioContext||window.webkitAudioContext)(); const o=ctx.createOscillator(); o.frequency.value=880; o.connect(ctx.destination); o.start(); setTimeout(()=>o.stop(),250); } catch{}
        confirmBtn.innerHTML = '<span class="material-symbols-outlined text-[16px]">check</span><span>Alarm Set for 07:15 AM</span>';
        confirmBtn.classList.remove('bg-primary-container', 'hover:bg-primary');
        confirmBtn.classList.add('bg-[#72291A]', 'text-surface-container-lowest');
        // show toast
        const toast=document.createElement('div'); toast.textContent='⏰ Alarm set for '+alarm.date+' at 07:15 AM — will ring in-app'; toast.style.cssText='position:fixed;bottom:20px;right:20px;background:#72291A;color:#fff;padding:12px 16px;border-radius:8px;z-index:9999;font-size:13px;box-shadow:0 4px 12px rgba(0,0,0,.2)'; document.body.appendChild(toast); setTimeout(()=>toast.remove(),4000);
        setTimeout(() => {
          banner.style.opacity = '0';
          banner.style.transform = 'translateY(-8px)';
          setTimeout(() => { banner.style.display = 'none'; }, 300);
        }, 1200);
      });
    }
    // --- alarm scheduler: check every 30s, ring when due ---
    function checkAlarms(){
      const alarms=JSON.parse(localStorage.getItem('basecamp:alarms')||'[]');
      const now=Date.now();
      alarms.forEach(a=>{
        if(!a.active || a._rung) return;
        if(now >= (a.timestamp || new Date(a.date+'T'+'07:15').getTime())){
          a._rung=true;
          localStorage.setItem('basecamp:alarms', JSON.stringify(alarms));
          if('Notification' in window && Notification.permission==='granted') new Notification('⏰ '+a.title, {body:'Alarm for '+a.time+' — review session starting!'});
          // modal
          const m=document.createElement('div'); m.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:10000';
          m.innerHTML='<div style="background:#fff;border-radius:16px;padding:24px;max-width:380px;width:90%;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.2)"><p style="font-size:32px">⏰</p><p style="font-weight:700;font-size:16px;margin:8px 0">'+a.title+'</p><p style="color:#666;font-size:13px">Scheduled for '+a.date+' at '+a.time+'</p><button id="alarm-dismiss" style="margin-top:16px;background:#72291A;color:#fff;padding:8px 20px;border-radius:8px;width:100%">Dismiss</button><button id="alarm-snooze" style="margin-top:8px;background:#eee;padding:8px 20px;border-radius:8px;width:100%">Snooze 5 min</button></div>';
          try{ const ctx=new (window.AudioContext||window.webkitAudioContext)(); const play=()=>{const o=ctx.createOscillator(); o.frequency.value=880; o.connect(ctx.destination); o.start(); setTimeout(()=>o.stop(),600);}; play(); const int=setInterval(play,1200); m.querySelector('#alarm-dismiss').addEventListener('click',()=>{clearInterval(int); m.remove();}); m.querySelector('#alarm-snooze').addEventListener('click',()=>{clearInterval(int); m.remove(); const snoozed={...a, id:'alarm-'+Date.now(), timestamp: Date.now()+5*60000, _rung:false}; const all=JSON.parse(localStorage.getItem('basecamp:alarms')||'[]'); all.push(snoozed); localStorage.setItem('basecamp:alarms', JSON.stringify(all));}); }catch{} document.body.appendChild(m);
        }
      });
    }
    setInterval(checkAlarms, 30000); checkAlarms();
    // badge on bell
    const bell=document.querySelector('[data-bell]');
    function updateBadge(){ const c=JSON.parse(localStorage.getItem('basecamp:alarms')||'[]').filter(a=>a.active).length; if(bell){ let b=bell.querySelector('.alarm-badge'); if(c>0){ if(!b){b=document.createElement('span'); b.className='alarm-badge'; b.style.cssText='position:absolute;top:-4px;right:-4px;background:#E8846F;color:#fff;font-size:10px;min-width:16px;height:16px;border-radius:8px;display:flex;align-items:center;justify-content:center;padding:0 3px'; bell.appendChild(b);} b.textContent=c; } else if(b) b.remove(); } }
    updateBadge(); window.addEventListener('basecamp:alarms-updated', updateBadge); window.addEventListener('storage', updateBadge);
    // remove inline style assignment that caused hydration mismatch - now set in Header.tsx
    // Add Event popup
    const addBtn=document.getElementById('btn-add-event');
    const addModal=document.getElementById('add-event-modal');
    const addTitle=document.getElementById('add-event-title');
    const addDate=document.getElementById('add-event-date');
    const addErr=document.getElementById('add-event-error');
    const addCancel=document.getElementById('add-event-cancel');
    const addSave=document.getElementById('add-event-save');
    function openAdd(){ addErr.classList.add('hidden'); addTitle.value=''; addDate.value=new Date().toISOString().slice(0,10); addModal.classList.remove('hidden'); addModal.classList.add('flex'); addTitle.focus(); }
    function closeAdd(){ addModal.classList.add('hidden'); addModal.classList.remove('flex'); }
    addBtn?.addEventListener('click', openAdd);
    addCancel?.addEventListener('click', closeAdd);
    addModal?.addEventListener('click', (e)=>{ if(e.target===addModal) closeAdd(); });
    addSave?.addEventListener('click', ()=>{
      const title=addTitle.value.trim();
      const date=addDate.value;
      if(!title){ addErr.textContent='Event name required'; addErr.classList.remove('hidden'); return; }
      if(!date){ addErr.textContent='Date required'; addErr.classList.remove('hidden'); return; }
      const db=JSON.parse(localStorage.getItem('basecamp:db')||'null');
      const ev={id:'evt-'+Date.now(), title, date, type:'event'};
      if(db){ db.calendarEvents=db.calendarEvents||[]; db.calendarEvents.push(ev); localStorage.setItem('basecamp:db', JSON.stringify(db)); }
      else { const alarms=JSON.parse(localStorage.getItem('basecamp:events')||'[]'); alarms.push(ev); localStorage.setItem('basecamp:events', JSON.stringify(alarms)); }
      closeAdd();
      const toast=document.createElement('div'); toast.textContent='✓ Event "'+title+'" added for '+date; toast.style.cssText='position:fixed;bottom:20px;right:20px;background:#72291A;color:#fff;padding:12px 16px;border-radius:8px;z-index:9999;font-size:13px'; document.body.appendChild(toast); setTimeout(()=>toast.remove(),3000);
      setTimeout(()=>location.reload(),600);
    });
    // Three-dots menu: Edit / Delete / Postpone
    const cards=document.querySelectorAll('.group.relative');
    cards.forEach((card, idx)=>{
      const btn=card.querySelector('button[title="Event details"]');
      if(!btn) return;
      const titleEl=card.querySelector('h3'); const title=titleEl? titleEl.textContent.trim() : 'Event '+(idx+1);
      btn.style.position='relative';
      // create dropdown
      const menu=document.createElement('div');
      menu.className='event-menu hidden absolute right-0 top-10 bg-white border border-border rounded-md shadow-lg py-1 w-48 z-20';
      menu.innerHTML='<button data-act="edit" class="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant flex items-center gap-2"><span class="material-symbols-outlined text-[16px]">edit</span>Edit</button><button data-act="delete" class="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant text-red-600 flex items-center gap-2"><span class="material-symbols-outlined text-[16px]">delete</span>Delete</button><div class="relative"><button data-act="postpone" class="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant flex items-center justify-between gap-2"><span class="flex items-center gap-2"><span class="material-symbols-outlined text-[16px]">schedule</span>Postpone</span><span class="material-symbols-outlined text-[14px]">chevron_right</span></button><div class="postpone-sub hidden absolute right-full top-0 mr-1 bg-white border border-border rounded-md shadow-lg p-3 w-56"><p class="text-xs font-semibold text-secondary mb-2">Postpone to</p><input type="date" class="postpone-date w-full border border-border rounded px-2 py-1.5 text-sm mb-2"><div class="flex gap-2"><button class="postpone-cancel flex-1 py-1.5 text-xs bg-surface-variant rounded">Cancel</button><button class="postpone-confirm flex-1 py-1.5 text-xs bg-primary-container text-white rounded">Confirm</button></div></div></div>';
      const wrap=document.createElement('div'); wrap.style.position='relative'; btn.parentNode.insertBefore(wrap, btn); wrap.appendChild(btn); wrap.appendChild(menu);
      btn.addEventListener('click', (e)=>{ e.stopPropagation(); document.querySelectorAll('.event-menu').forEach(m=>{ if(m!==menu) m.classList.add('hidden'); }); menu.classList.toggle('hidden'); });
      menu.querySelector('[data-act="edit"]').addEventListener('click', ()=>{
        menu.classList.add('hidden');
        const newTitle=prompt('Edit event name:', title);
        if(newTitle===null) return;
        if(!newTitle.trim()){ alert('Name cannot be empty'); return; }
        titleEl.textContent=newTitle.trim();
        const toast=document.createElement('div'); toast.textContent='✓ Renamed to "'+newTitle.trim()+'"'; toast.style.cssText='position:fixed;bottom:20px;right:20px;background:#72291A;color:#fff;padding:10px 14px;border-radius:8px;z-index:9999;font-size:13px'; document.body.appendChild(toast); setTimeout(()=>toast.remove(),2500);
      });
      menu.querySelector('[data-act="delete"]').addEventListener('click', ()=>{
        if(!confirm('Delete "'+title+'"?')) return;
        card.style.opacity='0'; setTimeout(()=>card.remove(),300);
      });
      const postSub=menu.querySelector('.postpone-sub');
      const postDate=menu.querySelector('.postpone-date');
      const postConfirm=menu.querySelector('.postpone-confirm');
      const postCancel=menu.querySelector('.postpone-cancel');
      menu.querySelector('[data-act="postpone"]').addEventListener('click', (e)=>{
        e.stopPropagation();
        postDate.value=new Date(Date.now()+86400000).toISOString().slice(0,10);
        postSub.classList.toggle('hidden');
      });
      postCancel.addEventListener('click', (e)=>{ e.stopPropagation(); postSub.classList.add('hidden'); });
      postConfirm.addEventListener('click', (e)=>{
        e.stopPropagation();
        const d=postDate.value;
        if(!d){ alert('Pick a date'); return; }
        postSub.classList.add('hidden'); menu.classList.add('hidden');
        const dt=new Date(d);
        const pill=card.querySelector('.font-headline-sm'); if(pill) pill.textContent=String(dt.getDate()).padStart(2,'0');
        const toast=document.createElement('div'); toast.textContent='⏰ Postponed "'+title+'" to '+d; toast.style.cssText='position:fixed;bottom:20px;right:20px;background:#72291A;color:#fff;padding:10px 14px;border-radius:8px;z-index:9999;font-size:13px'; document.body.appendChild(toast); setTimeout(()=>toast.remove(),2500);
      });
    });
    document.addEventListener('click', ()=> document.querySelectorAll('.event-menu').forEach(m=>m.classList.add('hidden')));
    // Google Calendar Sync popup
    const syncBtn = document.getElementById('btn-google-sync');
    const syncModal = document.getElementById('google-sync-modal');
    const syncClose = document.getElementById('google-sync-modal-close');
    if (syncBtn && syncModal) {
      syncBtn.addEventListener('click', () => { syncModal.classList.remove('hidden'); syncModal.classList.add('flex'); });
      syncClose?.addEventListener('click', () => { syncModal.classList.add('hidden'); syncModal.classList.remove('flex'); });
      syncModal.addEventListener('click', (e) => { if (e.target === syncModal) { syncModal.classList.add('hidden'); syncModal.classList.remove('flex'); } });
    }
  })();
</script>`;

export default function Page(){
  useEffect(()=>{
    // same logic as <script> but executed via React
    const toggleBtn=document.getElementById('toggle-proactive');
    const toggleKnob=document.getElementById('toggle-proactive-knob');
    let isActive=true;
    if(toggleBtn && toggleKnob){
      toggleBtn.addEventListener('click', ()=>{
        isActive=!isActive; toggleBtn.setAttribute('aria-pressed', String(isActive));
        if(isActive){ toggleBtn.classList.remove('bg-surface-variant'); toggleBtn.classList.add('bg-primary'); toggleKnob.classList.remove('translate-x-0.5'); toggleKnob.classList.add('translate-x-4.5'); }
        else { toggleBtn.classList.remove('bg-primary'); toggleBtn.classList.add('bg-surface-variant'); toggleKnob.classList.remove('translate-x-4.5'); toggleKnob.classList.add('translate-x-0.5'); }
      });
    }
    const banner=document.getElementById('ai-notice-banner');
    const dismissBtn=document.getElementById('banner-dismiss-btn');
    const confirmBtn=document.getElementById('banner-confirm-btn');
    if(dismissBtn && banner) dismissBtn.addEventListener('click', ()=>{ banner.style.opacity='0'; banner.style.transform='translateY(-8px)'; setTimeout(()=>banner.style.display='none',300); });
    if(confirmBtn && banner){
      confirmBtn.addEventListener('click', ()=>{
        const alarms=JSON.parse(localStorage.getItem('basecamp:alarms')||'[]');
        const now=new Date(); const alarmDate=new Date(now); alarmDate.setDate(now.getDate()+1); alarmDate.setHours(7,15,0,0);
        const alarm={id:'alarm-'+Date.now(), title:'Wake-up: Econometrics Midterm Exam', time:'07:15 AM', date: alarmDate.toISOString().slice(0,10), active:true, createdAt:new Date().toISOString(), timestamp: alarmDate.getTime()};
        if(!alarms.find((a:any)=>a.title===alarm.title && a.date===alarm.date)){ alarms.push(alarm); localStorage.setItem('basecamp:alarms', JSON.stringify(alarms)); window.dispatchEvent(new CustomEvent('basecamp:alarms-updated')); }
        if('Notification' in window && Notification.permission==='default') Notification.requestPermission();
        try{ const ctx=new (window.AudioContext||(window as any).webkitAudioContext)(); const o=ctx.createOscillator(); o.frequency.value=880; o.connect(ctx.destination); o.start(); setTimeout(()=>o.stop(),250);}catch{}
        confirmBtn.innerHTML='<span class="material-symbols-outlined text-[16px]">check</span><span>Alarm Set for 07:15 AM</span>';
        confirmBtn.classList.remove('bg-primary-container','hover:bg-primary'); confirmBtn.classList.add('bg-[#72291A]','text-surface-container-lowest');
        const toast=document.createElement('div'); toast.textContent='⏰ Alarm set for '+alarm.date+' at 07:15 AM — will ring in-app'; toast.style.cssText='position:fixed;bottom:20px;right:20px;background:#72291A;color:#fff;padding:12px 16px;border-radius:8px;z-index:9999;font-size:13px'; document.body.appendChild(toast); setTimeout(()=>toast.remove(),4000);
        setTimeout(()=>{ banner.style.opacity='0'; banner.style.transform='translateY(-8px)'; setTimeout(()=>banner.style.display='none',300); },1200);
      });
    }
    const addBtn=document.getElementById('btn-add-event');
    const addModal=document.getElementById('add-event-modal');
    const addTitle=document.getElementById('add-event-title') as HTMLInputElement;
    const addDate=document.getElementById('add-event-date') as HTMLInputElement;
    const addErr=document.getElementById('add-event-error');
    const addCancel=document.getElementById('add-event-cancel');
    const addSave=document.getElementById('add-event-save');
    function openAdd(){ addErr?.classList.add('hidden'); if(addTitle) addTitle.value=''; if(addDate) addDate.value=new Date().toISOString().slice(0,10); addModal?.classList.remove('hidden'); addModal?.classList.add('flex'); addTitle?.focus(); }
    function closeAdd(){ addModal?.classList.add('hidden'); addModal?.classList.remove('flex'); }
    addBtn?.addEventListener('click', openAdd);
    addCancel?.addEventListener('click', closeAdd);
    addModal?.addEventListener('click', (e)=>{ if(e.target===addModal) closeAdd(); });
    addSave?.addEventListener('click', ()=>{
      const title=addTitle.value.trim(); const date=addDate.value;
      if(!title){ if(addErr){ addErr.textContent='Event name required'; addErr.classList.remove('hidden'); } return; }
      if(!date){ if(addErr){ addErr.textContent='Date required'; addErr.classList.remove('hidden'); } return; }
      const db=JSON.parse(localStorage.getItem('basecamp:db')||'null'); const ev={id:'evt-'+Date.now(), title, date, type:'event'};
      if(db){ db.calendarEvents=db.calendarEvents||[]; db.calendarEvents.push(ev); localStorage.setItem('basecamp:db', JSON.stringify(db)); }
      closeAdd(); const toast=document.createElement('div'); toast.textContent='✓ Event "'+title+'" added for '+date; toast.style.cssText='position:fixed;bottom:20px;right:20px;background:#72291A;color:#fff;padding:12px 16px;border-radius:8px;z-index:9999;font-size:13px'; document.body.appendChild(toast); setTimeout(()=>toast.remove(),3000); setTimeout(()=>location.reload(),600);
    });
    // 3-dots menu
    const cards=document.querySelectorAll('.group.relative');
    cards.forEach((card, idx)=>{
      const btn=card.querySelector('button[title="Event details"]') as HTMLElement; if(!btn) return;
      const titleEl=card.querySelector('h3'); const title=titleEl? titleEl.textContent!.trim() : 'Event '+(idx+1);
      const menu=document.createElement('div'); menu.className='event-menu hidden absolute right-0 top-10 bg-white border border-border rounded-md shadow-lg py-1 w-48 z-20';
      menu.innerHTML='<button data-act="edit" class="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant flex items-center gap-2"><span class="material-symbols-outlined text-[16px]">edit</span>Edit</button><button data-act="delete" class="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant text-red-600 flex items-center gap-2"><span class="material-symbols-outlined text-[16px]">delete</span>Delete</button><div class="relative"><button data-act="postpone" class="w-full text-left px-3 py-1.5 text-sm hover:bg-surface-variant flex items-center justify-between gap-2"><span class="flex items-center gap-2"><span class="material-symbols-outlined text-[16px]">schedule</span>Postpone</span><span class="material-symbols-outlined text-[14px]">chevron_right</span></button><div class="postpone-sub hidden absolute right-full top-0 mr-1 bg-white border border-border rounded-md shadow-lg p-3 w-56"><p class="text-xs font-semibold text-secondary mb-2">Postpone to</p><input type="date" class="postpone-date w-full border border-border rounded px-2 py-1.5 text-sm mb-2"><div class="flex gap-2"><button class="postpone-cancel flex-1 py-1.5 text-xs bg-surface-variant rounded">Cancel</button><button class="postpone-confirm flex-1 py-1.5 text-xs bg-primary-container text-white rounded">Confirm</button></div></div></div>';
      const wrap=document.createElement('div'); (wrap as HTMLElement).style.position='relative'; btn.parentNode!.insertBefore(wrap, btn); wrap.appendChild(btn); wrap.appendChild(menu);
      btn.addEventListener('click', (e)=>{ e.stopPropagation(); document.querySelectorAll('.event-menu').forEach(m=>{ if(m!==menu) m.classList.add('hidden'); }); menu.classList.toggle('hidden'); });
      menu.querySelector('[data-act="edit"]')!.addEventListener('click', ()=>{ menu.classList.add('hidden'); const n=prompt('Edit event name:', title); if(n===null) return; if(!n.trim()){ alert('Name cannot be empty'); return; } if(titleEl) titleEl.textContent=n.trim(); const toast=document.createElement('div'); toast.textContent='✓ Renamed to "'+n.trim()+'"'; toast.style.cssText='position:fixed;bottom:20px;right:20px;background:#72291A;color:#fff;padding:10px 14px;border-radius:8px;z-index:9999;font-size:13px'; document.body.appendChild(toast); setTimeout(()=>toast.remove(),2500); });
      menu.querySelector('[data-act="delete"]')!.addEventListener('click', ()=>{ if(!confirm('Delete "'+title+'"?')) return; (card as HTMLElement).style.opacity='0'; setTimeout(()=>(card as HTMLElement).remove(),300); });
      const postSub=menu.querySelector('.postpone-sub') as HTMLElement; const postDate=menu.querySelector('.postpone-date') as HTMLInputElement; const postConfirm=menu.querySelector('.postpone-confirm') as HTMLElement; const postCancel=menu.querySelector('.postpone-cancel') as HTMLElement;
      menu.querySelector('[data-act="postpone"]')!.addEventListener('click', (e)=>{ e.stopPropagation(); postDate.value=new Date(Date.now()+86400000).toISOString().slice(0,10); postSub.classList.toggle('hidden'); });
      postCancel.addEventListener('click', (e)=>{ e.stopPropagation(); postSub.classList.add('hidden'); });
      postConfirm.addEventListener('click', (e)=>{ e.stopPropagation(); const d=postDate.value; if(!d){ alert('Pick a date'); return; } postSub.classList.add('hidden'); menu.classList.add('hidden'); const dt=new Date(d); const pill=card.querySelector('.font-headline-sm'); if(pill) pill.textContent=String(dt.getDate()).padStart(2,'0'); const toast=document.createElement('div'); toast.textContent='⏰ Postponed "'+title+'" to '+d; toast.style.cssText='position:fixed;bottom:20px;right:20px;background:#72291A;color:#fff;padding:10px 14px;border-radius:8px;z-index:9999;font-size:13px'; document.body.appendChild(toast); setTimeout(()=>toast.remove(),2500); });
    });
    document.addEventListener('click', ()=> document.querySelectorAll('.event-menu').forEach(m=>m.classList.add('hidden')));
    const syncBtn=document.getElementById('btn-google-sync'); const syncModal=document.getElementById('google-sync-modal'); const syncClose=document.getElementById('google-sync-modal-close');
    if(syncBtn && syncModal){ syncBtn.addEventListener('click', ()=>{ syncModal.classList.remove('hidden'); syncModal.classList.add('flex'); }); syncClose?.addEventListener('click', ()=>{ syncModal.classList.add('hidden'); syncModal.classList.remove('flex'); }); syncModal.addEventListener('click', (e)=>{ if(e.target===syncModal){ syncModal.classList.add('hidden'); syncModal.classList.remove('flex'); } }); }
  },[]);
  return (<>
  <Sidebar active="calendar" />
  <div className="pl-[220px] flex flex-col min-h-screen">
    <Header />
    <main className="flex-1 w-full bg-background min-h-0 px-gutter py-space-xl">
      <div suppressHydrationWarning className="flex flex-col w-full" dangerouslySetInnerHTML={{__html: innerHtml}} />
    </main>
  </div>
</>);
}
