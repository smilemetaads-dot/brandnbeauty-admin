import { NextRequest, NextResponse } from "next/server";
const COOKIE="bnb_commerce_preview";
const enc=new TextEncoder();
const eq=(a:string,b:string)=>{let n=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)n|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return n===0;};
function credentials(){
 const u=process.env.BNB_COMMERCE_PREVIEW_USERNAME||"",p=process.env.BNB_COMMERCE_PREVIEW_PASSWORD||"";
 if(process.env.VERCEL_ENV!=="preview"||process.env.BNB_COMMERCE_STAGE_MODE!=="1"||!u||!/^[A-Za-z0-9_-]{3,80}$/.test(u)||p.length<20)return null;
 return {u,p};
}
async function sign(p:string,stamp:string) {
 const key=await crypto.subtle.importKey("raw",enc.encode(p),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,enc.encode("bnb-commerce-preview-v1:"+stamp))),b=>b.toString(16).padStart(2,"0")).join("");
}
export async function hasPreviewCookie(req:NextRequest) {
 const cred=credentials();if(!cred)return false;
 const value=req.cookies.get(COOKIE)?.value||"";
 const [stamp,mac,...rest]=value.split(".");
 if(rest.length||!/^\d{13}$/.test(stamp||"")||!/^\w{64}$/.test(mac||""))return false;
 const age=Date.now()-Number(stamp);return age>=0&&age<7200000&&eq(mac,await sign(cred.p,stamp));
}
export async function previewGate(req:NextRequest):Promise<{deny?:NextResponse,issue?:string}> {
 const c=credentials();if(!c)return {deny:new NextResponse("Private commerce preview unavailable",{status:503,headers:{"Cache-Control":"no-store"}})};
 if(await hasPreviewCookie(req))return {};
 const raw=req.headers.get("authorization")||"";
 if(raw.startsWith("Basic ")&&req.method==="GET"&&!req.nextUrl.pathname.startsWith("/api/")){
  try{if(eq(atob(raw.slice(6)),c.u+":"+c.p)){const stamp=String(Date.now());return {issue:stamp+"."+await sign(c.p,stamp)};}}catch{}
 }
 return {deny:new NextResponse("Private commerce preview requires authentication",{status:401,headers:{"WWW-Authenticate":'Basic realm="BrandnBeauty QA"',"Cache-Control":"no-store","X-Robots-Tag":"noindex, nofollow"}})};
}
export function applyPreviewCookie(res:NextResponse,issue?:string){
 if(issue)res.cookies.set(COOKIE,issue,{httpOnly:true,secure:true,sameSite:"strict",path:"/",maxAge:7200});
 return res;
}
