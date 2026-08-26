import {
initializeApp
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";


import {
getAuth,
signInWithEmailAndPassword,
onAuthStateChanged,
signOut
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";


import {
getFirestore,
collection,
addDoc,
getDocs,
doc,
setDoc,
deleteDoc,
updateDoc,
query,
orderBy,
onSnapshot
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";


import {
getStorage,
ref,
uploadBytes,
getDownloadURL,
deleteObject
} from "https://www.gstatic.com/firebasejs/12.18.0/firebase-storage.js";


import {
firebaseConfig
} from "./firebase-config.js";


const app =
initializeApp(firebaseConfig);


const auth =
getAuth(app);


const db =
getFirestore(app);


const storage =
getStorage(app);


const loginScreen =
document.getElementById(
"loginScreen"
);


const dashboard =
document.getElementById(
"dashboard"
);


document
.getElementById("loginBtn")
.addEventListener(
"click",
login
);


async function login(){

const email =
document
.getElementById("email")
.value
.trim();


const password =
document
.getElementById("password")
.value;


const error =
document
.getElementById("loginError");


error.textContent = "";


try{

await signInWithEmailAndPassword(
auth,
email,
password
);

}
catch(err){

console.error(err);

error.textContent =
"Invalid email or password.";

}

}


onAuthStateChanged(
auth,
user => {

if(user){

loginScreen.classList.add(
"hidden"
);

dashboard.classList.remove(
"hidden"
);

startDashboard();

}
else{

loginScreen.classList.remove(
"hidden"
);

dashboard.classList.add(
"hidden"
);

}

});


document
.getElementById("logoutBtn")
.addEventListener(
"click",
() => signOut(auth)
);


async function startDashboard(){

loadStats();

loadProducts();

loadOrders();

loadWhatsapp();

}


async function loadStats(){

const snapshot =
await getDocs(
collection(db,"products")
);


document
.getElementById(
"totalProducts"
)
.textContent =
snapshot.size;


const ordersSnapshot =
await getDocs(
collection(db,"orders")
);


let sales = 0;

let pending = 0;


ordersSnapshot.forEach(
doc => {

const data =
doc.data();

sales +=
Number(data.total || 0);


if(data.status === "Pending"){

pending++;

}

});


document
.getElementById(
"totalOrders"
)
.textContent =
ordersSnapshot.size;


document
.getElementById(
"totalSales"
)
.textContent =
"₹" +
sales.toLocaleString("en-IN");


document
.getElementById(
"pendingOrders"
)
.textContent =
pending;

}


async function loadWhatsapp(){

const ref =
doc(
db,
"settings",
"store"
);


onSnapshot(
ref,
snapshot => {

if(snapshot.exists()){

document
.getElementById(
"whatsappNumber"
)
.value =
snapshot.data().whatsapp || "";

}

});

}


document
.getElementById("saveWhatsapp")
.addEventListener(
"click",
async () => {

const number =
document
.getElementById(
"whatsappNumber"
)
.value
.replace(/\D/g,"");


if(number.length < 10){

alert(
"Enter valid WhatsApp number with country code."
);

return;

}


await setDoc(
doc(
db,
"settings",
"store"
),
{

whatsapp:number

},
{

merge:true

});


alert(
"WhatsApp number saved."
);

});


const imageInput =
document.getElementById(
"productImage"
);


imageInput
.addEventListener(
"change",
() => {

const file =
imageInput.files[0];


if(!file) return;


const reader =
new FileReader();


reader.onload =
e => {

document
.getElementById(
"imagePreview"
)
.src =
e.target.result;

};


reader.readAsDataURL(file);

});


document
.getElementById(
"productForm"
)
.addEventListener(
"submit",
addProduct
);


async function addProduct(event){

event.preventDefault();


const status =
document.getElementById(
"uploadStatus"
);


const file =
document
.getElementById(
"productImage"
)
.files[0];


if(!file){

alert(
"Please select product image."
);

return;

}


if(file.size >
5 * 1024 * 1024){

alert(
"Image must be below 5MB."
);

return;

}


try{

status.textContent =
"Uploading image...";


const fileName =
Date.now() +
"_" +
file.name
.replace(
/[^a-zA-Z0-9.-]/g,
"_"
);


const storageRef =
ref(
storage,
"products/" +
fileName
);


await uploadBytes(
storageRef,
file
);


status.textContent =
"Getting image URL...";


const imageURL =
await getDownloadURL(
storageRef
);


status.textContent =
"Saving product...";


const name =
document
.getElementById(
"productName"
)
.value
.trim();


const price =
Number(
document
.getElementById(
"productPrice"
)
.value
);


const salePrice =
Number(
document
.getElementById(
"productSalePrice"
)
.value
) || 0;


const category =
document
.getElementById(
"productCategory"
)
.value;


const stock =
Number(
document
.getElementById(
"productStock"
)
.value
);


const sizes =
document
.getElementById(
"productSizes"
)
.value
.split(",")
.map(x => x.trim())
.filter(Boolean);


const colors =
document
.getElementById(
"productColors"
)
.value
.split(",")
.map(x => x.trim())
.filter(Boolean);


const description =
document
.getElementById(
"productDescription"
)
.value
.trim();


await addDoc(
collection(db,"products"),
{

name:name,

price:price,

salePrice:salePrice,

category:category,

stock:stock,

sizes:sizes,

colors:colors,

description:description,

image:imageURL,

imagePath:
"products/" + fileName,

badge:"NEW",

createdAt:
new Date().toISOString()

});


status.textContent =
"Product added successfully!";


document
.getElementById(
"productForm"
)
.reset();


document
.getElementById(
"imagePreview"
)
.src = "";


loadProducts();

loadStats();


}
catch(error){

console.error(error);

status.textContent =
"Error: " +
error.message;

}

}


async function loadProducts(){

const box =
document.getElementById(
"adminProducts"
);


box.innerHTML =
"Loading...";


const snapshot =
await getDocs(
collection(db,"products")
);


if(snapshot.empty){

box.innerHTML =
"No products yet.";

return;

}


box.innerHTML =
"";


snapshot.forEach(
item => {

const product =
item.data();


const id =
item.id;


const div =
document.createElement(
"div"
);


div.className =
"admin-product";


div.innerHTML = `

<img
src="${product.image}">

<div class="admin-product-info">

<strong>
${product.name}
</strong>

<span>
${product.category}
</span>

<span>
₹${Number(
product.salePrice ||
product.price
).toLocaleString("en-IN")}
</span>

<span>
Stock: ${product.stock}
</span>

</div>


<button
class="delete-btn">

DELETE

</button>

`;


div
.querySelector(
".delete-btn"
)
.addEventListener(
"click",
() =>
deleteProduct(
id,
product
)
);


box.appendChild(div);

});

}


async function deleteProduct(
id,
product
){

if(!confirm(
"Delete this product?"
)){

return;

}


try{

if(product.imagePath){

try{

await deleteObject(
ref(
storage,
product.imagePath
)
);

}
catch(e){

console.log(
"Image already deleted."
);

}

}


await deleteDoc(
doc(
db,
"products",
id
)
);


loadProducts();

loadStats();

}
catch(error){

alert(
error.message
);

}

}


function loadOrders(){

const box =
document.getElementById(
"adminOrders"
);


const ordersQuery =
query(
collection(db,"orders"),
orderBy(
"createdAt",
"desc"
)
);


onSnapshot(
ordersQuery,
snapshot => {

if(snapshot.empty){

box.innerHTML =
"No orders yet.";

return;

}


box.innerHTML = "";


snapshot.forEach(
item => {

const order =
item.data();


const id =
item.id;


const div =
document.createElement(
"div"
);


div.className =
"order-card";


let productsHTML = "";


(order.items || [])
.forEach(product => {

productsHTML += `

<div class="order-product">

<img
src="${product.image}">

<div>

<strong>
${product.name}
</strong>

<div>
Qty:
${product.quantity}
</div>

<div>
₹${Number(
product.price
).toLocaleString("en-IN")}
</div>

</div>

</div>

`;

});


div.innerHTML = `

<div class="order-top">

<div>

<strong>
Order #${id.slice(0,8)}
</strong>

<div class="order-date">

${new Date(
order.createdAt
).toLocaleString()}

</div>

</div>


<select class="status-select">

<option
${order.status === "Pending"
? "selected" : ""}>
Pending
</option>

<option
${order.status === "Confirmed"
? "selected" : ""}>
Confirmed
</option>

<option
${order.status === "Shipped"
? "selected" : ""}>
Shipped
</option>

<option
${order.status === "Delivered"
? "selected" : ""}>
Delivered
</option>

<option
${order.status === "Cancelled"
? "selected" : ""}>
Cancelled
</option>

</select>

</div>


<div class="customer-box">

<strong>
Customer
</strong>

<div>
${order.customerName}
</div>

<div>
${order.customerPhone}
</div>

<div>
${order.customerAddress}
</div>

</div>


<div class="order-products">

${productsHTML}

</div>


<div class="order-total">

TOTAL

<strong>
₹${Number(
order.total
).toLocaleString("en-IN")}
</strong>

</div>

`;


div
.querySelector(
".status-select"
)
.addEventListener(
"change",
async event => {

await updateDoc(
doc(
db,
"orders",
id
),
{

status:
event.target.value

}
);

loadStats();

});


box.appendChild(div);

});

});

}