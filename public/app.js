const $ = s => document.querySelector(s);
$("#year").textContent = new Date().getFullYear();
const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const art=["panther","adam","hawk","killmonger","lawerence"];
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
const figureArt = {
 "black-panther": {name:"ONYX PANTHER",colors:["#14171c","#6f7b8b","#c5a96b"],detail:"panther"},
 "black-adam": {name:"STORM FORGED",colors:["#241b16","#c08b45","#f2d17c"],detail:"storm"},
 "hawk": {name:"SKY SENTINEL",colors:["#17271f","#789b7b","#d7c08b"],detail:"hawk"},
 "killmonger": {name:"EMBER GUARD",colors:["#291b19","#b96c4d","#e0b17c"],detail:"ember"},
 "martin-lawerence": {name:"THE SHOWMAN",colors:["#1d1b2b","#8b79b6","#e3c78f"],detail:"show"}
};
function figureSvg(id){
 const a=figureArt[id]||figureArt["black-panther"],[dark,mid,light]=a.colors;
 const head=id==="black-panther"
  ? '<path d="M94 67 111 38 128 59 Q150 45 172 59 L190 38 205 69 198 111 Q184 145 150 148 Q115 145 101 111Z" fill="'+dark+'" stroke="'+light+'" stroke-width="3"/><path d="M116 92 137 99 150 94 164 99 185 91 178 111 150 119 123 111Z" fill="'+mid+'"/><path d="M126 103h14m20 0h14" stroke="'+light+'" stroke-width="4" stroke-linecap="round"/>'
  : '<path d="M112 61 Q150 35 188 61 L181 119 Q170 145 150 148 Q130 145 119 119Z" fill="'+mid+'" stroke="'+light+'" stroke-width="3"/><path d="M122 91h16m24 0h16" stroke="'+dark+'" stroke-width="5" stroke-linecap="round"/><path d="M141 119q9 7 18 0" stroke="'+dark+'" stroke-width="3" fill="none"/>';
 let extras="";
 if(id==="black-adam") extras='<path d="M150 17 137 49 155 44 143 76 173 38 156 43Z" fill="'+light+'"/>';
 if(id==="hawk") extras='<path d="M110 88 48 49 68 111 41 99 76 148 117 130M190 88 252 49 232 111 259 99 224 148 183 130" fill="'+mid+'" stroke="'+light+'" stroke-width="3"/>';
 if(id==="killmonger") extras='<path d="M106 77 88 60 97 99 113 110M194 77 212 60 203 99 187 110" fill="none" stroke="'+light+'" stroke-width="5"/><circle cx="126" cy="120" r="3" fill="'+light+'"/><circle cx="174" cy="120" r="3" fill="'+light+'"/>';
 if(id==="martin-lawerence") extras='<rect x="115" y="85" width="29" height="18" rx="7" fill="none" stroke="'+light+'" stroke-width="4"/><rect x="156" y="85" width="29" height="18" rx="7" fill="none" stroke="'+light+'" stroke-width="4"/><path d="M144 93h12" stroke="'+light+'" stroke-width="4"/>';
 return '<svg viewBox="0 0 300 330" role="img" aria-label="Original '+a.name+' collectible character illustration"><defs><linearGradient id="g-'+id+'" x2="0" y2="1"><stop stop-color="'+mid+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient></defs><ellipse cx="150" cy="294" rx="83" ry="15" fill="#000" opacity=".35"/><path d="M70 280 Q75 202 112 176 L150 159 188 176 Q225 202 230 280Z" fill="url(#g-'+id+')" stroke="'+light+'" stroke-width="3"/><path d="M118 176 150 213 182 176" fill="none" stroke="'+light+'" stroke-width="4"/><path d="M130 220h40l12 54h-64Z" fill="'+dark+'" stroke="'+light+'" stroke-width="2"/><path d="M104 280h92" stroke="'+light+'" stroke-width="5" stroke-linecap="round"/>'+head+extras+'<circle cx="150" cy="155" r="5" fill="'+light+'"/></svg>';
}
function renderProducts(){
 $("#product-grid").innerHTML=state.products.map(p=>{const a=figureArt[p.id]||figureArt["black-panther"];return '<article class="product-card"><div class="product-art '+(art[state.products.indexOf(p)]||"")+'">'+figureSvg(p.id)+'<span class="image-tag">BAP ORIGINAL SERIES</span></div><div class="product-meta"><div><h3>'+esc(p.name)+'</h3><p>Original collectible figure</p></div><strong>'+money(p.price)+'</strong></div><button class="add-button" type="button" data-add="'+p.id+'">Add to bag <span>＋</span></button></article>'}).join("");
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
