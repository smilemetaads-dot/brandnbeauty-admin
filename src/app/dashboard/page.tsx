"use client";
import { AdminShell } from "@/components/admin/AdminShell";
import { formatBdt,useLiveDashboard } from "@/features/dashboard/use-live-dashboard";
function DashboardContent(){
  const {data,owner,status,error,updatedAt,refresh,access}=useLiveDashboard();
  if(status!=="connected") return <section className="rounded-2xl bg-white p-6"><h1 className="text-xl font-semibold">Operations dashboard</h1><p role="status">{status==="loading"?"Loading live dashboard…":error||"Dashboard unavailable"}</p>{status==="error"&&<button onClick={refresh}>Retry</button>}</section>;
  const cards=[
    ["New orders",data.newOrders],["Packing queue",data.packingQueue],["Courier queue",data.courierQueue],["Delivered",data.deliveredOrders],
    ["Low stock",data.lowStockProducts],["Out of stock",data.outOfStockProducts],["Total products",data.totalProducts],["Orders today",owner.today.orders],
    ...(access.financeView?[["Confirmed sales today",formatBdt(owner.today.confirmed_sales)],["Collected today",formatBdt(owner.today.collected_revenue)],["COD due",formatBdt(data.codDue)],["COD mismatch",data.codMismatchCount],["Estimated contribution",formatBdt(owner.today.contribution_profit)]]:[])
  ];
  return <div className="space-y-5"><section className="flex items-center justify-between"><div><h1 className="text-2xl font-bold">Operations dashboard</h1><p className="text-sm text-slate-600">Live data · {updatedAt?.toLocaleString("en-BD",{timeZone:"Asia/Dhaka"})}</p></div><button onClick={refresh} className="rounded-xl border bg-white px-4 py-2">Refresh</button></section>
  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label,value])=><article key={label} className="rounded-xl border bg-white p-4"><h2 className="text-sm text-slate-600">{label}</h2><p className="mt-2 text-xl font-bold">{value}</p></article>)}</div>
  {!access.financeView&&<p className="text-sm text-slate-600">Financial metrics are restricted to finance-authorized accounts.</p>}
  <section className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Operational priorities</h2>{owner.priorities.length?owner.priorities.map(p=><p key={p.key} className="py-2">{p.label}: {p.count}</p>):<p>No recorded priority exceptions.</p>}</section>
  <section className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Order pipeline</h2><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(owner.pipeline).map(([label,value])=><div key={label}>{label.replaceAll("_"," ")}: {value}</div>)}</div></section>
  {access.ordersView&&access.financeView&&<section className="rounded-xl border bg-white p-4"><h2 className="font-semibold">Recent orders</h2>{owner.recent_orders.map(o=><div key={o.id} className="flex justify-between border-b py-2"><span>{o.order_number} · {o.status}</span><span>{formatBdt(o.total)}</span></div>)}</section>}</div>;
}
export default function DashboardPage(){return <AdminShell><DashboardContent/></AdminShell>}
