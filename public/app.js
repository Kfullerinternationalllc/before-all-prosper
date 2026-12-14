const $ = s => document.querySelector(s);
$("#year").textContent = new Date().getFullYear();
const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const art=["panther","adam","hawk","killmonger","lawerence"];
const state={products:[],cart:JSON.parse(localStorage.getItem("bap-cart")||"{}")};
if(new URLSearchParams(location.search).get("checkout")==="success"){
 const notice=document.createElement("p");notice.className="checkout-success";notice.textContent="Thank you. Stripe is confirming your payment; your order will appear in our system once confirmation is received.";
 document.querySelector("main").prepend(notice);state.cart={};localStorage.removeItem("bap-cart");
}
function renderCart(){
 const rows=Object.entries(state.cart).filter(([,q])=>q>0);
 const subtotal=rows.reduce((sum,[id,q])=>sum+(state.products.find(p=>p.id===id)?.price||0)*q,0);
 $("#cart-count").textContent=rows.reduce((sum,[,q])=>sum+q,0); $("#cart-subtotal").textContent=money(subtotal);
 $("#cart-items").innerHTML=rows.length?rows.map(([id,q])=>{const p=state.products.find(x=>x.id===id);if(!p)return"";return '<div class="cart-item"><div><strong>'+esc(p.name)+'</strong><span>'+money(p.price)+' each</span></div><div class="quantity-control"><button type="button" data-id="'+id+'" data-step="-1">−</button><span>'+q+'</span><button type="button" data-id="'+id+'" data-step="1">＋</button></div><strong>'+money(p.price*q)+'</strong></div>'}).join(""):'<p class="empty-cart">Your bag is waiting for something good.</p>';
 $("#checkout-button").disabled=!rows.length;
}
function renderProducts(){
 $("#product-grid").innerHTML=state.products.map((p,i)=>'<article class="product-card"><div class="product-art '+art[i]+'"><span class="placeholder-label">BEFORE ALL PROSPER<br><small>COLLECTIBLE FIGURE</small></span><span class="image-tag">TEMPORARY IMAGE</span></div><div class="product-meta"><div><h3>'+esc(p.name)+'</h3><p>Collectible figure</p></div><strong>'+money(p.price)+'</strong></div><button class="add-button" type="button" data-add="'+p.id+'">Add to bag <span>＋</span></button></article>').join("");
}
$("#product-grid").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;state.cart[b.dataset.add]=(state.cart[b.dataset.add]||0)+1;localStorage.setItem("bap-cart",JSON.stringify(state.cart));renderCart()});
$("#cart-items").addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(!b)return;const id=b.dataset.id;state.cart[id]=Math.max(0,(state.cart[id]||0)+Number(b.dataset.step));if(!state.cart[id])delete state.cart[id];localStorage.setItem("bap-cart",JSON.stringify(state.cart));renderCart()});
$("#checkout-form").addEventListener("submit",async e=>{e.preventDefault();const button=$("#checkout-button"),msg=$("#checkout-message");button.disabled=true;button.textContent="Connecting to secure checkout…";msg.textContent="";try{const response=await fetch("/api/checkout",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({email:$("#customer-email").value.trim(),city:$("#delivery-city").value,items:Object.entries(state.cart).map(([productId,quantity])=>({productId,quantity})),requestId:crypto.randomUUID()})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Checkout unavailable.");location.assign(data.url)}catch(err){msg.textContent=err.message;button.disabled=false;button.textContent="Continue to secure checkout"}});
fetch("/api/products").then(r=>{if(!r.ok)throw Error();return r.json()}).then(products=>{state.products=products;renderProducts();renderCart()}).catch(()=>{$("#product-grid").innerHTML='<p class="loading-note">The collection is temporarily unavailable. Please check back shortly.</p>'});
