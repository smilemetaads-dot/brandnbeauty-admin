import {redirect} from "next/navigation";
import {adminNavGroups} from "@/config/adminNav";
const aliases:Record<string,string>={"Customer Profile":"/customers/profile","Checkout & Shipping Rules":"/checkout-rules","Invoice & Thank You Settings":"/invoice-settings","Finance Reconciliation":"/finance/reconciliation","AI Skin Test & Consultation":"/skin-analysis","Returns & Exchanges":"/returns/receiving","Marketing Performance":"/growth/marketing-performance","Meta Ads":"/growth/meta-ads"};
export default async function Home({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  const requested=(await searchParams).page;
  if(typeof requested==="string"){
    const link=adminNavGroups.flatMap(g=>g.items).find(i=>i.label===requested);
    const alias=Object.prototype.hasOwnProperty.call(aliases,requested)?aliases[requested]:undefined;
    if(link||alias) redirect(link?.href||alias!);
  }
  redirect("/dashboard");
}
