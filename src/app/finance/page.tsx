import { Sidebar } from "@/components/basecamp/Sidebar";
import { Header } from "@/components/basecamp/Header";
import FinanceClient from "./FinanceClient";
const innerHtml = `<div class="flex flex-col w-full gap-space-xl">
<!-- Sub-Header / Breadcrumb Metadata Context -->
<div class="flex flex-col md:flex-row md:items-end justify-between pb-space-sm gap-space-sm">
<div class="flex flex-col">
<div class="flex items-center gap-space-xs text-foreground-muted mb-1">
<span class="font-label-kicker text-label-kicker uppercase">Ledger • Fiscal Portfolio</span>
<span class="text-xs">/</span>
<span class="font-tabular-counter text-tabular-counter text-secondary font-medium">FY 2024–Q4</span>
</div>
<h1 class="font-headline-lg text-headline-lg text-secondary tracking-tight">Institutional Finance</h1>
</div>
<div class="flex items-center gap-space-sm">
<div class="flex items-center bg-surface-container-high p-0.5 rounded shadow-sm">
<button class="px-space-sm py-1 rounded bg-surface-container-lowest text-secondary font-label-md text-label-md shadow-sm transition-all" type="button">Audit View</button>
<button class="px-space-sm py-1 rounded text-foreground-muted hover:text-secondary font-label-md text-label-md transition-all" type="button">Projections</button>
</div>
<button class="flex items-center gap-1.5 px-space-md py-1.5 rounded bg-surface-container-lowest text-secondary font-label-md text-label-md shadow-sm hover:bg-surface-variant transition-colors" type="button">
<span class="material-symbols-outlined text-[16px] text-foreground-muted">file_download</span>
<span>Export CSV</span>
</button>
</div>
</div>
<!-- Section 1: Tri-Fold Metric Ledger Cards -->
<div class="grid grid-cols-1 md:grid-cols-3 gap-space-lg">
<!-- Card 1: Current Balance -->
<div class="bg-surface-container-lowest rounded p-5 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
<div class="flex items-start justify-between">
<div>
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1">Current Balance</span>
<div class="font-tabular-counter text-headline-lg text-secondary font-semibold tracking-tight" style="font-feature-settings: 'tnum';">
            $24,850<span class="text-foreground-muted font-normal text-headline-sm">.40</span>
</div>
</div>
<div class="w-9 h-9 rounded bg-surface-container-high flex items-center justify-center text-secondary">
<span class="material-symbols-outlined text-[20px]">account_balance</span>
</div>
</div>
<div class="mt-space-md pt-space-sm bg-surface-container-low -mx-5 -mb-5 px-5 py-3 flex items-center justify-between">
<div class="flex items-center gap-1 text-secondary font-tabular-counter text-body-sm font-medium">
<span class="material-symbols-outlined text-[16px] text-primary">arrow_upward</span>
<span class="text-primary font-semibold">+4.2%</span>
<span class="text-foreground-muted font-normal ml-0.5">from last month</span>
</div>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Oct 24, 08:30</span>
</div>
</div>
<!-- Card 2: Monthly Spent -->
<div class="bg-surface-container-lowest rounded p-5 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
<div class="flex items-start justify-between">
<div>
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1">Monthly Spent</span>
<div class="flex items-baseline gap-1.5">
<span class="font-tabular-counter text-headline-lg text-secondary font-semibold tracking-tight" style="font-feature-settings: 'tnum';">$3,420.00</span>
<span class="font-tabular-counter text-body-sm text-foreground-muted font-normal">/ $4,000.00</span>
</div>
</div>
<div class="w-9 h-9 rounded bg-surface-container-high flex items-center justify-center text-secondary">
<span class="material-symbols-outlined text-[20px]">pie_chart</span>
</div>
</div>
<div class="mt-space-md">
<!-- Progress bar 85% filled in #8B4513 -->
<div class="w-full bg-surface-container h-2 rounded-full overflow-hidden">
<div class="bg-primary-container h-full rounded-full transition-all duration-500" style="width: 85.5%;"></div>
</div>
<div class="mt-2 flex items-center justify-between font-tabular-counter text-body-sm">
<span class="text-secondary font-medium">$580.00 remaining</span>
<span class="text-foreground-muted text-tabular-counter">85.5% utilized</span>
</div>
</div>
</div>
<!-- Card 3: Savings Goal -->
<div class="bg-surface-container-lowest rounded p-5 shadow-sm flex flex-col justify-between relative overflow-hidden group hover:shadow-md transition-shadow">
<div class="flex items-start justify-between">
<div>
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1">Savings Goal • Endowment Pool</span>
<div class="flex items-baseline gap-1.5">
<span class="font-tabular-counter text-headline-lg text-secondary font-semibold tracking-tight" style="font-feature-settings: 'tnum';">$18,500.00</span>
<span class="font-tabular-counter text-body-sm text-foreground-muted font-normal">/ $25,000.00</span>
</div>
</div>
<div class="w-9 h-9 rounded bg-tertiary-fixed flex items-center justify-center text-tertiary">
<span class="material-symbols-outlined text-[20px]">flag</span>
</div>
</div>
<div class="mt-space-md">
<!-- Progress bar 74% filled in accent (#E8846F / tertiary-container) -->
<div class="w-full bg-surface-container h-2 rounded-full overflow-hidden">
<div class="bg-tertiary-container h-full rounded-full transition-all duration-500" style="width: 74%;"></div>
</div>
<div class="mt-2 flex items-center justify-between font-tabular-counter text-body-sm">
<span class="text-secondary font-medium">142 days remaining</span>
<span class="text-foreground-muted text-tabular-counter">74% funded</span>
</div>
</div>
</div>
</div>
<!-- Section 2 & 3: Two-Column Working Grid (Add Transaction & Upcoming Schedule) -->
<div class="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
<!-- Left Column (5 cols): Add Transaction Panel -->
<div class="lg:col-span-5 bg-surface-container-lowest rounded p-6 shadow-sm flex flex-col justify-between">
<div>
<div class="flex items-center justify-between pb-space-sm mb-space-md bg-surface-container-low -mx-6 -mt-6 p-6">
<div class="flex items-center gap-space-xs">
<span class="material-symbols-outlined text-[20px] text-primary">edit_note</span>
<h2 class="font-headline-sm text-headline-sm text-secondary">Record Transaction</h2>
</div>
<!-- Segmented Toggle: Chat / Form -->
<div class="inline-flex p-1 bg-surface-container rounded gap-1">
<button class="px-3 py-1 font-label-md text-label-md text-foreground-muted hover:text-secondary rounded transition-colors flex items-center gap-1" id="toggle-chat" type="button">
<span class="material-symbols-outlined text-[14px]">forum</span>
<span>Chat</span>
</button>
<button class="px-3 py-1 font-label-md text-label-md text-surface-container-high bg-primary-container rounded shadow-sm flex items-center gap-1" id="toggle-form" type="button">
<span class="material-symbols-outlined text-[14px]">receipt_long</span>
<span>Form</span>
</button>
</div>
</div>
<form class="flex flex-col gap-space-md" id="tx-form" onsubmit="event.preventDefault();">
<!-- Flow Direction: Income / Expense Toggle -->
<div>
<label class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5">Transaction Type</label>
<div class="grid grid-cols-2 gap-2 bg-surface-container p-1 rounded">
<label class="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded cursor-pointer transition-all bg-surface-container-lowest text-secondary font-label-md text-label-md shadow-sm">
<input checked="" class="sr-only" name="tx_type" type="radio" value="expense"/>
<span class="material-symbols-outlined text-[16px] text-primary">arrow_outward</span>
<span>Expense</span>
</label>
<label class="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded cursor-pointer transition-all text-foreground-muted hover:text-secondary font-label-md text-label-md">
<input class="sr-only" name="tx_type" type="radio" value="income"/>
<span class="material-symbols-outlined text-[16px] text-secondary">south_west</span>
<span>Income</span>
</label>
</div>
</div>
<!-- Amount Input with integrated currency dropdown -->
<div>
<label class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5" for="tx-amount">Amount &amp; Currency</label>
<div class="flex items-center bg-surface-container-low rounded overflow-hidden shadow-inner">
<span class="pl-3.5 pr-1 font-tabular-counter text-body-lg text-foreground-muted font-medium">$</span>
<input class="w-full py-2.5 bg-transparent font-tabular-counter text-body-lg text-secondary font-semibold focus:outline-none placeholder-foreground-muted" id="tx-amount" placeholder="0.00" style="font-feature-settings: 'tnum';" type="text" value="385.00"/>
<select class="bg-surface-container text-secondary font-label-md text-label-md py-2.5 px-3.5 focus:outline-none cursor-pointer">
<option value="USD">USD ($)</option>
<option value="EUR">EUR (€)</option>
<option value="GBP">GBP (£)</option>
</select>
</div>
</div>
<!-- Category & Date Grid -->
<div class="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
<div>
<label class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5" for="tx-cat">Category</label>
<div class="relative">
<select class="w-full bg-surface-container-low text-secondary font-body-sm text-body-sm py-2.5 px-3 rounded appearance-none focus:outline-none cursor-pointer" id="tx-cat">
<option value="tuition">Tuition</option>
<option value="housing">Housing</option>
<option value="utilities">Utilities</option>
<option value="groceries">Groceries</option>
<option selected="" value="software">Software</option>
</select>
<span class="material-symbols-outlined text-[18px] text-foreground-muted absolute right-2.5 top-2.5 pointer-events-none">expand_more</span>
</div>
</div>
<div>
<label class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5" for="tx-date">Date</label>
<div class="relative flex items-center">
<input class="w-full bg-surface-container-low text-secondary font-tabular-counter text-body-sm py-2 px-3 rounded focus:outline-none" id="tx-date" style="font-feature-settings: 'tnum';" type="text" value="2024-10-24"/>
<span class="material-symbols-outlined text-[18px] text-foreground-muted absolute right-2.5 pointer-events-none">calendar_today</span>
</div>
</div>
</div>
<!-- Description Field -->
<div>
<label class="font-label-kicker text-label-kicker uppercase text-foreground-muted block mb-1.5" for="tx-desc">Description Ledger Note</label>
<input class="w-full bg-surface-container-low text-secondary font-body-sm text-body-sm py-2 px-3 rounded focus:outline-none placeholder-foreground-muted" id="tx-desc" type="text" value="Q3 Textbooks &amp; software subscription"/>
</div>
<!-- Submit Action -->
<button class="mt-space-xs w-full py-2.5 px-space-md bg-primary-container hover:bg-primary text-surface-container-high rounded shadow-sm font-label-lg text-label-lg flex items-center justify-center gap-2 transition-all transform active:scale-[0.99]" type="button">
<span class="material-symbols-outlined text-[18px]">add_circle</span>
<span>Add Transaction</span>
</button>
</form>
</div>
<!-- Micro Ledger Footnote -->
<div class="mt-space-lg pt-space-sm bg-surface-container-low -mx-6 -mb-6 px-6 py-2.5 flex items-center justify-between">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted">Double-entry verified</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Auto-categorization active</span>
</div>
</div>
<!-- Right Column (7 cols): Upcoming Expenses Schedule -->
<div class="lg:col-span-7 bg-surface-container-lowest rounded p-6 shadow-sm flex flex-col justify-between">
<div>
<div class="flex items-center justify-between pb-space-sm mb-space-md bg-surface-container-low -mx-6 -mt-6 p-6">
<div class="flex items-center gap-space-xs">
<span class="material-symbols-outlined text-[20px] text-secondary">event_upcoming</span>
<div>
<h2 class="font-headline-sm text-headline-sm text-secondary">Upcoming Obligations</h2>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Scheduled disbursements through Nov 2024</span>
</div>
</div>
<button class="flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface-container hover:bg-surface-variant text-secondary font-label-md text-label-md transition-colors shadow-sm" type="button">
<span class="material-symbols-outlined text-[16px]">add</span>
<span>Add Recurring</span>
</button>
</div>
<!-- Tabular List -->
<div class="w-full overflow-x-auto">
<table class="w-full text-left">
<thead>
<tr class="bg-surface-container-high/60 text-foreground-muted font-label-kicker text-label-kicker uppercase tracking-widest">
<th class="py-2.5 px-3">Obligation Name</th>
<th class="py-2.5 px-3">Category</th>
<th class="py-2.5 px-3 text-right">Amount</th>
<th class="py-2.5 px-3">Due Date</th>
<th class="py-2.5 px-3 text-center">Status</th>
<th class="py-2.5 px-2 text-right">Action</th>
</tr>
</thead>
<tbody class="divide-y-0">
<!-- Row 1: Tuition Installment -->
<tr class="hover:bg-surface-container-low transition-colors group">
<td class="py-3.5 px-3">
<div class="flex items-center gap-2.5">
<div class="w-8 h-8 rounded bg-primary-fixed flex items-center justify-center text-primary flex-shrink-0">
<span class="material-symbols-outlined text-[16px]">school</span>
</div>
<div class="min-w-0">
<span class="font-body-md text-body-md text-secondary font-medium block truncate">Tuition Installment</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted block">Semester II • Auto-debit</span>
</div>
</div>
</td>
<td class="py-3.5 px-3">
<span class="inline-flex items-center px-2 py-0.5 rounded font-label-kicker text-label-kicker uppercase bg-surface-container text-secondary font-medium">Education</span>
</td>
<td class="py-3.5 px-3 text-right font-tabular-counter text-body-md text-secondary font-semibold" style="font-feature-settings: 'tnum';">
                  $1,250.00
                </td>
<td class="py-3.5 px-3 font-tabular-counter text-body-sm text-secondary" style="font-feature-settings: 'tnum';">
                  Oct 28, 2024
                  <span class="block text-tabular-counter text-primary font-medium">In 4 days</span>
</td>
<td class="py-3.5 px-3 text-center">
<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-tabular-counter text-tabular-counter bg-primary-fixed text-primary font-medium">
<span class="w-1.5 h-1.5 rounded-full bg-primary animate-ping"></span>
                    Pending
                  </span>
</td>
<td class="py-3.5 px-2 text-right">
<button class="p-1 rounded text-foreground-muted hover:text-secondary hover:bg-surface-container" type="button">
<span class="material-symbols-outlined text-[18px]">more_vert</span>
</button>
</td>
</tr>
<!-- Row 2: Cloud Compute -->
<tr class="hover:bg-surface-container-low transition-colors group">
<td class="py-3.5 px-3">
<div class="flex items-center gap-2.5">
<div class="w-8 h-8 rounded bg-secondary-container flex items-center justify-center text-secondary flex-shrink-0">
<span class="material-symbols-outlined text-[16px]">cloud</span>
</div>
<div class="min-w-0">
<span class="font-body-md text-body-md text-secondary font-medium block truncate">Cloud Compute Cluster</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted block">Research Node • Monthly</span>
</div>
</div>
</td>
<td class="py-3.5 px-3">
<span class="inline-flex items-center px-2 py-0.5 rounded font-label-kicker text-label-kicker uppercase bg-surface-container text-secondary font-medium">Tech</span>
</td>
<td class="py-3.5 px-3 text-right font-tabular-counter text-body-md text-secondary font-semibold" style="font-feature-settings: 'tnum';">
                  $42.50
                </td>
<td class="py-3.5 px-3 font-tabular-counter text-body-sm text-secondary" style="font-feature-settings: 'tnum';">
                  Nov 02, 2024
                  <span class="block text-tabular-counter text-foreground-muted">In 9 days</span>
</td>
<td class="py-3.5 px-3 text-center">
<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-tabular-counter text-tabular-counter bg-surface-container text-secondary font-medium">
<span class="w-1.5 h-1.5 rounded-full bg-foreground-muted"></span>
                    Scheduled
                  </span>
</td>
<td class="py-3.5 px-2 text-right">
<button class="p-1 rounded text-foreground-muted hover:text-secondary hover:bg-surface-container" type="button">
<span class="material-symbols-outlined text-[18px]">more_vert</span>
</button>
</td>
</tr>
<!-- Row 3: Health Insurance -->
<tr class="hover:bg-surface-container-low transition-colors group">
<td class="py-3.5 px-3">
<div class="flex items-center gap-2.5">
<div class="w-8 h-8 rounded bg-tertiary-fixed flex items-center justify-center text-tertiary flex-shrink-0">
<span class="material-symbols-outlined text-[16px]">health_and_safety</span>
</div>
<div class="min-w-0">
<span class="font-body-md text-body-md text-secondary font-medium block truncate">Health Insurance</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted block">Direct Debit • Premium</span>
</div>
</div>
</td>
<td class="py-3.5 px-3">
<span class="inline-flex items-center px-2 py-0.5 rounded font-label-kicker text-label-kicker uppercase bg-surface-container text-secondary font-medium">Personal</span>
</td>
<td class="py-3.5 px-3 text-right font-tabular-counter text-body-md text-secondary font-semibold" style="font-feature-settings: 'tnum';">
                  $180.00
                </td>
<td class="py-3.5 px-3 font-tabular-counter text-body-sm text-secondary" style="font-feature-settings: 'tnum';">
                  Nov 05, 2024
                  <span class="block text-tabular-counter text-foreground-muted">In 12 days</span>
</td>
<td class="py-3.5 px-3 text-center">
<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-tabular-counter text-tabular-counter bg-surface-container text-secondary font-medium">
<span class="w-1.5 h-1.5 rounded-full bg-foreground-muted"></span>
                    Scheduled
                  </span>
</td>
<td class="py-3.5 px-2 text-right">
<button class="p-1 rounded text-foreground-muted hover:text-secondary hover:bg-surface-container" type="button">
<span class="material-symbols-outlined text-[18px]">more_vert</span>
</button>
</td>
</tr>
</tbody>
</table>
</div>
</div>
<!-- Tabular Summary Bar -->
<div class="mt-space-md pt-space-sm bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center justify-between">
<div class="flex items-center gap-2">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted">Upcoming Total</span>
<span class="font-tabular-counter text-body-md text-secondary font-semibold" style="font-feature-settings: 'tnum';">$1,472.50</span>
</div>
<a class="font-label-md text-label-md text-primary hover:underline flex items-center gap-1" href="#">
<span>View Full Schedule</span>
<span class="material-symbols-outlined text-[14px]">arrow_forward</span>
</a>
</div>
</div>
</div>
<!-- Section 4: Visual Analytics Deck (Side-by-side elegant chart cards) -->
<div class="flex flex-col gap-space-md">
<!-- Section Header & Filter Controls -->
<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-space-sm">
<div class="flex items-center gap-space-xs">
<span class="material-symbols-outlined text-[20px] text-secondary">analytics</span>
<h2 class="font-headline-md text-headline-md text-secondary tracking-tight">Expenditure Analytics</h2>
</div>
<!-- Segmented Toggle: Week / Month / All-time -->
<div class="inline-flex p-1 bg-surface-container-high rounded self-start sm:self-auto shadow-inner">
<button class="px-3.5 py-1 font-label-md text-label-md text-foreground-muted hover:text-secondary rounded transition-colors" type="button">Week</button>
<button class="px-3.5 py-1 font-label-md text-label-md text-surface-container-high bg-primary-container rounded shadow-sm font-medium" type="button">Month</button>
<button class="px-3.5 py-1 font-label-md text-label-md text-foreground-muted hover:text-secondary rounded transition-colors" type="button">All-time</button>
</div>
</div>
<!-- Charts Grid -->
<div class="grid grid-cols-1 lg:grid-cols-2 gap-space-lg">
<!-- Chart Card 1: Spending by Category (High-Fidelity Bar Visualization) -->
<div class="bg-surface-container-lowest rounded p-6 shadow-sm flex flex-col justify-between">
<div>
<div class="flex items-center justify-between mb-space-md">
<div>
<h3 class="font-headline-sm text-headline-sm text-secondary">Spending by Category</h3>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Aggregated October Ledger distribution</span>
</div>
<span class="font-tabular-counter text-body-sm text-secondary font-semibold" style="font-feature-settings: 'tnum';">$3,420.00 Total</span>
</div>
<!-- Labeled Vertical Bars Visualization -->
<div class="pt-2">
<!-- SVG Bars with refined typography and accents -->
<svg class="w-full h-52 overflow-visible" viewbox="0 0 460 190">
<!-- Horizontal background guidelines -->
<line opacity="0.4" stroke="#BECAD1" stroke-dasharray="3 3" x1="0" x2="460" y1="20" y2="20"></line>
<line opacity="0.4" stroke="#BECAD1" stroke-dasharray="3 3" x1="0" x2="460" y1="65" y2="65"></line>
<line opacity="0.4" stroke="#BECAD1" stroke-dasharray="3 3" x1="0" x2="460" y1="110" y2="110"></line>
<line opacity="0.7" stroke="#BECAD1" x1="0" x2="460" y1="155" y2="155"></line>
<!-- Tuition (Bar 1): $1,450 (Height: 125) -->
<g class="group cursor-pointer">
<rect class="hover:opacity-90 transition-opacity" fill="#8B4513" height="125" rx="3" width="46" x="25" y="30"></rect>
<text fill="#2E5266" font-family="Inter" font-size="11" font-weight="600" text-anchor="middle" x="48" y="22">$1,450</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="48" y="174">Tuition</text>
</g>
<!-- Housing (Bar 2): $920 (Height: 80) -->
<g class="group cursor-pointer">
<rect class="hover:opacity-90 transition-opacity" fill="#3F6377" height="80" rx="3" width="46" x="115" y="75"></rect>
<text fill="#2E5266" font-family="Inter" font-size="11" font-weight="600" text-anchor="middle" x="138" y="67">$920</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="138" y="174">Housing</text>
</g>
<!-- Groceries (Bar 3): $480 (Height: 42) -->
<g class="group cursor-pointer">
<rect class="hover:opacity-90 transition-opacity" fill="#E8846F" height="42" rx="3" width="46" x="205" y="113"></rect>
<text fill="#2E5266" font-family="Inter" font-size="11" font-weight="600" text-anchor="middle" x="228" y="105">$480</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="228" y="174">Groceries</text>
</g>
<!-- Utilities (Bar 4): $310 (Height: 27) -->
<g class="group cursor-pointer">
<rect class="hover:opacity-90 transition-opacity" fill="#90402F" height="27" rx="3" width="46" x="295" y="128"></rect>
<text fill="#2E5266" font-family="Inter" font-size="11" font-weight="600" text-anchor="middle" x="318" y="120">$310</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="318" y="174">Utilities</text>
</g>
<!-- Software (Bar 5): $260 (Height: 23) -->
<g class="group cursor-pointer">
<rect class="hover:opacity-90 transition-opacity" fill="#71838E" height="23" rx="3" width="46" x="385" y="132"></rect>
<text fill="#2E5266" font-family="Inter" font-size="11" font-weight="600" text-anchor="middle" x="408" y="124">$260</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="408" y="174">Software</text>
</g>
</svg>
</div>
</div>
<div class="mt-space-md pt-space-sm bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center justify-between">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted">Top Allocation: Tuition (42.4%)</span>
<span class="font-tabular-counter text-tabular-counter text-secondary font-medium">On Target vs Budget</span>
</div>
</div>
<!-- Chart Card 2: Daily Spending Area / Line Chart -->
<div class="bg-surface-container-lowest rounded p-6 shadow-sm flex flex-col justify-between">
<div>
<div class="flex items-center justify-between mb-space-md">
<div>
<h3 class="font-headline-sm text-headline-sm text-secondary">Daily Spending Velocity</h3>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Trailing 30-day cumulative cadence</span>
</div>
<div class="flex items-center gap-2">
<span class="w-2.5 h-2.5 rounded-full bg-primary-container"></span>
<span class="font-label-md text-label-md text-secondary">Current</span>
<span class="w-2.5 h-2.5 rounded-full bg-foreground-muted/40 ml-1"></span>
<span class="font-label-md text-label-md text-foreground-muted">Target</span>
</div>
</div>
<!-- Line and Area Graph SVG -->
<div class="pt-2">
<svg class="w-full h-52 overflow-visible" viewbox="0 0 460 190">
<defs>
<lineargradient id="areaGradient" x1="0" x2="0" y1="0" y2="1">
<stop offset="0%" stop-color="#8B4513" stop-opacity="0.25"></stop>
<stop offset="100%" stop-color="#8B4513" stop-opacity="0.0"></stop>
</lineargradient>
</defs>
<!-- Grid Horizontal Lines -->
<line opacity="0.4" stroke="#BECAD1" stroke-dasharray="2 2" x1="20" x2="445" y1="20" y2="20"></line>
<line opacity="0.4" stroke="#BECAD1" stroke-dasharray="2 2" x1="20" x2="445" y1="65" y2="65"></line>
<line opacity="0.4" stroke="#BECAD1" stroke-dasharray="2 2" x1="20" x2="445" y1="110" y2="110"></line>
<line opacity="0.7" stroke="#BECAD1" x1="20" x2="445" y1="155" y2="155"></line>
<!-- Y-Axis Labels -->
<text fill="#71838E" font-family="Inter" font-size="10" text-anchor="end" x="12" y="23">$300</text>
<text fill="#71838E" font-family="Inter" font-size="10" text-anchor="end" x="12" y="68">$200</text>
<text fill="#71838E" font-family="Inter" font-size="10" text-anchor="end" x="12" y="113">$100</text>
<text fill="#71838E" font-family="Inter" font-size="10" text-anchor="end" x="12" y="157">$0</text>
<!-- Target Budget Line (Dashed) -->
<line opacity="0.5" stroke="#71838E" stroke-dasharray="4 4" stroke-width="1.5" x1="25" x2="445" y1="95" y2="95"></line>
<!-- Area Fill under curve -->
<path d="M 25 142 Q 75 130, 115 118 T 195 85 T 275 130 T 355 45 T 445 70 L 445 155 L 25 155 Z" fill="url(#areaGradient)"></path>
<!-- Smooth Area Spline Line -->
<path d="M 25 142 Q 75 130, 115 118 T 195 85 T 275 130 T 355 45 T 445 70" fill="none" stroke="#8B4513" stroke-linecap="round" stroke-width="2.5"></path>
<!-- Interactive / Anchor Points -->
<circle cx="25" cy="142" fill="#FFFFFF" r="3.5" stroke="#8B4513" stroke-width="2"></circle>
<circle cx="115" cy="118" fill="#FFFFFF" r="3.5" stroke="#8B4513" stroke-width="2"></circle>
<circle cx="195" cy="85" fill="#FFFFFF" r="3.5" stroke="#8B4513" stroke-width="2"></circle>
<circle cx="275" cy="130" fill="#FFFFFF" r="3.5" stroke="#8B4513" stroke-width="2"></circle>
<circle cx="355" cy="45" fill="#8B4513" r="5" stroke="#FFFFFF" stroke-width="2"></circle>
<!-- Highlight Label over spike -->
<g>
<rect fill="#2E5266" height="20" rx="3" width="54" x="328" y="16"></rect>
<text fill="#FFFFFF" font-family="Inter" font-size="10" font-weight="600" text-anchor="middle" x="355" y="30">$268.40</text>
</g>
<circle cx="445" cy="70" fill="#FFFFFF" r="3.5" stroke="#8B4513" stroke-width="2"></circle>
<!-- X-Axis Labels -->
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="25" y="174">Oct 01</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="115" y="174">Oct 07</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="195" y="174">Oct 14</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="275" y="174">Oct 21</text>
<text fill="#2E5266" font-family="Inter" font-size="11" font-weight="600" text-anchor="middle" x="355" y="174">Oct 24</text>
<text fill="#71838E" font-family="Inter" font-size="11" text-anchor="middle" x="445" y="174">Oct 31</text>
</svg>
</div>
</div>
<div class="mt-space-md pt-space-sm bg-surface-container-low -mx-6 -mb-6 px-6 py-3 flex items-center justify-between">
<span class="font-label-kicker text-label-kicker uppercase text-foreground-muted">Daily Avg: $114.00</span>
<span class="font-tabular-counter text-tabular-counter text-foreground-muted">Mean baseline variance: ±8.4%</span>
</div>
</div>
</div>
</div>
</div>
<script>
  // Segmented toggle interactive micro-behavior
  (function() {
    const chatBtn = document.getElementById('toggle-chat');
    const formBtn = document.getElementById('toggle-form');

    if (chatBtn && formBtn) {
      chatBtn.addEventListener('click', function() {
        chatBtn.className = 'px-3 py-1 font-label-md text-label-md text-surface-container-high bg-primary-container rounded shadow-sm flex items-center gap-1 transition-all';
        formBtn.className = 'px-3 py-1 font-label-md text-label-md text-foreground-muted hover:text-secondary rounded transition-colors flex items-center gap-1';
      });

      formBtn.addEventListener('click', function() {
        formBtn.className = 'px-3 py-1 font-label-md text-label-md text-surface-container-high bg-primary-container rounded shadow-sm flex items-center gap-1 transition-all';
        chatBtn.className = 'px-3 py-1 font-label-md text-label-md text-foreground-muted hover:text-secondary rounded transition-colors flex items-center gap-1';
      });
    }
    // Transaction Type Expense/Income toggle
    const radios = document.querySelectorAll('input[name="tx_type"]');
    radios.forEach(r=>{
      r.addEventListener('change', ()=>{
        radios.forEach(x=>{
          const lbl=x.closest('label');
          if(x.checked){ lbl.className='flex items-center justify-center gap-1.5 py-1.5 px-3 rounded cursor-pointer transition-all bg-surface-container-lowest text-secondary font-label-md text-label-md shadow-sm'; }
          else { lbl.className='flex items-center justify-center gap-1.5 py-1.5 px-3 rounded cursor-pointer transition-all text-foreground-muted hover:text-secondary font-label-md text-label-md'; }
        });
      });
    });
  })();
</script>`;

export default function Page(){return (<>
  <Sidebar active="finance" />
  <div className="pl-[220px] flex flex-col min-h-screen">
    <Header />
    <main className="flex-1 w-full bg-background min-h-0 px-gutter py-space-xl">
      <div className="flex flex-col w-full" dangerouslySetInnerHTML={{__html: innerHtml}} />
    </main>
  </div>
</>);}
