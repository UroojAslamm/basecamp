"use client";
import { createContext, useContext, useState, useCallback } from "react";
const Ctx = createContext<(m:string,t?: "error"|"success")=>void>(()=>{});
export function useToast(){ return useContext(Ctx); }
export function ToastProvider({children}:{children:React.ReactNode}){
  const [toasts,setToasts]=useState<{id:number;msg:string;t:string}[]>([]);
  const push=useCallback((msg:string,t="success")=>{ const id=Date.now(); setToasts(s=>[...s,{id,msg,t}]); setTimeout(()=>setToasts(s=>s.filter(x=>x.id!==id)),3000); },[]);
  return <Ctx.Provider value={push}><>{children}<div className="fixed bottom-4 right-4 flex flex-col gap-2 z-50">{toasts.map(x=><div key={x.id} className={`px-4 py-2 rounded-[2px] shadow text-white text-sm ${x.t==="error"?"bg-tertiary":"bg-secondary"}`}>{x.msg}</div>)}</div></></Ctx.Provider>;
}
