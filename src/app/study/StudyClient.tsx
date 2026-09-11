"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getDB, getLectures } from "@/lib/db";
import { generate } from "@/lib/gemini";

export default function StudyClient() {
  const [db, setDb] = useState<any>(()=>({ courses:[], lectures:[] }));
  const [sel, setSel] = useState<string>("");
  const [mounted,setMounted]=useState(false);
  const [tab, setTab] = useState<"transcript"|"notes"|"questions">("questions");
  const [qa, setQa] = useState("");
  const [qaAns, setQaAns] = useState("");
  const [genModal,setGenModal]=useState(false);
  const [genMsg,setGenMsg]=useState<{title:string,body:string}>({title:"",body:""});
  useEffect(()=>{
    let d=getDB();
    // cleanup placeholder lectures like "Lecture 9/10/2026" (keep Recorded Lectures)
    const cleaned = d.lectures.filter((l:any)=> /^Lecture 9\/\d+\/2026/.test(l.title) ? false : true);
    if(cleaned.length !== d.lectures.length){ d={...d, lectures: cleaned}; localStorage.setItem("basecamp:db", JSON.stringify(d)); }
    setDb(d); setSel(cleaned[0]?.id ?? d.lectures[0]?.id ?? ""); setMounted(true);
    const h=()=>setDb(getDB()); window.addEventListener("storage",h); return()=>window.removeEventListener("storage",h);
  },[]);
  const renameLecture=(id:string)=>{
    const lec=db.lectures.find((l:any)=>l.id===id); const n=prompt("Rename lecture:", lec?.title ?? ""); if(n===null) return; if(!n.trim()){ alert("Name required"); return; }
    const nd={...db, lectures: db.lectures.map((l:any)=> l.id===id ? {...l, title:n.trim()} : l)}; localStorage.setItem("basecamp:db", JSON.stringify(nd)); setDb(nd);
  };
  const deleteLecture=(id:string)=>{
    if(!confirm("Delete this lecture?")) return;
    const nd={...db, lectures: db.lectures.filter((l:any)=>l.id!==id)}; localStorage.setItem("basecamp:db", JSON.stringify(nd)); setDb(nd); if(sel===id) setSel(nd.lectures[0]?.id ?? "");
  };
  if(!mounted) return <div className="text-sm text-foreground-muted p-6">Loading study…</div>;

  const lec = db.lectures.find((l:any)=>l.id===sel);
  const ask = async()=>{
    if(!qa) return;
    const ctx = lec?.notes ?? "";
    const ans = await generate(`Context: ${ctx}\nQuestion: ${qa}\nAnswer concisely grounded in context.`);
    setQaAns(ans);
  };
  const genMore = async()=>{
    if(!lec) { setGenMsg({title:"Buddy record a lecture first 😛", body:"Buddy record a lecture first, and then ask me a question so i can help you out 😛"}); setGenModal(true); return; }
    const hasContent = (lec.notes && lec.notes.trim().length>20) || (lec.transcript && lec.transcript.trim().length>20);
    if(!hasContent){ setGenMsg({title:"Buddy record a lecture first 😛", body:"Buddy record a lecture first, and then ask me a question so i can help you out 😛"}); setGenModal(true); return; }
    // content exists but too thin to generate quality questions
    const thin = (lec.notes.trim().length < 80 && lec.transcript.trim().length < 80);
    if(thin){ setGenMsg({title:"Not enough to work with :(", body:"uhmmm, there isnt much information in the notes or lectures that i could use them to help you out with questions, yep kinda sad :("}); setGenModal(true); return; }
    try{
      const q = await generate(`From notes: ${lec.notes}\nGenerate 1 MCQ JSON with {question, options:[4], answer} about Raft.`);
      setQaAns(`Generated: ${q}`);
      setTab("questions");
    }catch(e:any){
      const m=e.message||""; const is429=/429|quota|RESOURCE_EXHAUSTED/i.test(m); const is503=/503|UNAVAILABLE|high demand/i.test(m);
      if(is503) setGenMsg({title:"OOPS, TRY AGAIN AFTER SOME TIME", body:"This model is currently experiencing high demand. Please try again later."});
      else if(is429) setGenMsg({title:"Whoa, slow down! 🐢", body:"Gemini free tier quota hit (20 requests/day). Try again in a minute."});
      else setGenMsg({title:"Oops", body:m});
      setGenModal(true);
    }
  };

  return (
    <div className="grid grid-cols-10 gap-0 -mx-gutter -my-space-xl min-h-[calc(100vh-4rem)]">
      <aside className="col-span-3 bg-surface-container-high/60 border-r border-border p-5 flex flex-col justify-between">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between pb-4 border-b border-border/70"><span className="font-headline-md text-[22px]">My Courses</span><Link href="/record" className="px-3 py-1.5 rounded-lg border bg-surface-container-lowest text-sm">+ Record</Link></div>
          {db.courses.map((c:any)=>(
            <div key={c.id} className="rounded-lg bg-surface-container-lowest/70 border p-2">
              <div className="font-semibold text-sm">{c.code}: {c.name}</div>
              {getLectures(c.id).map((l:any)=>(
                <div key={l.id} className={`flex items-center gap-1 mt-1 rounded ${sel===l.id?"bg-surface-container border-l-2 border-primary":""}`}>
                  <button onClick={()=>setSel(l.id)} className="flex-1 text-left p-2 hover:bg-surface-variant/60 rounded-l">{l.title}</button>
                  <button onClick={()=>renameLecture(l.id)} className="px-1 py-1 text-xs text-foreground-muted hover:text-primary" title="Rename"><span className="material-symbols-outlined text-[16px]">edit</span></button>
                  <button onClick={()=>deleteLecture(l.id)} className="px-1 py-1 text-xs text-red-400 hover:text-red-600" title="Delete"><span className="material-symbols-outlined text-[16px]">delete</span></button>
                </div>
              ))}
              {getLectures(c.id).length===0 && <div className="text-xs text-foreground-muted p-2">No lectures yet — <Link href="/record" className="text-primary underline">Record one</Link></div>}
            </div>
          ))}
        </div>
      </aside>
      <section className="col-span-7 p-6 flex flex-col gap-6 bg-background">
        {!lec ? <div className="text-foreground-muted">Select a lecture</div> : <>
          <h1 className="font-headline-lg text-[26px]">{lec.title}</h1>
          <div className="flex gap-2">
            {(["transcript","notes","questions"] as const).map(t=> <button key={t} onClick={()=>setTab(t)} className={`px-3.5 py-2 rounded-lg text-[15px] ${tab===t?"bg-primary-container text-white":"bg-surface-variant/40"}`}>{t}</button>)}
          </div>
          {tab==="transcript" && <pre className="whitespace-pre-wrap bg-surface-container-lowest border rounded p-4 text-sm">{lec.transcript}</pre>}
          {tab==="notes" && <div className="bg-surface-container-lowest border rounded p-4 text-sm whitespace-pre-wrap">{lec.notes}</div>}
          {tab==="questions" && <div className="flex flex-col gap-4">
            {(lec.questions as any[]).map((q:any,i)=><div key={i} className="border rounded p-4 bg-surface-container-lowest"><div className="font-medium">{q.question}</div><div className="text-xs text-foreground-muted mt-1">Answer: {q.answer}</div></div>)}
            <button onClick={genMore} className="py-3 px-6 rounded-lg bg-primary-container text-white shadow-sm hover:brightness-110 flex items-center justify-center gap-2 font-medium"><span className="material-symbols-outlined text-[18px]">auto_awesome</span> Generate More Practice Questions</button>
            {genModal && (
              <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={()=>setGenModal(false)}>
                <div className="bg-white rounded-xl p-6 shadow-lg max-w-sm w-full mx-4 text-center flex flex-col gap-3" onClick={e=>e.stopPropagation()}>
                  <p className="font-headline-sm text-secondary">{genMsg.title || "Feature coming soon :D"}</p>
                  <p className="text-sm text-foreground-muted">{genMsg.body || "AI-generated practice questions will be available soon."}</p>
                  <button onClick={()=>setGenModal(false)} className="px-4 py-2 rounded bg-primary-container text-white text-sm">Close</button>
                </div>
              </div>
            )}
            <div className="border rounded p-4 bg-surface-container-low flex flex-col gap-2">
              <div className="font-label-md">Ask about this lecture</div>
              <div className="flex gap-2"><input value={qa} onChange={e=>setQa(e.target.value)} placeholder="e.g. How does Raft commit?" className="flex-1 border rounded px-3 py-2"/><button onClick={ask} className="px-4 py-2 bg-primary-container rounded">Ask</button></div>
              {qaAns && <div className="bg-surface-container-lowest p-3 rounded text-sm whitespace-pre-wrap">{qaAns}</div>}
            </div>
          </div>}
        </>}
      </section>
    </div>
  );
}
