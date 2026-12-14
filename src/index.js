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
async function stripe(env,path,params,key){
 const response=await fetch("https://api.stripe.com/v1/"+path,{method:"POST",headers:{authorization:"Bearer "+env.STRIPE_SECRET_KEY,"content-type":"application/x-www-form-urlencoded","idempotency-key":key},body:new URLSearchParams(params)});
 const data=await response.json();if(!response.ok)throw new Error(data.error?.message||"Stripe request failed");return data;
}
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

async function checkout(request,env){
 if(!env.DB||!env.STRIPE_SECRET_KEY)return json({error:"Secure checkout is not configured yet. Please check back soon."},503);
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
 if(!await validLocalZip(city,zip))return json({error:"That ZIP code does not match the selected delivery city. Please check the address. Delivery is limited to Little Rock and North Little Rock, Arkansas."},400);
 if(!Array.isArray(body.items)||!body.items.length||body.items.length>PRODUCTS.length)return json({error:"Your bag is empty or invalid."},400);
 const items=[],seen=new Set();
 for(const row of body.items){const p=PRODUCTS.find(x=>x.id===row.productId),q=Number(row.quantity);if(!p||seen.has(p.id)||!Number.isInteger(q)||q<1||q>20)return json({error:"Invalid item or quantity. Maximum 20 of each figure per order."},400);seen.add(p.id);items.push({...p,quantity:q})}
 const subtotal=items.reduce((n,p)=>n+p.price*p.quantity,0),delivery=subtotal>=7500?0:500,total=subtotal+delivery;
 const existing=await env.DB.prepare("SELECT checkout_session_id,email,total_cents,requested_city FROM orders WHERE id=?").bind(requestId).first();
 if(existing?.checkout_session_id){
  const r=await fetch("https://api.stripe.com/v1/checkout/sessions/"+existing.checkout_session_id,{headers:{authorization:"Bearer "+env.STRIPE_SECRET_KEY}});
  const s=await r.json();if(s.status==="open"&&s.url)return json({url:s.url});
  return json({error:"This checkout session is no longer active. Refresh your bag and start again."},409);
 }
 if(existing&&(existing.email!==email||existing.total_cents!==total||existing.requested_city!==city))return json({error:"This checkout request has already been used. Refresh and try again."},409);
 const addressData={line1:address,city,state,postal_code:zip,country:"US"};
 await env.DB.prepare("INSERT OR IGNORE INTO orders (id,email,requested_city,subtotal_cents,delivery_cents,total_cents,customer_name,customer_phone,shipping_address_json) VALUES (?,?,?,?,?,?,?,?,?)")
  .bind(requestId,email,city,subtotal,delivery,total,name,phone,JSON.stringify(addressData)).run();
 await env.DB.batch(items.map(p=>env.DB.prepare("INSERT OR IGNORE INTO order_items (order_id,product_id,product_name,unit_amount_cents,quantity) VALUES (?,?,?,?,?)").bind(requestId,p.id,p.name,p.price,p.quantity)));
 const params={mode:"payment",customer_email:email,success_url:new URL("/?checkout=success",request.url).toString(),cancel_url:new URL("/#store",request.url).toString(),"metadata[order_id]":requestId,"metadata[delivery_city]":city,"integration_identifier":"bapstore"+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>"abcdefghijklmnopqrstuvwxyz"[x%26]).join("")};
 items.forEach((p,i)=>{
  params["line_items["+i+"][price_data][currency]"]="usd";
  params["line_items["+i+"][price_data][product_data][name]"]=p.name;
  params["line_items["+i+"][price_data][unit_amount]"]=String(p.price);
  params["line_items["+i+"][quantity]"]=String(p.quantity);
 });
 if(delivery){const i=items.length;params["line_items["+i+"][price_data][currency]"]="usd";params["line_items["+i+"][price_data][product_data][name]"]="Local delivery";params["line_items["+i+"][price_data][unit_amount]"]=String(delivery);params["line_items["+i+"][quantity]"]="1";}
 try{
  const s=await stripe(env,"checkout/sessions",params,"bap-order-"+requestId);
  await env.DB.prepare("UPDATE orders SET checkout_session_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?").bind(s.id,requestId).run();
  return json({url:s.url});
 }catch{return json({error:"Secure checkout could not be started. Please try again."},502)}
}
async function verify(raw,header,secret){
 if(!header||!secret)return false;
 const parts=header.split(",").map(x=>x.split("=",2));
 const timestamp=parts.find(x=>x[0]==="t")?.[1],signatures=parts.filter(x=>x[0]==="v1").map(x=>x[1]);
 if(!timestamp||Math.abs(Date.now()/1000-Number(timestamp))>300||!signatures.length)return false;
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 const sig=await crypto.subtle.sign("HMAC",key,new TextEncoder().encode(timestamp+"."+raw));
 const hex=[...new Uint8Array(sig)].map(x=>x.toString(16).padStart(2,"0")).join("");
 return signatures.some(s=>same(hex,s));
}
async function webhook(request,env){
 if(!env.DB||!env.STRIPE_SECRET_KEY||!env.STRIPE_WEBHOOK_SECRET)return new Response("Webhook not configured",{status:503});
 const raw=await request.text();if(!await verify(raw,request.headers.get("stripe-signature"),env.STRIPE_WEBHOOK_SECRET))return new Response("Invalid signature",{status:400});
 let event;try{event=JSON.parse(raw)}catch{return new Response("Invalid event",{status:400})}
 if(!["checkout.session.completed","checkout.session.async_payment_succeeded","checkout.session.async_payment_failed"].includes(event.type))return new Response("Ignored",{status:200});
 const id=event.data?.object?.id;if(!id)return new Response("Missing session id",{status:400});
 const response=await fetch("https://api.stripe.com/v1/checkout/sessions/"+id,{headers:{authorization:"Bearer "+env.STRIPE_SECRET_KEY}});
 const session=await response.json();if(!response.ok)return new Response("Unable to verify session",{status:502});
 const orderId=session.metadata?.order_id,order=await env.DB.prepare("SELECT * FROM orders WHERE id=?").bind(orderId||"").first();
 if(!order||order.checkout_session_id!==session.id||session.amount_total!==order.total_cents||session.currency!=="usd")return new Response("Order mismatch",{status:400});
 const paid=session.payment_status==="paid";
 const status=paid?"paid":(event.type==="checkout.session.async_payment_failed"||session.status==="expired"?"failed":"pending");
 await env.DB.batch([
  env.DB.prepare("INSERT OR IGNORE INTO processed_stripe_events(event_id) VALUES(?)").bind(event.id),
  env.DB.prepare("UPDATE orders SET payment_status=CASE WHEN payment_status='paid' THEN 'paid' WHEN ?='paid' THEN 'paid' ELSE ? END,fulfillment_status=CASE WHEN payment_status='paid' THEN fulfillment_status WHEN ?='paid' THEN 'unfulfilled' ELSE fulfillment_status END,updated_at=CURRENT_TIMESTAMP WHERE id=?")
   .bind(status,status,status,orderId)
 ]);
 return new Response("ok");
}
async function admin(request,env,url){
 if(!env.ADMIN_TOKEN)return json({error:"Admin access is not configured."},503);
 if(!same(request.headers.get("authorization")||"","Bearer "+env.ADMIN_TOKEN))return json({error:"Unauthorized"},401);
 if(request.method==="GET"){const r=await env.DB.prepare("SELECT id,email,requested_city,subtotal_cents,delivery_cents,total_cents,payment_status,fulfillment_status,customer_name,customer_phone,shipping_address_json,created_at FROM orders ORDER BY created_at DESC LIMIT 100").all();return json(r.results||[])}
 const match=url.pathname.match(/^\/api\/admin\/orders\/([0-9a-f-]{36})\/fulfillment$/i);
 if(request.method==="PATCH"&&match){let body;try{body=await request.json()}catch{return json({error:"Invalid request."},400)}
  const allowed=["unfulfilled","preparing","out_for_delivery","delivered"];if(!allowed.includes(body.status))return json({error:"Invalid status."},400);
  const r=await env.DB.prepare("UPDATE orders SET fulfillment_status=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND payment_status IN ('paid','cash_due')").bind(body.status,match[1]).run();return json({success:r.meta.changes>0})}
 return json({error:"Not found"},404);
}
export default {async fetch(request,env){const url=new URL(request.url);
 if(url.pathname==="/api/products"&&request.method==="GET")return json(PRODUCTS);
 if(url.pathname==="/api/orders"&&request.method==="POST")return createCashOrder(request,env);
 if(url.pathname==="/api/stripe-webhook"&&request.method==="POST")return webhook(request,env);
 if(url.pathname==="/api/admin/orders"||url.pathname.startsWith("/api/admin/orders/"))return admin(request,env,url);
 return env.ASSETS.fetch(request);
}};
