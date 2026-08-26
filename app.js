import {
initializeApp
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";


import {
getFirestore,
collection,
getDocs,
addDoc,
doc,
getDoc,
query,
orderBy,
limit
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


import {
firebaseConfig
} from "./firebase-config.js";


const app =
initializeApp(firebaseConfig);


const db =
getFirestore(app);


const productsRef =
collection(db,"products");


let products = [];

let cart =
JSON.parse(
localStorage.getItem("usf_cart") || "[]"
);


let selectedCategory = "All";


const money = value =>
"₹" +
Number(value || 0)
.toLocaleString("en-IN");


function saveCart(){

localStorage.setItem(
"usf_cart",
JSON.stringify(cart)
);

}


async function loadProducts(){

const loading =
document.getElementById("loading");

try{

const snapshot =
await getDocs(productsRef);

products =
snapshot.docs.map(doc => ({

id:doc.id,

...doc.data()

}));


renderCategories();

renderProducts();

renderCart();

}
catch(error){

console.error(error);

loading.innerHTML =
"Unable to load products.";

}

}


function renderCategories(){

const box =
document.getElementById("categories");

const categories = [

"All",

...new Set(
products.map(
p => p.category
)
)

];


box.innerHTML =
categories.map(category => `

<button
class="category-btn
${category === selectedCategory ? "active" : ""}"
data-category="${category}">

${category}

</button>

`).join("");


box
.querySelectorAll(".category-btn")
.forEach(button => {

button.addEventListener(
"click",
() => {

selectedCategory =
button.dataset.category;

renderCategories();

renderProducts();

});

});

}


function renderProducts(){

const box =
document.getElementById("products");

const loading =
document.getElementById("loading");

loading.style.display =
"none";


let search =
document.getElementById(
"searchInput"
)?.value
?.toLowerCase() || "";


let filtered =
products.filter(product => {

const categoryMatch =
selectedCategory === "All" ||
product.category === selectedCategory;


const searchMatch =
product.name
.toLowerCase()
.includes(search);


return categoryMatch &&
searchMatch;

});


if(!filtered.length){

box.innerHTML = `
<div class="empty">
No products found.
</div>
`;

return;

}


box.innerHTML =
filtered.map(product => `

<div class="product-card">

<div class="product-image">

<img
src="${product.image}"
alt="${product.name}">

${product.badge ? `
<div class="badge">
${product.badge}
</div>
` : ""}

</div>


<div class="product-info">

<div class="product-category">
${product.category}
</div>

<h3>
${product.name}
</h3>


<div class="price">

${
product.salePrice
? `<span class="old">
${money(product.price)}
</span>
<span>
${money(product.salePrice)}
</span>`
: `<span>
${money(product.price)}
</span>`
}

</div>


<div class="product-stock">
${product.stock > 0
? `${product.stock} available`
: "SOLD OUT"}
</div>


<button
class="add-button"
data-id="${product.id}"
${product.stock <= 0 ? "disabled" : ""}>

${product.stock > 0
? "ADD TO BAG +"
: "SOLD OUT"}

</button>

</div>

</div>

`).join("");


box
.querySelectorAll(".add-button")
.forEach(button => {

button.addEventListener(
"click",
() => {

addToCart(
button.dataset.id
);

});

});

}


function addToCart(id){

const product =
products.find(
p => p.id === id
);

if(!product) return;


const existing =
cart.find(
item => item.id === id
);


if(existing){

if(existing.qty >= product.stock){

alert(
"Maximum available stock reached."
);

return;

}

existing.qty++;

}
else{

cart.push({

id:id,

qty:1

});

}


saveCart();

renderCart();

openCart();

}


function changeQuantity(id,change){

const item =
cart.find(
x => x.id === id
);

if(!item) return;


const product =
products.find(
x => x.id === id
);


item.qty += change;


if(
item.qty <= 0
){

cart =
cart.filter(
x => x.id !== id
);

}


if(
product &&
item.qty > product.stock
){

item.qty =
product.stock;

alert(
"Maximum stock available."
);

}


saveCart();

renderCart();

}


function renderCart(){

const box =
document.getElementById(
"cartItems"
);

const count =
document.getElementById(
"cartCount"
);

const total =
document.getElementById(
"cartTotal"
);


if(!box) return;


let totalPrice = 0;


count.textContent =
cart.reduce(
(sum,item) =>
sum + item.qty,
0
);


if(!cart.length){

box.innerHTML = `
<div class="empty">
Your bag is empty.
</div>
`;

total.textContent =
"₹0";

return;

}


box.innerHTML =
cart.map(item => {

const product =
products.find(
p => p.id === item.id
);


if(!product) return "";


const price =
product.salePrice ||
product.price;


totalPrice +=
price * item.qty;


return `

<div class="cart-item">

<img
src="${product.image}">

<div>

<strong>
${product.name}
</strong>

<div>
${money(price)}
</div>


<div class="qty">

<button
data-minus="${product.id}">
−
</button>

<span>
${item.qty}
</span>

<button
data-plus="${product.id}">
+
</button>

</div>

</div>

<div>

<strong>
${money(price * item.qty)}
</strong>

</div>

</div>

`;

}).join("");


total.textContent =
money(totalPrice);


box
.querySelectorAll("[data-minus]")
.forEach(btn => {

btn.onclick =
() =>
changeQuantity(
btn.dataset.minus,
-1
);

});


box
.querySelectorAll("[data-plus]")
.forEach(btn => {

btn.onclick =
() =>
changeQuantity(
btn.dataset.plus,
1
);

});

}


function openCart(){

document
.getElementById("cartDrawer")
.classList.add("open");

document
.getElementById("overlay")
.classList.add("show");

}


function closeCart(){

document
.getElementById("cartDrawer")
.classList.remove("open");

document
.getElementById("overlay")
.classList.remove("show");

}


document
.getElementById("cartBtn")
.addEventListener(
"click",
openCart
);


document
.getElementById("closeCart")
.addEventListener(
"click",
closeCart
);


document
.getElementById("overlay")
.addEventListener(
"click",
closeCart
);


document
.getElementById("checkoutBtn")
.addEventListener(
"click",
() => {

if(!cart.length){

alert(
"Your bag is empty."
);

return;

}

document
.getElementById(
"checkoutModal"
)
.classList.add("show");

});


document
.getElementById("closeCheckout")
.addEventListener(
"click",
() => {

document
.getElementById(
"checkoutModal"
)
.classList.remove("show");

});


document
.getElementById("placeOrder")
.addEventListener(
"click",
placeOrder
);


async function getSettings(){

const ref =
doc(
db,
"settings",
"store"
);

const snapshot =
await getDoc(ref);


if(snapshot.exists()){

return snapshot.data();

}


return {

whatsapp:""

};

}


async function placeOrder(){

const name =
document
.getElementById("customerName")
.value
.trim();


const phone =
document
.getElementById("customerPhone")
.value
.trim();


const address =
document
.getElementById("customerAddress")
.value
.trim();


if(!name ||
!phone ||
!address){

alert(
"Please fill all customer details."
);

return;

}


if(!cart.length){

alert(
"Your bag is empty."
);

return;

}


const settings =
await getSettings();


const whatsapp =
(settings.whatsapp || "")
.replace(/\D/g,"");


if(!whatsapp){

alert(
"WhatsApp number is not configured by admin."
);

return;

}


let total = 0;

let orderItems = [];


cart.forEach(item => {

const product =
products.find(
p => p.id === item.id
);


if(!product) return;


const price =
product.salePrice ||
product.price;


total +=
price * item.qty;


orderItems.push({

productId:
product.id,

name:
product.name,

price:
price,

quantity:
item.qty,

image:
product.image

});

});


const orderData = {

customerName:name,

customerPhone:phone,

customerAddress:address,

items:orderItems,

total:total,

status:"Pending",

createdAt:
new Date().toISOString()

};


try{

const orderRef =
await addDoc(
collection(db,"orders"),
orderData
);


let message = `

*U.S. FASHION — NEW ORDER*

Order ID:
${orderRef.id}

Customer:
${name}

Mobile:
${phone}

Address:
${address}

--------------------

`;


orderItems.forEach(item => {

message +=
`• ${item.name}
Qty: ${item.quantity}
Price: ${money(item.price * item.quantity)}

`;

});


message += `

--------------------
TOTAL: ${money(total)}

Please confirm my order.
`;


const whatsappURL =
"https://wa.me/" +
whatsapp +
"?text=" +
encodeURIComponent(
message
);


cart = [];

saveCart();

renderCart();


document
.getElementById(
"checkoutModal"
)
.classList.remove("show");


window.open(
whatsappURL,
"_blank"
);


alert(
"Order placed successfully!"
);


}
catch(error){

console.error(error);

alert(
"Order could not be placed. Check Firebase."
);

}

}


document
.getElementById("searchBtn")
.addEventListener(
"click",
() => {

document
.getElementById("searchPanel")
.classList.add("show");

});



document
.getElementById("closeSearch")
.addEventListener(
"click",
() => {

document
.getElementById("searchPanel")
.classList.remove("show");

});


document
.getElementById("searchInput")
.addEventListener(
"input",
renderProducts
);


loadProducts();