"use client";
import { useState } from "react";
import { chat, fakeStream } from "@/lib/gemini";
import { toolDeclarations, executeTool } from "@/lib/tools";
type Msg = { role:"user"|"model"; text:string };
export default function AgentClient(){
  const [msgs,setMsgs]=useState<Msg[]>([{role:"model",text:"Hi Julian — ask about calendar, notes, or finance. I can call tools."}]);
  const [input,setInput]=useState("");
  const [busy,setBusy]=useState(false);
  const send=async()=>{
    if(!input.trim()||busy) return;
    const user:Msg={role:"user",text:input}; setMsgs(m=>[...m,user]); setInput(""); setBusy(true);
    try{
      const {text,functionCalls}=await chat([...msgs,user].map(m=>({role:m.role,text:m.text})),{tools: toolDeclarations as any});
      let final=text;
      if(functionCalls.length){
        const results=[] as string[];
        for(const fc of functionCalls){ const r=await executeTool(fc.name,fc.args); results.push(`${fc.name}: ${JSON.stringify(r).slice(0,300)}`); }
        const follow=await chat([...msgs,user,{role:"model",text:`Tool outputs:\n${results.join("\n")}` } as any].map(m=>({role:m.role as any,text:m.text})),{});
        final = follow.text || final;
      }
      let streamed=""; setMsgs(m=>[...m,{role:"model",text:""}]);
      fakeStream(final, (c)=> setMsgs(m=>{ const copy=[...m]; copy[copy.length-1]={role:"model",text:c}; return copy; }));
      await new Promise(r=>setTimeout(r, final.length*14+50));
    }catch(e:any){ setMsgs(m=>[...m,{role:"model",text:`Error: ${e.message}`}]) } finally{ setBusy(false)}
  };
  return <div className="grid grid-cols-12 gap-gutter items-start">
    <div className="col-span-3 hidden lg:flex flex-col gap-space-md">
      <button className="w-full flex items-center justify-center gap-2 bg-primary-container text-white py-2.5 rounded shadow-sm"> <span className="material-symbols-outlined text-[18px]">add</span> New Inquiry</button>
      <div className="bg-surface-container-lowest rounded-lg p-4 shadow-sm text-sm text-foreground-muted">Recent Dialogues<br/><span className="text-secondary">• Tax, Study, Calendar</span></div>
    </div>
    <div className="col-span-12 lg:col-span-9 flex flex-col bg-surface-container-lowest rounded-xl shadow-md overflow-hidden">
      <div className="px-6 py-4 bg-surface-container-low border-b border-border"><h2 className="font-headline-sm text-secondary">Autonomous Agent</h2><p className="text-xs text-foreground-muted">Active Session • Tool-aware via Gemini</p></div>
      <div className="p-6 flex flex-col gap-4 overflow-auto max-h-[60vh]">
        {msgs.map((m,i)=> m.role==="user" ? (
          <div key={i} className="flex flex-col items-end ml-12"><div className="bg-primary-container text-white px-5 py-3 rounded-2xl rounded-tr-sm max-w-2xl text-sm">{m.text}</div></div>
        ):(
          <div key={i} className="flex gap-3 max-w-3xl"><div className="w-8 h-8 rounded-full bg-secondary-container flex items-center justify-center shrink-0"><span className="material-symbols-outlined text-[16px]">smart_toy</span></div><div className="bg-surface-container-low rounded-2xl rounded-tl-sm p-4 text-sm whitespace-pre-wrap">{m.text}</div></div>
        ))}
        {busy && <span className="text-sm text-foreground-muted">Thinking…</span>}
      </div>
      <div className="p-4 bg-surface-container-low/70 border-t border-border flex flex-col gap-2">
        <div className="bg-white rounded-lg p-2 flex flex-col gap-2">
          <textarea value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&& !e.shiftKey){e.preventDefault(); send();}}} placeholder="Ask BaseCamp or delegate a task..." rows={2} className="w-full resize-none outline-none text-sm px-2"></textarea>
          <div className="flex justify-end"><button onClick={send} disabled={busy} className="bg-primary-container text-white px-4 py-1.5 rounded text-sm flex items-center gap-1">Send <span className="material-symbols-outlined text-[14px]">arrow_upward</span></button></div>
        </div>
        <span className="text-[11px] text-foreground-muted">Press Enter to send</span>
      </div>
    </div>
  </div>;
}
