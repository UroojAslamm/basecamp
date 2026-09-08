const KEY = process.env.NEXT_PUBLIC_ASSEMBLYAI_API_KEY;
export async function transcribeAudio(file: Blob): Promise<string> {
  if (!KEY) return "[MOCK TRANSCRIPT] No API key — returning placeholder transcript for demo.";
  const up = await fetch("https://api.assemblyai.com/v2/upload",{method:"POST", headers:{authorization: KEY}, body: file});
  const {upload_url} = await up.json();
  const tr = await fetch("https://api.assemblyai.com/v2/transcript",{method:"POST", headers:{authorization: KEY, "content-type":"application/json"}, body: JSON.stringify({audio_url: upload_url})});
  const {id} = await tr.json();
  for(let i=0;i<30;i++){ await new Promise(r=>setTimeout(r,2000)); const s=await fetch(`https://api.assemblyai.com/v2/transcript/${id}`,{headers:{authorization: KEY}}).then(r=>r.json()); if(s.status==="completed") return s.text; if(s.status==="error") throw new Error(s.error); }
  throw new Error("Transcription timeout");
}
