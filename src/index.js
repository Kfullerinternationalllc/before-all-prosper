const PRODUCTS=[
{id:"black-panther",name:"Black Panther",price:500},
{id:"black-adam",name:"Black Adam",price:1000},
{id:"hawk",name:"Hawk",price:1500},
{id:"killmonger",name:"Killmonger",price:2500},
{id:"martin-lawerence",name:"Martin Lawerence",price:5000}
];
const CITIES=["Little Rock","North Little Rock"];
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"content-type":"application/json; charset=utf-8","cache-control":"no-store"}});
const same=(a,b)=>{if(typeof a!=="string"||typeof b!=="string"||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0};
async function validLocalZip(city,zip){
 const response=await fetch("https://api.zippopotam.us/us/"+encodeURIComponent(zip));
 if(!response.ok)return false;
 const data=await response.json();
 return data["state abbreviation"]==="AR" && Array.isArray(data.places) && data.places.some(p=>{
  const place=String(p["place name"]||"").trim().toLowerCase();
  return place===city.toLowerCase();
 });
}
async function createCashOrder(request,env){
 if(!env.DB)return json({error:"Orders are temporarily unavailable. Please try again shortly."},503);
 let body;try{body=await request.json()}catch{return json({error:"Invalid request."},400)}
 const email=String(body.email||"").trim(),name=String(body.name||"").trim(),phone=String(body.phone||"").trim();
 const address=String(body.address||"").trim(),city=String(body.city||"").trim(),state=String(body.state||"").trim().toUpperCase(),zip=String(body.postalCode||"").trim();
 const requestId=String(body.requestId||"").toLowerCase();
 if(!/^\S+@\S+\.\S+$/.test(email))return json({error:"Enter a valid email."},400);
 if(name.length<2||name.length>100)return json({error:"Enter your full name."},400);
 if(phone.replace(/\D/g,"").length<10||phone.replace(/\D/g,"").length>15)return json({error:"Enter a valid phone number."},400);
 if(address.length<5||address.length>160)return json({error:"Enter a complete street delivery address."},400);
 if(!CITIES.includes(city)||state!=="AR"||!/^\d{5}$/.test(zip))return json({error:"Delivery is available only at verified addresses in Little Rock and North Little Rock, Arkansas."},400);
 if(!/^[0-9a-f-]{36}$/.test(requestId))return json({error:"Refresh your bag and try again."},400);
 if(!await validLocalZip(city,zip))return json({error:"That ZIP code does not match the selected delivery city. Please check the address."},400);
 if(!Array.isArray(body.items)||!body.items.length||body.items.length>PRODUCTS.length)return json({error:"Your bag is empty or invalid."},400);
 const items=[],seen=new Set();
 for(const row of body.items){const p=PRODUCTS.find(x=>x.id===row.productId),q=Number(row.quantity);if(!p||seen.has(p.id)||!Number.isInteger(q)||q<1||q>20)return json({error:"Invalid item or quantity. Maximum 20 of each figure per order."},400);seen.add(p.id);items.push({...p,quantity:q})}
 const subtotal=items.reduce((n,p)=>n+p.price*p.quantity,0),delivery=subtotal>=7500?0:500,total=subtotal+delivery;
 const existing=await env.DB.prepare("SELECT total_cents,email FROM orders WHERE id=?").bind(requestId).first();
 if(existing){if(existing.email!==email||existing.total_cents!==total)return json({error:"This order request has already been used. Refresh your bag and try again."},409);return json({orderNumber:requestId.slice(0,8).toUpperCase(),totalCents:total,deliveryCents:delivery,paymentMethod:"cash_on_delivery"})}
 const addressData={line1:address,city,state,postal_code:zip,country:"US"};
 await env.DB.prepare("INSERT INTO orders (id,email,requested_city,subtotal_cents,delivery_cents,total_cents,payment_status,fulfillment_status,customer_name,customer_phone,shipping_address_json) VALUES (?,?,?,?,?,?,'cash_due','unfulfilled',?,?,?)")
  .bind(requestId,email,city,subtotal,delivery,total,name,phone,JSON.stringify(addressData)).run();
 await env.DB.batch(items.map(p=>env.DB.prepare("INSERT INTO order_items (order_id,product_id,product_name,unit_amount_cents,quantity) VALUES (?,?,?,?,?)").bind(requestId,p.id,p.name,p.price,p.quantity)));
 return json({orderNumber:requestId.slice(0,8).toUpperCase(),totalCents:total,deliveryCents:delivery,paymentMethod:"cash_on_delivery"},201);
}

const ADMIN_EMAIL="Kfullerinternational@gmail.com";
const b64url=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const fromB64url=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"=".repeat((4-s.length%4)%4)),c=>c.charCodeAt(0));
async function signSession(payload,password){const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(password),{name:"HMAC",hash:"SHA-256"},false,["sign"]);return b64url(await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(payload)))}
async function sessionValid(request,env){if(!env.ADMIN_PASSWORD)return false;const m=(request.headers.get("cookie")||"").match(/(?:^|; )bap_admin=([^;]+)/);if(!m)return false;const [payload,sig]=m[1].split(".");if(!payload||!sig)return false;let data;try{data=JSON.parse(new TextDecoder().decode(fromB64url(payload)))}catch{return false}if(data.email!==ADMIN_EMAIL||!Number.isFinite(data.exp)||data.exp<Date.now())return false;return same(sig,await signSession(payload,env.ADMIN_PASSWORD))}
async function admin(request,env,url){
 if(url.pathname==="/api/admin/login"&&request.method==="POST"){
  if(!env.ADMIN_PASSWORD)return json({error:"Administrator password is not configured yet."},503);
  let body;try{body=await request.json()}catch{return json({error:"Invalid sign-in details."},400)}
  if(!same(String(body.email||"").trim().toLowerCase(),ADMIN_EMAIL.toLowerCase())||!same(String(body.password||""),env.ADMIN_PASSWORD))return json({error:"Email or password is incorrect."},401);
  const payload=b64url(new TextEncoder().encode(JSON.stringify({email:ADMIN_EMAIL,exp:Date.now()+43200000})));
  const signature=await signSession(payload,env.ADMIN_PASSWORD);
  return json({success:true,email:ADMIN_EMAIL},200,{"set-cookie":"bap_admin="+payload+"."+signature+"; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=43200"});
 }
 if(url.pathname==="/api/admin/logout"&&request.method==="POST")return json({success:true},200,{"set-cookie":"bap_admin=; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=0"});
 if(!await sessionValid(request,env))return json({error:"Please sign in to continue."},401);
 if(url.pathname==="/api/admin/session"&&request.method==="GET")return json({email:ADMIN_EMAIL});
 if(url.pathname==="/api/admin/orders"&&request.method==="GET"){
  const r=await env.DB.prepare("SELECT id,email,requested_city,subtotal_cents,delivery_cents,total_cents,payment_status,fulfillment_status,customer_name,customer_phone,shipping_address_json,created_at FROM orders ORDER BY created_at DESC LIMIT 100").all();
  const orders=r.results||[];for(const o of orders){const it=await env.DB.prepare("SELECT product_name,unit_amount_cents,quantity FROM order_items WHERE order_id=?").bind(o.id).all();o.items=it.results||[]}return json(orders)
 }
 const match=url.pathname.match(/^\/api\/admin\/orders\/([0-9a-f-]{36})\/fulfillment$/i);
 if(request.method==="PATCH"&&match){let body;try{body=await request.json()}catch{return json({error:"Invalid request."},400)}const allowed=["unfulfilled","preparing","out_for_delivery","delivered"];if(!allowed.includes(body.status))return json({error:"Invalid status."},400);const r=await env.DB.prepare("UPDATE orders SET fulfillment_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND payment_status IN ('paid','cash_due')").bind(body.status,match[1]).run();return json({success:r.meta.changes>0})}
 return json({error:"Not found"},404);
}
export default {async fetch(request,env){const url=new URL(request.url);
 if(url.pathname==="/api/products"&&request.method==="GET")return json(PRODUCTS);
 if(url.pathname==="/api/orders"&&request.method==="POST")return createCashOrder(request,env);
 if(url.pathname.startsWith("/api/admin/"))return admin(request,env,url);
 if(url.pathname==="/admin"||url.pathname==="/admin/")return env.ASSETS.fetch(new Request(new URL("/admin.html",request.url),request));
 return env.ASSETS.fetch(request);
}};
