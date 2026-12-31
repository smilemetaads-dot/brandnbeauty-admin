"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import {adminAuthHeaders} from "@/lib/admin-auth";
import {COURIER_BOOKING_ENDPOINT} from "@/features/logistics/logistics-client";

type Shipment={id:string|number;order_id:string|number;provider:string;booking_status:string;consignment_id:string|null;tracking_code:string|null;carrier_verification:string;cod_amount:string|number;expected_amount:string|number|null;collected_amount:string|number|null;settled_amount:string|number|null;cod_status:string|null};
type Result={success:boolean;message?:string;shipments:Shipment[];pagination:{page:number;page_size:number;total:number;total_pages:number;has_previous:boolean;has_next:boolean};total_shipments:number;providers:string[];status_counts:{booking_status:string;count:string|number}[]};
const display=(v:unknown)=>v===null||v===undefined||v===""?"Not recorded":String(v);
export function ShipmentRegister(){
 const [data,setData]=useState<Result|null>(null),[page,setPage]=useState(1),[provider,setProvider]=useState(""),[status,setStatus]=useState(""),[query,setQuery]=useState(""),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const sequence=useRef(0);
 const refresh=useCallback(async(signal?:AbortSignal)=>{
   const seq=++sequence.current;setLoading(true);setError("");
   try{
     const params=new URLSearchParams({page:String(page),page_size:"50",provider,status});
     const response=await fetch(COURIER_BOOKING_ENDPOINT+"?"+params,{cache:"no-store",headers:adminAuthHeaders(query?{"X-Order-Search":encodeURIComponent(query)}:{}),signal});
     const next=await response.json() as Result;
     if(!response.ok||!next.success||!next.pagination||!Array.isArray(next.shipments)||!Array.isArray(next.providers)||!Array.isArray(next.status_counts))throw new Error(next.message||"Shipment register unavailable; paired backend required.");
     if(!signal?.aborted&&seq===sequence.current)setData(next);
   }catch(e){if(!signal?.aborted&&seq===sequence.current){setData(null);setError(e instanceof Error?e.message:"Shipment register unavailable.");}}
   finally{if(!signal?.aborted&&seq===sequence.current)setLoading(false);}
 },[page,provider,status,query]);
 useEffect(()=>{const controller=new AbortController();const timer=window.setTimeout(()=>void refresh(controller.signal),200);return()=>{window.clearTimeout(timer);controller.abort();};},[refresh]);
 function change(p:number,partner:string,st:string,q:string){if(p===page&&partner===provider&&st===status&&q===query)return;++sequence.current;setPage(p);setProvider(partner);setStatus(st);setQuery(q);setLoading(true);}
 return <section className="space-y-4 rounded-[1.5rem] border border-slate-200 bg-white p-5">
   <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-bold">Shipment register</h2><p className="text-sm text-slate-500">Complete saved carrier references and recorded COD ledger evidence. Manual references do not prove external acceptance.</p></div><button disabled={loading} className="rounded-xl border px-3 py-2 text-sm" onClick={()=>void refresh()}>Refresh register</button></div>
   <div className="text-sm font-semibold">{data&&!loading?data.total_shipments:"—"} total saved shipments</div>
   <div className="flex flex-wrap gap-2 text-xs">{data?.status_counts.map(s=><span key={s.booking_status} className="rounded-lg border p-2">{s.booking_status}: {s.count}</span>)}</div>
   <div className="flex flex-wrap gap-2 text-sm">
     <input aria-label="Search shipment" placeholder="Order ID or tracking reference" value={query} onChange={e=>change(1,provider,status,e.target.value)} className="rounded-xl border px-3 py-2"/>
     <select aria-label="Courier provider" value={provider} onChange={e=>change(1,e.target.value,status,query)} className="rounded-xl border px-3 py-2"><option value="">All providers</option>{data?.providers.map(p=><option key={p}>{p}</option>)}</select>
     <select aria-label="Booking status" value={status} onChange={e=>change(1,provider,e.target.value,query)} className="rounded-xl border px-3 py-2"><option value="">All booking statuses</option>{data?.status_counts.map(s=><option key={s.booking_status}>{s.booking_status}</option>)}</select>
   </div>
   <div className="flex flex-wrap items-center gap-3 text-sm">
     <button disabled={loading||!data?.pagination.has_previous} onClick={()=>change((data?.pagination.page??1)-1,provider,status,query)}>Previous</button>
     <span>{loading?"Loading…":data?`${data.pagination.total} matches · page ${data.pagination.page}/${data.pagination.total_pages}`:"Unavailable"}</span>
     <button disabled={loading||!data?.pagination.has_next} onClick={()=>change((data?.pagination.page??1)+1,provider,status,query)}>Next</button>
   </div>
   {error?<p className="text-sm text-rose-700">{error}</p>:null}
   {!loading&&data?<div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead><tr>{["Order","Provider","Reference","Booking status","Evidence","COD expected","Collected","Settled","COD status"].map(v=><th className="border-b p-2" key={v}>{v}</th>)}</tr></thead><tbody>{data.shipments.map(s=><tr className="border-b" key={String(s.id)}><td className="p-2">#{s.order_id}</td><td className="p-2">{s.provider}</td><td className="p-2">{display(s.consignment_id||s.tracking_code)}</td><td className="p-2">{display(s.booking_status)}</td><td className="p-2">{s.carrier_verification==="manual_reference_only"?"Manual reference only":"Missing reference"}</td><td className="p-2">{display(s.expected_amount)}</td><td className="p-2">{display(s.collected_amount)}</td><td className="p-2">{display(s.settled_amount)}</td><td className="p-2">{display(s.cod_status)}</td></tr>)}</tbody></table>{data.shipments.length===0?<p className="p-4 text-sm text-slate-500">No matching shipments.</p>:null}</div>:null}
 </section>;
}
