"use client";
import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {AdminShell} from "@/components/admin/AdminShell";
import {adminAuthHeaders} from "@/lib/admin-auth";
import {bnbApiUrl} from "@/lib/bnb-api";
import {financeMoney as money} from "./finance-evidence";
type Check={key:string;label:string;count:number;severity:"blocker"|"warning"|"info"};
type Snapshot={evidence_version?:number;delivered_revenue:number|null;direct_costs:number|null;confirmed_direct_costs:number;partial_recorded_direct_costs:number;recorded_settled_cod:number;verified_settled_cod:number;verified_posted_cod:number;advertising_spend:number|null;recorded_bdt_ad_spend:number|null;ledger_inflow:number;ledger_outflow:number};
type Data={success:boolean;message?:string;period:{from:string;to:string;status:string;closed_at?:string|null;reopened_at?:string|null;evidence_verified:boolean};can_close:boolean;blocker_count:number;checks:Check[];snapshot:Snapshot};
const API=bnbApiUrl("manage_finance_close.php"),today=new Date(),month=`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}`;
export function financeMonthDates(value:string){
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(value))return null;
  const [y,m]=value.split("-").map(Number);
  return {from:`${value}-01`,to:`${value}-${String(new Date(Date.UTC(y,m,0)).getUTCDate()).padStart(2,"0")}`};
}
export function FinanceClosePage(){
 const[selected,setSelected]=useState(month),[data,setData]=useState<Data|null>(null),[message,setMessage]=useState(""),[saving,setSaving]=useState(false),[loading,setLoading]=useState(true);
 const sequence=useRef(0);
 const load=useCallback(async(signal?:AbortSignal,value=selected)=>{
   const seq=++sequence.current,d=financeMonthDates(value);setData(null);setLoading(true);setMessage("");
   if(!d){setMessage("Select a valid calendar month.");setLoading(false);return;}
   try{const r=await fetch(`${API}?from=${d.from}&to=${d.to}`,{cache:"no-store",headers:adminAuthHeaders(),signal}),p=await r.json() as Data;
     if(!r.ok||!p.success||p.period.from!==d.from||p.period.to!==d.to||p.snapshot?.evidence_version!==1)throw new Error(p.message||"Verified month-close evidence unavailable; use the paired backend.");
     if(!signal?.aborted&&seq===sequence.current)setData(p);
   }catch(e){if(!signal?.aborted&&seq===sequence.current)setMessage(e instanceof Error?e.message:"Close workspace unavailable.");}
   finally{if(!signal?.aborted&&seq===sequence.current)setLoading(false);}
 },[selected]);
 useEffect(()=>{const c=new AbortController();void load(c.signal);return()=>c.abort();},[load]);
 async function act(e:FormEvent<HTMLFormElement>,action:"close"|"reopen"){
   e.preventDefault();const d=financeMonthDates(selected);
   if(!d||!data||loading||saving||data.period.from!==d.from||data.period.to!==d.to||action==="close"&&!data.can_close)return;
   const form=e.currentTarget,f=new FormData(form);setSaving(true);setMessage("");
   try{const r=await fetch(API,{method:"POST",headers:adminAuthHeaders({"Content-Type":"application/json"}),body:JSON.stringify({action,from:d.from,to:d.to,note:f.get("note")})}),p=await r.json();
     if(!r.ok||!p.success)throw new Error(p.message||"Finance action failed.");
     form.reset();await load();setMessage(p.message);
   }catch(x){setMessage(x instanceof Error?x.message:"Action failed.");}
   finally{setSaving(false);}
 }
 const closed=data?.period.status==="closed",verified=closed&&data.period.evidence_verified===true,s=data?.snapshot;
 return <AdminShell><div className="space-y-6">
  <section className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#5E7F85]">Finance</p><div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="text-2xl font-bold">Month-End Close</h1><p className="mt-2 text-sm text-slate-500">Close only when verified historical costs, courier settlement and actual linked cash evidence are complete. Existing verified snapshots remain unchanged until an explicit reopen.</p></div><label className="text-sm font-semibold">Period<input disabled={saving} className="mt-2 block rounded-xl border border-slate-300 bg-white px-4 py-3" onChange={e=>{++sequence.current;setData(null);setLoading(true);setSelected(e.target.value);}} type="month" value={selected}/></label></div></section>
  {message?<div className="rounded-2xl border bg-white px-5 py-4 text-sm font-semibold">{message}</div>:null}
  {closed&&!verified?<div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm font-bold text-amber-900">Legacy closed period: locked, but not verified from current evidence. Reopen explicitly and review all blocking evidence before re-closing. The figures below are a current review, not the legacy snapshot.</div>:null}
  {verified?<p className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">Verified closed snapshot captured {data?.period.closed_at??"date unavailable"}. Shown figures are preserved close evidence, not a live bank statement.</p>:null}
  <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{[
   ["Delivered Revenue",s?.delivered_revenue],["Actual Historical Direct Costs",s?.direct_costs],["Recorded Settled COD",s?.recorded_settled_cod],["Verified Settled COD",s?.verified_settled_cod],["Verified COD Posted to Ledger",s?.verified_posted_cod],["BDT Advertising Spend (verified source)",s?.advertising_spend],["Recorded Ledger Inflow",s?.ledger_inflow],["Recorded Ledger Outflow",s?.ledger_outflow],
  ].map(([label,v])=><div key={String(label)} className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm"><div className="text-sm text-slate-500">{label}</div><div className="mt-2 text-2xl font-black">{money(v)}</div></div>)}</section>
  <p className="text-xs text-slate-500">Order costs and delivered revenue use orders created during the selected period. COD checks include those orders and settlement/ledger activity in the period; recorded settlement is not cash. Missing or foreign-currency evidence is not treated as zero.</p>
  <section className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]"><div className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-xl font-bold">Close Checklist</h2><span className={`rounded-full px-3 py-1 text-xs font-black uppercase ${verified?"bg-emerald-50 text-emerald-700":data?.can_close?"bg-emerald-50 text-emerald-700":"bg-amber-50 text-amber-800"}`}>{loading?"Checking":verified?"Verified closed":closed?"Legacy locked":data?.can_close?"Ready":"Action needed"}</span></div><div className="mt-5 space-y-3">{data?.checks.map(c=><div className={`flex items-center justify-between rounded-2xl border p-4 ${c.count===0?"border-emerald-200 bg-emerald-50":c.severity==="blocker"?"border-rose-200 bg-rose-50":"border-amber-200 bg-amber-50"}`} key={c.key}><div><div className="text-sm font-bold">{c.label}</div><div className="mt-1 text-xs uppercase tracking-wide text-slate-500">{c.severity}</div></div><div className="text-xl font-black">{c.count}</div></div>)}</div></div>
  <form className="rounded-[1.5rem] border border-slate-200 bg-white p-5 shadow-sm" onSubmit={e=>act(e,closed?"reopen":"close")}><h2 className="text-xl font-bold">{closed?"Reopen Period":"Close Period"}</h2><p className="mt-2 text-sm leading-6 text-slate-500">{closed?"Reopen only for an audited correction; review and verify evidence before closing again.":"Closing preserves the verified snapshot and blocks finance postings inside the period."}</p><label className="mt-5 block text-sm font-semibold">{closed?"Reopen reason":"Close note"}<textarea disabled={loading||saving||!data} className="mt-2 min-h-28 w-full rounded-xl border border-slate-300 p-3" name="note" required={closed}/></label><button disabled={saving||loading||!data||(!closed&&!data.can_close)} className={`mt-5 w-full rounded-xl px-4 py-3 text-sm font-bold text-white disabled:bg-slate-300 ${closed?"bg-amber-700":"bg-[#5E7F85]"}`}>{saving?"Processing...":closed?"Reopen Period":"Close & Protect Period"}</button>{!closed&&data&&!data.can_close?<p className="mt-3 text-xs font-semibold text-rose-700">Resolve {data.blocker_count} blocking item(s) before closing.</p>:null}</form></section>
 </div></AdminShell>;
}
