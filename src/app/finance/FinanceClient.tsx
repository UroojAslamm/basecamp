"use client";
import { useState } from "react";
import { getDB, saveDB } from "@/lib/db";
export default function FinanceClient(){
  const [db,setDb]=useState(()=>getDB());
  const [amt,setAmt]=useState(""); const [type,setType]=useState("expense");
  const add=()=>{ if(!amt) return; const n={...getDB(), financeTx:[...getDB().financeTx,{id:`tx-${Date.now()}`,amount:parseFloat(amt),type,date:new Date().toISOString().slice(0,10)}]}; saveDB(n); setDb(n); setAmt(""); };
  return <div className="flex flex-col gap-4 max-w-2xl">
    <div className="flex gap-2"><input value={amt} onChange={e=>setAmt(e.target.value)} placeholder="Amount" className="border rounded px-3 py-2 flex-1"/><select value={type} onChange={e=>setType(e.target.value)} className="border rounded px-3 py-2"><option value="expense">Expense</option><option value="income">Income</option></select><button onClick={add} className="px-4 py-2 bg-primary-container text-white rounded">Add</button></div>
    <div className="border rounded divide-y bg-surface-container-lowest">{db.financeTx.map(t=><div key={t.id} className="flex justify-between p-3 text-sm"><span>{t.type}</span><span>${t.amount}</span><span className="text-foreground-muted">{t.date}</span></div>)}{db.financeTx.length===0&&<div className="p-4 text-sm text-foreground-muted">No transactions yet</div>}</div>
  </div>;
}
