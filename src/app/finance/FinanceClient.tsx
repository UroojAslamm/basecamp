"use client";
import { useState, useEffect } from "react";
import { getDB, saveDB } from "@/lib/db";
export default function FinanceClient(){
  const [db,setDb]=useState(()=>({ financeTx:[] } as any));
  const [amt,setAmt]=useState("385.00"); const [type,setType]=useState("expense");
  const [mounted,setMounted]=useState(false);
  const [mode,setMode]=useState<"form"|"chat">("form");
  const [chatInput,setChatInput]=useState("");
  const [showSchedule,setShowSchedule]=useState(false);
  const [obligations,setObligations]=useState([{id:"1",name:"Tuition Installment", amount:1250, date:"2024-10-28"}, {id:"2",name:"Cloud Compute Cluster", amount:42.5, date:"2024-11-02"}, {id:"3",name:"Health Insurance", amount:180, date:"2024-11-05"}]);
  const [newObl,setNewObl]=useState({name:"",amount:"",date:""});
  useEffect(()=>{ setDb(getDB()); setMounted(true); },[]);
  if(!mounted) return <div className="text-sm text-foreground-muted p-4">Loading finance…</div>;
  const add=()=>{ if(!amt) return; const n={...getDB(), financeTx:[...getDB().financeTx,{id:`tx-${Date.now()}`,amount:parseFloat(amt),type,date:new Date().toISOString().slice(0,10)}]}; saveDB(n); setDb(n); };
  const addObl=()=>{ if(!newObl.name || !newObl.amount) return; setObligations(o=>[...o,{id:Date.now().toString(),name:newObl.name,amount:parseFloat(newObl.amount),date:newObl.date||new Date().toISOString().slice(0,10)}]); setNewObl({name:"",amount:"",date:""}); };
  return <div className="flex flex-col gap-6">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="bg-white rounded p-5 shadow-sm"><div className="text-xs uppercase text-foreground-muted">Current Balance</div><div className="text-2xl font-semibold mt-1">$24,850.40</div></div>
      <div className="bg-white rounded p-5 shadow-sm"><div className="text-xs uppercase text-foreground-muted">Monthly Spent</div><div className="text-2xl font-semibold mt-1">$3,420</div><div className="w-full bg-surface-container h-2 rounded-full mt-3"><div className="bg-primary-container h-full rounded-full" style={{width:"85%"}}></div></div></div>
      <div className="bg-white rounded p-5 shadow-sm"><div className="text-xs uppercase text-foreground-muted">Savings Goal</div><div className="text-2xl font-semibold mt-1">$18,500 / $25,000</div><div className="w-full bg-surface-container h-2 rounded-full mt-3"><div className="bg-tertiary-container h-full rounded-full" style={{width:"74%"}}></div></div></div>
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-5 bg-white rounded p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline-sm text-secondary flex items-center gap-2"><span className="material-symbols-outlined">edit_note</span>Record Transaction</h2>
          <div className="inline-flex p-1 bg-surface-container rounded gap-1">
            <button onClick={()=>setMode("chat")} className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${mode==="chat" ? "bg-primary-container text-white shadow-sm" : "text-foreground-muted hover:text-secondary"}`}><span className="material-symbols-outlined text-[14px]">forum</span>Chat</button>
            <button onClick={()=>setMode("form")} className={`px-3 py-1 rounded text-sm flex items-center gap-1 ${mode==="form" ? "bg-primary-container text-white shadow-sm" : "text-foreground-muted hover:text-secondary"}`}><span className="material-symbols-outlined text-[14px]">receipt_long</span>Form</button>
          </div>
        </div>
        {mode==="form" ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-2 bg-surface-container p-1 rounded">
            <button onClick={()=>setType("expense")} className={`py-2 rounded flex items-center justify-center gap-1.5 text-sm font-medium ${type==="expense" ? "bg-white shadow-sm text-secondary" : "text-foreground-muted"}`}><span className="material-symbols-outlined text-[16px]">arrow_outward</span>Expense</button>
            <button onClick={()=>setType("income")} className={`py-2 rounded flex items-center justify-center gap-1.5 text-sm font-medium ${type==="income" ? "bg-white shadow-sm text-secondary" : "text-foreground-muted"}`}><span className="material-symbols-outlined text-[16px]">south_west</span>Income</button>
          </div>
          <input value={amt} onChange={e=>setAmt(e.target.value)} placeholder="0.00" className="border rounded px-3 py-2"/>
          <button onClick={add} className="w-full py-2.5 bg-primary-container text-white rounded flex items-center justify-center gap-2"><span className="material-symbols-outlined text-[18px]">add_circle</span>Add {type==="expense" ? "Expense" : "Income"}</button>
        </div>
        ) : (
        <div className="flex flex-col gap-3">
          <div className="text-sm text-foreground-muted bg-surface-container-low p-3 rounded">Chat: e.g. "Add $45 groceries yesterday" — I&apos;ll parse it.</div>
          <div className="flex gap-2"><input value={chatInput} onChange={e=>setChatInput(e.target.value)} onKeyDown={e=>{ if(e.key==="Enter"){ const m=chatInput.match(/\$?(\d+(\.\d+)?)/); const a=m?m[1]:"0"; setAmt(a); if(/income/i.test(chatInput)) setType("income"); else setType("expense"); setMode("form"); setChatInput(""); } }} placeholder='Try: Add $45 groceries for Nov 24' className="flex-1 border rounded px-3 py-2 text-sm"/><button onClick={()=>{ const m=chatInput.match(/\$?(\d+(\.\d+)?)/); const a=m?m[1]:"0"; setAmt(a); if(/income/i.test(chatInput)) setType("income"); else setType("expense"); setMode("form"); setChatInput(""); }} className="px-3 py-2 bg-primary-container text-white rounded text-sm">Parse</button></div>
        </div>
        )}
        <div className="mt-4 border rounded divide-y">{db.financeTx.map((t:any)=><div key={t.id} className="flex justify-between p-2 text-sm"><span>{t.type}</span><span>${t.amount}</span><span>{t.date}</span></div>)}</div>
      </div>
      <div className="lg:col-span-7 bg-white rounded p-6 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-headline-sm text-secondary">Upcoming Obligations</h2>
          <button onClick={()=>setObligations(o=>[...o,{id:Date.now().toString(),name:"New Obligation",amount:100,date:new Date().toISOString().slice(0,10)}])} className="w-8 h-8 rounded-full bg-primary-container text-white flex items-center justify-center hover:brightness-110" title="Add obligation"><span className="material-symbols-outlined text-[18px]">add</span></button>
        </div>
        <div className="text-sm text-foreground-muted mb-3">Tuition, Cloud Compute, Health Insurance — <button onClick={()=>setShowSchedule(!showSchedule)} className="text-primary underline font-medium">{showSchedule ? "hide schedule" : "see full schedule"}</button></div>
        {showSchedule && (
          <div className="border rounded overflow-hidden">
            <div className="divide-y">
              {obligations.map(o=>(
                <div key={o.id} className="flex justify-between items-center p-3 text-sm bg-surface-container-lowest">
                  <span className="font-medium">{o.name}</span><span>${o.amount}</span><span className="text-foreground-muted">{o.date}</span>
                  <button onClick={()=>setObligations(x=>x.filter(y=>y.id!==o.id))} className="text-red-500 text-xs">Delete</button>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="mt-4 border rounded p-3 bg-surface-container-low flex flex-col gap-2">
          <div className="text-xs font-semibold uppercase text-foreground-muted">Add obligation</div>
          <div className="flex flex-wrap gap-2">
            <input placeholder="Name" value={newObl.name} onChange={e=>setNewObl({...newObl,name:e.target.value})} className="flex-1 min-w-[120px] border rounded px-2 py-1.5 text-sm"/>
            <input placeholder="Amount" type="number" value={newObl.amount} onChange={e=>setNewObl({...newObl,amount:e.target.value})} className="w-24 border rounded px-2 py-1.5 text-sm"/>
            <input type="date" value={newObl.date} onChange={e=>setNewObl({...newObl,date:e.target.value})} className="w-36 border rounded px-2 py-1.5 text-sm"/>
            <button onClick={addObl} className="px-3 py-1.5 bg-primary-container text-white rounded text-sm">Add</button>
          </div>
        </div>
      </div>
    </div>
  </div>;
}
