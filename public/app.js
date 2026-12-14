const $ = s => document.querySelector(s);
$("#year").textContent = new Date().getFullYear();
const money = n => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(n/100);
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const productImages = {
 "black-panther": {src:"/images/products/black-panther.svg",alt:"Black Panther collectible figure artwork"},
 "black-adam": {src:"/images/products/black-adam.svg",alt:"Black Adam collectible figure artwork"},
 "hawk": {src:"/images/products/hawk.svg",alt:"Hawk collectible figure artwork"},
 "killmonger": {src:"/images/products/killmonger.svg",alt:"Killmonger collectible figure artwork"},
 "martin-lawerence": {src:"/images/products/martin-lawerence.svg",alt:"Martin Lawerence collectible figure artwork"}
};
const CHECKOUT_ENABLED = true;
let savedCart = {};
try { savedCart = JSON.parse(localStorage.getItem("bap-cart") || "{}"); } catch {}
const state = {products:[],cart:savedCart};
const rows = () => Object.entries(state.cart).filter(([,q])=>Number.isInteger(q)&&q>0);
const subtotalCents = () => rows().reduce((sum,[id,q])=>sum+(state.products.find(p=>p.id===id)?.price||0)*q,0);
const deliveryCents = () => subtotalCents() >= 7500 ? 0 : (subtotalCents() ? 500 : 0);
function renderCart(){
  const items = rows();
  const subtotal = subtotalCents(), delivery = deliveryCents(), total = subtotal + delivery;
  const count = items.reduce((sum,[,q])=>sum+q,0);
  $("#cart-count").textContent = count;
  $("#floating-cart-count").textContent = count;
  $("#bag-count-label").textContent = count + (count===1 ? " ITEM" : " ITEMS");
  $("#cart-subtotal").textContent = money(subtotal);
  $("#delivery-fee").textContent = delivery ? money(delivery) : (subtotal ? "FREE" : "$0.00");
  $("#cart-total").textContent = money(total);
  $("#floating-cart-total").textContent = money(total);
  if(!subtotal) $("#delivery-progress").textContent = "Add items to get started.";
  else if(subtotal >= 7500) $("#delivery-progress").textContent = "You unlocked free local delivery.";
  else $("#delivery-progress").textContent = "Add " + money(7500-subtotal) + " more for free delivery.";
  $("#cart-items").innerHTML = items.length ? items.map(([id,q])=>{
    const p=state.products.find(x=>x.id===id); if(!p)return "";
    const image=productImages[id];
    return '<div class="cart-item"><img src="'+image.src+'" alt=""><div class="cart-item-info"><strong>'+esc(p.name)+'</strong><small>'+money(p.price)+' each</small><div class="quantity-control"><button type="button" data-id="'+id+'" data-step="-1" aria-label="Remove one '+esc(p.name)+'">−</button><span>'+q+'</span><button type="button" data-id="'+id+'" data-step="1" aria-label="Add one '+esc(p.name)+'">+</button></div></div><strong class="cart-item-price">'+money(p.price*q)+'</strong></div>';
  }).join("") : '<p class="empty-cart">Your bag is empty. Find something you love.</p>';
  $("#checkout-button").disabled = !items.length || !CHECKOUT_ENABLED;
}
function renderProducts(){
  $("#product-grid").innerHTML = state.products.map((p,index)=>{
    const image=productImages[p.id];
    const quantity=state.cart[p.id]||0;
    return '<article class="product-card"><div class="product-visual visual-'+index+'"><img src="'+image.src+'" alt="'+esc(image.alt)+'" loading="lazy" decoding="async"><span class="product-number">0'+(index+1)+'</span></div><div class="product-details"><div class="product-name-price"><h3>'+esc(p.name)+'</h3><strong>'+money(p.price)+'</strong></div><p class="product-caption">COLLECTIBLE FIGURE</p><button class="add-button" type="button" data-add="'+p.id+'">'+(quantity ? "ADD ANOTHER" : "ADD TO BAG")+' <span>＋</span></button></div></article>';
  }).join("");
}
$("#product-grid").addEventListener("click",e=>{
  const button=e.target.closest("[data-add]"); if(!button)return;
  const id=button.dataset.add;
  if((state.cart[id]||0)>=20){button.textContent="MAXIMUM 20 PER ORDER";return;}
  state.cart[id]=(state.cart[id]||0)+1;
  localStorage.setItem("bap-cart",JSON.stringify(state.cart));
  renderProducts(); renderCart();
});
$("#cart-items").addEventListener("click",e=>{
  const button=e.target.closest("[data-id]"); if(!button)return;
  const id=button.dataset.id;
  state.cart[id]=Math.max(0,(state.cart[id]||0)+Number(button.dataset.step));
  if(!state.cart[id])delete state.cart[id];
  localStorage.setItem("bap-cart",JSON.stringify(state.cart));
  renderProducts(); renderCart();
});
$("#checkout-form").addEventListener("submit",async e=>{
  e.preventDefault();
  const button=$("#checkout-button"),msg=$("#checkout-message");
  if(!CHECKOUT_ENABLED){msg.textContent="Orders are temporarily unavailable.";return;}
  if(!rows().length){msg.textContent="Add an item to your bag first.";return;}
  button.disabled=true;button.textContent="Submitting your order…";msg.textContent="";
  const payload={
    name:$("#customer-name").value.trim(),email:$("#customer-email").value.trim(),
    phone:$("#customer-phone").value.trim(),address:$("#delivery-address").value.trim(),
    city:$("#delivery-city").value,state:$("#delivery-state").value,
    postalCode:$("#delivery-zip").value.trim(),
    items:rows().map(([productId,quantity])=>({productId,quantity})),
    requestId:crypto.randomUUID()
  };
  try{
    const response=await fetch("/api/orders",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(payload)});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||"We could not submit your order.");
    state.cart={};localStorage.removeItem("bap-cart");renderProducts();renderCart();
    const notice=document.createElement("div");notice.className="order-confirmation";
    notice.innerHTML="<strong>Order received.</strong><span>Order #"+esc(data.orderNumber)+"</span><p>Your total is "+money(data.totalCents)+", payable in cash when delivered. We’ll contact you to confirm your order.</p>";
    $("#checkout-form").replaceWith(notice);
    notice.scrollIntoView({behavior:"smooth",block:"center"});
  }catch(error){
    msg.textContent=error.message;
    button.disabled=false;button.innerHTML='Place cash order <span>→</span>';
  }
});
if(new URLSearchParams(location.search).get("order")==="received"){
  const notice=document.createElement("div");notice.className="order-confirmation";
  notice.innerHTML="<strong>Thanks for your order.</strong><p>Your order request was received. Payment is cash in person upon delivery.</p>";
  $("#cart-panel").prepend(notice);state.cart={};localStorage.removeItem("bap-cart");
}
fetch("/api/products").then(r=>{if(!r.ok)throw Error("Products unavailable");return r.json();}).then(products=>{
  state.products=products;
  for(const id of Object.keys(state.cart))if(!products.some(p=>p.id===id))delete state.cart[id];
  renderProducts();renderCart();
}).catch(()=>{
  $("#product-grid").innerHTML='<p class="loading-note">The collection is temporarily unavailable. Please try again shortly.</p>';
});
