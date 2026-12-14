const $ = s => document.querySelector(s);
$("#year").textContent = new Date().getFullYear();
const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const art=["panther","adam","hawk","killmonger","lawerence"];
const productImages = {
 "black-panther": {src:"/images/products/black-panther.svg",alt:"Illustration of a black panther in a moonlit jungle"},
 "black-adam": {src:"/images/products/black-adam.svg",alt:"Abstract storm-forged collectible with lightning"},
 "hawk": {src:"/images/products/hawk.svg",alt:"Illustration of a hawk in flight"},
 "killmonger": {src:"/images/products/killmonger.svg",alt:"Abstract ember-toned warrior collectible"},
 "martin-lawerence": {src:"/images/products/martin-lawerence.svg",alt:"Spotlight and microphone on a comedy stage"}
};
const CHECKOUT_ENABLED=true;
let savedCart={};try{savedCart=JSON.parse(localStorage.getItem("bap-cart")||"{}")}catch{}
const state={products:[],cart:savedCart};
if(new URLSearchParams(location.search).get("order")==="received"){
 const notice=document.createElement("p");notice.className="checkout-success";notice.textContent="Your order request was received. Payment is cash in person upon delivery. We will contact you to confirm delivery.";
 document.querySelector("main").prepend(notice);state.cart={};localStorage.removeItem("bap-cart");
}
function renderCart(){
 const rows=Object.entries(state.cart).filter(([,q])=>q>0);
 const subtotal=rows.reduce((sum,[id,q])=>sum+(state.products.find(p=>p.id===id)?.price||0)*q,0);
 const count=rows.reduce((sum,[,q])=>sum+q,0);$("#cart-count").textContent=count;$("#floating-cart-count").textContent=count;$("#cart-subtotal").textContent=money(subtotal);
 $("#cart-items").innerHTML=rows.length?rows.map(([id,q])=>{const p=state.products.find(x=>x.id===id);if(!p)return"";return '<div class="cart-item"><div><strong>'+esc(p.name)+'</strong><span>'+money(p.price)+' each</span></div><div class="quantity-control"><button type="button" data-id="'+id+'" data-step="-1" aria-label="Remove one '+esc(p.name)+'">−</button><span>'+q+'</span><button type="button" data-id="'+id+'" data-step="1" aria-label="Add one '+esc(p.name)+'">＋</button></div><strong>'+money(p.price*q)+'</strong></div>'}).join(""):'<p class="empty-cart">Your bag is waiting for something good.</p>';
 $("#checkout-button").disabled=!rows.length||!CHECKOUT_ENABLED;
 $("#checkout-button").textContent=CHECKOUT_ENABLED?"Place order · Pay cash on delivery":"Orders temporarily unavailable";
}
function renderProducts(){
 $("#product-grid").innerHTML=state.products.map((p,index)=>{
  const image=productImages[p.id];
  const media=image
   ? '<img src="'+image.src+'" alt="'+esc(image.alt)+'" loading="lazy" decoding="async">'
   : '<div class="product-image-placeholder">Image coming soon</div>';
  return '<article class="product-card"><div class="product-art '+(art[index]||"")+'">'+media+'<span class="image-tag">BAP ORIGINAL SERIES</span></div><div class="product-meta"><div><h3>'+esc(p.name)+'</h3><p>Original collectible figure</p></div><strong>'+money(p.price)+'</strong></div><button class="add-button" type="button" data-add="'+p.id+'">Add to bag <span>＋</span></button></article>';
 }).join("");
}
$("#product-grid").addEventListener("click",e=>{const b=e.target.closest("[data-add]");if(!b)return;const id=b.dataset.add;if((state.cart[id]||0)>=20)return;state.cart[id]=(state.cart[id]||0)+1;localStorage.setItem("bap-cart",JSON.stringify(state.cart));renderCart()});
$("#cart-items").addEventListener("click",e=>{const b=e.target.closest("[data-id]");if(!b)return;const id=b.dataset.id;state.cart[id]=Math.max(0,(state.cart[id]||0)+Number(b.dataset.step));if(!state.cart[id])delete state.cart[id];localStorage.setItem("bap-cart",JSON.stringify(state.cart));renderCart()});
$("#checkout-form").addEventListener("submit",async e=>{
 e.preventDefault();const button=$("#checkout-button"),msg=$("#checkout-message");if(!CHECKOUT_ENABLED){msg.textContent="Orders are temporarily unavailable.";return;}button.disabled=true;button.textContent="Submitting your order…";msg.textContent="";
 const payload={name:$("#customer-name").value.trim(),email:$("#customer-email").value.trim(),phone:$("#customer-phone").value.trim(),address:$("#delivery-address").value.trim(),city:$("#delivery-city").value,state:$("#delivery-state").value,postalCode:$("#delivery-zip").value.trim(),items:Object.entries(state.cart).map(([productId,quantity])=>({productId,quantity})),requestId:crypto.randomUUID()};
 try{const response=await fetch("/api/orders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});const data=await response.json();if(!response.ok)throw new Error(data.error||"We could not submit your order.");state.cart={};localStorage.removeItem("bap-cart");renderCart();const notice=document.createElement("p");notice.className="checkout-success";notice.textContent="Order received: "+data.orderNumber+". Total due in cash upon delivery: "+money(data.totalCents)+". We will contact you to confirm delivery.";document.querySelector("main").prepend(notice);notice.scrollIntoView({behavior:"smooth",block:"center"});button.textContent="Order received";}
 catch(err){msg.textContent=err.message;button.disabled=false;button.textContent="Place order · Pay cash on delivery"}
});
fetch("/api/products").then(r=>{if(!r.ok)throw Error();return r.json()}).then(products=>{state.products=products;renderProducts();renderCart()}).catch(()=>{$("#product-grid").innerHTML='<p class="loading-note">The collection is temporarily unavailable. Please check back shortly.</p>'});
