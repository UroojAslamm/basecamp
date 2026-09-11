"use client";
import { useState, useEffect } from "react";
import { getDB, saveDB } from "@/lib/db";
export default function FinanceClient(){
  const [db,setDb]=useState(()=>({ financeTx:[] } as any));
  const [amt,setAmt]=useState("385.00"); const [type,setType]=useState("expense");
  const [mounted,setMounted]=useState(false);
  useEffect(()=>{ setDb(getDB()); setMounted(true); },[]);
  if(!mounted) return <div className="text-sm text-foreground-muted p-4">Loading finance…</div>;
  const add=()=>{ if(!amt) return; const n={...getDB(), financeTx:[...getDB().financeTx,{id:`tx-${Date.now()}`,amount:parseFloat(amt),type,date:new Date().toISOString().slice(0,10)}]}; saveDB(n); setDb(n); };
  return <div className="flex flex-col gap-6">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-white rounded p-5 shadow-sm"><div className="text-xs uppercase text-foreground-muted">Current Balance</div><div className="text-2xl font-semibold mt-1">$24,850.40</div></div>
      <div className="bg-white rounded p-5 shadow-sm"><div className="text-xs uppercase text-foreground-muted">Monthly Spent</div><div className="text-2xl font-semibold mt-1">$3,420</div><div className="w-full bg-surface-container h-2 rounded-full mt-3"><div className="bg-primary-container h-full rounded-full" style={{width:"85%"}}></div></div></div>
      <div className="bg-white rounded p-5 shadow-sm"><div className="text-xs uppercase text-foreground-muted">Savings Goal</div><div className="text-2xl font-semibold mt-1">$18,500 / $25,000</div><div className="w-full bg-surface-container h-2 rounded-full mt-3"><div className="bg-tertiary-container h-full rounded-full" style={{width:"74%"}}></div></div></div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white rounded p-6 shadow-sm">
        <h2 className="font-headline-sm text-secondary mb-4 flex items-center gap-2"><span className="material-symbols-outlined">edit_note</span>Record Transaction</h2>
        <div className="flex flex-col gap-4">
          <select value={type} onChange={e=>setType(e.target.value)} className="border rounded px-3 py-2"><option value="expense">Expense</option><option value="income">Income</option></select>
          <input value={amt} onChange={e=>setAmt(e.target.value)} placeholder="0.00" className="border rounded px-3 py-2"/>
          <button onClick={add} className="w-full py-2.5 bg-primary-container text-white rounded flex items-center justify-center gap-2"><span className="material-symbols-outlined text-[18px]">add_circle</span>Add Transaction</button>
        </div>
        <div className="mt-4 border rounded divide-y">{db.financeTx.map((t:any)=><div key={t.id} className="flex justify-between p-2 text-sm"><span>{t.type}</span><span>${t.amount}</span><span>{t.date}</span></div>)}</div>
      </div>
      <div className="lg:col-span-7 bg-white rounded p-6 shadow-sm">
        <h2 className="font-headline-sm text-secondary mb-3">Upcoming Obligations</h2>
        <div className="text-sm text-foreground-muted">Tuition, Cloud Compute, Health Insurance — see full schedule</div>
      </div>
    </div>
    <div className="text-xs text-foreground-muted">Charts: Spending by Category & Daily Velocity — visuals match stitch cd38...html</div>
  </div>;
}
