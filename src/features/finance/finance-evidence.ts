/** API evidence only; never coerce absent proof into an actual zero. */
export function evidenceAmount(value:unknown):number|null{
  if(value===null||value===undefined||value===""||typeof value==="boolean")return null;
  const amount=Number(value);return Number.isFinite(amount)?amount:null;
}
export function financeMoney(value:unknown):string{
  const amount=evidenceAmount(value);return amount===null?"Awaiting evidence":new Intl.NumberFormat("en-BD",{style:"currency",currency:"BDT",minimumFractionDigits:2,maximumFractionDigits:2}).format(amount);
}
const cents=(value:unknown)=>{const n=evidenceAmount(value);return n===null?null:Math.round(n*100)};
export function verifiedCod(row:{status?:string;settled_amount?:unknown;verified_settled_amount?:unknown;settlement_evidence_complete?:boolean}):boolean{
  const recorded=cents(row.settled_amount),verified=cents(row.verified_settled_amount);
  return row.status==="settled"&&row.settlement_evidence_complete===true&&recorded!==null&&recorded>0&&verified===recorded;
}
export function canPostCod(row:{status?:string;settled_amount?:unknown;verified_settled_amount?:unknown;settlement_evidence_complete?:boolean;cash_posted?:boolean;finance_transaction_id?:string|null;legacy_unposted_settlement?:boolean}):boolean{
  return verifiedCod(row)&&row.cash_posted===false&&!row.finance_transaction_id&&row.legacy_unposted_settlement===true;
}
export type LedgerSettlement={id:number;order_number:string;settled_amount:number;settlement_reference?:string|null;settlement_date?:string|null};
export function eligibleLedgerSettlements(summary:{settled_cod?:unknown;recorded_cod?:unknown;unverified_cod?:unknown;unposted_cod?:unknown}|null|undefined,rows:LedgerSettlement[]=[]):LedgerSettlement[]{
  if(!summary||[summary.settled_cod,summary.recorded_cod,summary.unverified_cod,summary.unposted_cod].some(v=>evidenceAmount(v)===null))return [];
  const eligible=rows.filter(r=>Number.isSafeInteger(Number(r.id))&&Number(r.id)>0&&(cents(r.settled_amount)??0)>0&&Boolean(r.settlement_reference?.trim())&&/^\d{4}-\d{2}-\d{2}$/.test(r.settlement_date??""));
  // The revised API supplies a complete verified-only list. Fail closed on contradictory payloads.
  if(new Set(eligible.map(r=>String(r.id))).size!==eligible.length||eligible.length!==rows.length||eligible.reduce((s,r)=>s+(cents(r.settled_amount)??0),0)!==cents(summary.unposted_cod))return [];
  return eligible;
}
export type ProfitEvidence={complete_orders:number;incomplete_orders:number;complete:boolean;expense_source_ready:boolean;ad_spend_source_ready:boolean};
export function actualProfitAmount(value:unknown,evidence:ProfitEvidence|null|undefined,operating=false):number|null{
  if(evidence?.complete!==true||evidence.incomplete_orders!==0)return null;
  if(operating&&(!evidence.expense_source_ready||!evidence.ad_spend_source_ready))return null;
  return evidenceAmount(value);
}
