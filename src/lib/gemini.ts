const KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
const MODEL = "gemini-1.5-flash";
export async function generate(prompt: string, tools?: any[]) {
  if (!KEY) return `[MOCK] ${prompt.slice(0,120)} — set NEXT_PUBLIC_GEMINI_API_KEY for live calls`;
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${KEY}`,{
    method:"POST", headers:{"Content-Type":"application/json"},
    body: JSON.stringify({ contents:[{parts:[{text:prompt}]}], tools: tools ? [{functionDeclarations: tools}] : undefined })
  });
  const j=await res.json(); return j.candidates?.[0]?.content?.parts?.[0]?.text ?? JSON.stringify(j);
}
export function fakeStream(text:string, cb:(c:string)=>void, ms=12){
  let i=0; const id=setInterval(()=>{ cb(text.slice(0,++i)); if(i>=text.length) clearInterval(id); }, ms);
}
