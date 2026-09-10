"use client";
import { useState } from "react";
import { chat, fakeStream } from "@/lib/gemini";
import { toolDeclarations, executeTool } from "@/lib/tools";
import { getDB } from "@/lib/db";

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
        // second turn grounding
        const follow=await chat([...msgs,user,{role:"model",text:`Tool outputs:\n${results.join("\n")}` } as any].map(m=>({role:m.role as any,text:m.text})),{});
        final = follow.text || final;
      }
      // fake stream
      let streamed=""; setMsgs(m=>[...m,{role:"model",text:""}]);
      fakeStream(final, (c)=> setMsgs(m=>{ const copy=[...m]; copy[copy.length-1]={role:"model",text:c}; return copy; }));
      // wait
      await new Promise(r=>setTimeout(r, final.length*14+50));
    }catch(e:any){ setMsgs(m=>[...m,{role:"model",text:`Error: ${e.message}`}]) } finally{ setBusy(false)}
  };
  return <div className="flex flex-col gap-4 max-w-3xl">
    <div className="flex flex-col gap-3 max-h-[60vh] overflow-auto p-4 bg-surface-container-lowest border rounded">
      {msgs.map((m,i)=><div key={i} className={m.role==="user"?"self-end bg-primary-container text-white px-4 py-2 rounded-lg max-w-[80%]":"bg-surface-container px-4 py-2 rounded-lg max-w-[80%]"}>{m.text}</div>)}
      {busy && <span className="text-sm text-foreground-muted">Thinking…</span>}
    </div>
    <div className="flex gap-2"><input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask BaseCamp or delegate a task..." className="flex-1 border rounded px-3 py-2"/><button onClick={send} disabled={busy} className="px-4 py-2 bg-primary-container text-white rounded">Send</button></div>
    <div className="text-xs text-foreground-muted">Try: “When is my test?” or “Search notes for Raft” — tool-aware via Gemini.</div>
  </div>;
}
