import { NextRequest } from "next/server";
import { hasPreviewCookie } from "@/lib/commerce-preview-gate";
import { commerceStageFetch } from "@/lib/commerce-stage-server";
export const dynamic="force-dynamic";
export const runtime="nodejs";
async function handle(req:NextRequest){
 if(!await hasPreviewCookie(req))return Response.json({success:false},{status:401,headers:{"Cache-Control":"no-store"}});
 const method=req.method;
 const len=Number(req.headers.get("content-length")||0);if(len>65536)return new Response(null,{status:413});
 let body:string|undefined;
 if(method==="POST"){body=await req.text();if(body.length>65536)return new Response(null,{status:413});}
 return commerceStageFetch(req.nextUrl.pathname+req.nextUrl.search,{method,body,headers:req.headers});
}
export const GET=handle;
export const POST=handle;
