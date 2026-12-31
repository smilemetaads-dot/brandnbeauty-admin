import "server-only";
const STAGE="https://fair-lavenderblush-gazelle-39.hostingersite.com";
const PREFIX="/api/commerce-stage/php/";
const getOnly=new Set(["get_store_products.php","get_store_product.php","get_product_details.php","get_categories.php","get_brands.php","get_collection.php","get_collections.php","get_homepage_layout.php","get_header_navigation.php","get_footer_layout.php","get_offers_deals.php","get_reviews.php","get_reviews_results.php","get_settings.php"]);
const adminGet=new Set(["get_admin_permissions.php","get_dashboard_data.php","get_all_orders.php","get_order_details.php","manage_orders.php","manage_packing_sessions.php","manage_courier_booking.php","manage_dispatch_control.php","manage_delivery_monitoring.php","manage_return_receiving.php","get_logistics_meta.php","manage_finance_reconciliation.php","manage_cash_ledger.php","manage_order_profitability.php","manage_profit_loss.php","manage_finance_close.php","get_finance_control.php","manage_roles_permissions.php"]);
const ADMIN=true;
function denied(status=403){return Response.json({success:false,message:"Private commerce QA route unavailable"},{status,headers:{"Cache-Control":"no-store"}});}
function stageCredentials(){
 const username=process.env.BNB_COMMERCE_STAGE_BASIC_USERNAME||"",password=process.env.BNB_COMMERCE_STAGE_BASIC_PASSWORD||"";
 if(process.env.VERCEL_ENV!=="preview"||process.env.BNB_COMMERCE_STAGE_MODE!=="1"||!username||!password||username.includes(":"))return null;
 return "Basic "+Buffer.from(username+":"+password,"utf8").toString("base64");
}
export async function commerceStageFetch(input:string,init:RequestInit={}):Promise<Response>{
 const auth=stageCredentials();if(!auth)return denied(503);
 if(!input.startsWith(PREFIX)||input.length>2400)return denied();
 const raw=input.slice(PREFIX.length),q=raw.indexOf("?"),endpoint=q<0?raw:raw.slice(0,q),search=q<0?"":raw.slice(q);
 if(!/^[a-z_]+\.php$/.test(endpoint))return denied();
 const method=(init.method||"GET").toUpperCase();
 if(method==="GET"&&!(getOnly.has(endpoint)||(ADMIN&&adminGet.has(endpoint))))return denied();
 if(method!=="GET"&&!(method==="POST"&&(ADMIN?endpoint==="auth.php":endpoint==="place_order.php"||endpoint==="get_product_recommendations.php")))return denied();
 if(!ADMIN&&new URLSearchParams(search).has("include_inactive"))return denied();
 let body: string|undefined;
 if(method==="POST"){
  if(typeof init.body!=="string"||init.body.length>65536)return denied(413);
  try{
   const v=JSON.parse(init.body);
   if(!ADMIN&&endpoint==="place_order.php"&&v.quote_only!==true)return denied(403);
   if(ADMIN&&v.action!=="admin_login")return denied();
   body=init.body;
  }catch{return denied(400);}
 }
 const head=new Headers(init.headers);
 const token=head.get("x-admin-token")||(head.get("authorization")||"").replace(/^Bearer\s+/i,"");
 const headers=new Headers({"Authorization":auth,"Accept":"application/json","Cache-Control":"no-store"});
 if(method==="POST")headers.set("Content-Type","application/json");
 if(ADMIN&&token&&/^[a-f0-9]{64}$/i.test(token))headers.set("X-Admin-Token",token);
 try{
  const res=await fetch(STAGE+"/php/"+endpoint+search,{method,headers,body,cache:"no-store",redirect:"manual",signal:AbortSignal.timeout(15000)});
  if(res.status>=300&&res.status<400||!res.headers.get("content-type")?.includes("application/json"))return denied(502);
  return new Response(await res.text(),{status:res.status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store, private","X-Robots-Tag":"noindex, nofollow","X-Content-Type-Options":"nosniff"}});
 }catch{return denied(502);}
}
