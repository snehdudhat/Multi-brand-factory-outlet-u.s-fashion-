// ============================================
// U.S. FASHION - ADMIN PANEL
// Firebase Authentication + Firestore + Storage
// ============================================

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


// ============================================
// FIREBASE INITIALIZATION
// ============================================

const app = initializeApp(firebaseConfig);

const auth = getAuth(app);

const db = getFirestore(app);

const storage = getStorage(app);


// ============================================
// ADMIN EMAIL
// ============================================

const ADMIN_EMAIL = "admin@usfashion.com";


// ============================================
// DOM ELEMENTS
// ============================================

const loginScreen =
  document.getElementById("loginScreen");

const dashboard =
  document.getElementById("dashboard");

const loginBtn =
  document.getElementById("loginBtn");

const logoutBtn =
  document.getElementById("logoutBtn");

const loginError =
  document.getElementById("loginError");


// ============================================
// LOGIN
// ============================================

loginBtn.addEventListener("click", login);


async function login() {

  const email =
    document
      .getElementById("email")
      .value
      .trim()
      .toLowerCase();

  const password =
    document.getElementById("password").value;

  loginError.textContent = "";

  if (!email || !password) {

    loginError.textContent =
      "Please enter email and password.";

    return;
  }


  if (email !== ADMIN_EMAIL) {

    loginError.textContent =
      "Access denied. Admin account only.";

    return;
  }


  loginBtn.disabled = true;
  loginBtn.textContent = "LOGIN...";


  try {

    await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

  }

  catch (error) {

    console.error(error);

    if (
      error.code ===
      "auth/invalid-credential"
    ) {

      loginError.textContent =
        "Invalid Admin Email or Password.";

    }

    else if (
      error.code ===
      "auth/user-not-found"
    ) {

      loginError.textContent =
        "Admin account not found.";

    }

    else if (
      error.code ===
      "auth/wrong-password"
    ) {

      loginError.textContent =
        "Wrong password.";

    }

    else {

      loginError.textContent =
        error.message;

    }

  }

  finally {

    loginBtn.disabled = false;
    loginBtn.textContent = "LOGIN";

  }

}


// ============================================
// AUTH STATE
// ============================================

onAuthStateChanged(
  auth,
  async (user) => {

    if (
      user &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL
    ) {

      // ADMIN LOGIN SUCCESS

      loginScreen.classList.add("hidden");

      dashboard.classList.remove("hidden");

      await startDashboard();

    }

    else {

      // NOT ADMIN

      if (user) {

        try {

          await signOut(auth);

        }

        catch (error) {

          console.error(error);

        }

      }

      loginScreen.classList.remove("hidden");

      dashboard.classList.add("hidden");

    }

  }
);


// ============================================
// LOGOUT
// ============================================

logoutBtn.addEventListener(
  "click",
  async () => {

    try {

      await signOut(auth);

    }

    catch (error) {

      console.error(error);

    }

  }
);


// ============================================
// START DASHBOARD
// ============================================

async function startDashboard() {

  await loadStats();

  await loadProducts();

  loadOrders();

  loadWhatsapp();

}


// ============================================
// STATS
// ============================================

async function loadStats() {

  try {

    // PRODUCTS

    const productsSnapshot =
      await getDocs(
        collection(db, "products")
      );


    document
      .getElementById("totalProducts")
      .textContent =
      productsSnapshot.size;


    // ORDERS

    const ordersSnapshot =
      await getDocs(
        collection(db, "orders")
      );


    let sales = 0;

    let pending = 0;


    ordersSnapshot.forEach(
      (orderDoc) => {

        const data =
          orderDoc.data();


        sales +=
          Number(data.total || 0);


        if (
          data.status === "Pending"
        ) {

          pending++;

        }

      }
    );


    document
      .getElementById("totalOrders")
      .textContent =
      ordersSnapshot.size;


    document
      .getElementById("totalSales")
      .textContent =
      "₹" +
      sales.toLocaleString("en-IN");


    document
      .getElementById("pendingOrders")
      .textContent =
      pending;

  }

  catch (error) {

    console.error(
      "Stats Error:",
      error
    );

  }

}


// ============================================
// WHATSAPP SETTINGS
// ============================================

function loadWhatsapp() {

  const settingsRef =
    doc(
      db,
      "settings",
      "store"
    );


  onSnapshot(
    settingsRef,
    (snapshot) => {

      if (snapshot.exists()) {

        const data =
          snapshot.data();


        document
          .getElementById(
            "whatsappNumber"
          )
          .value =
          data.whatsapp || "";

      }

    },
    (error) => {

      console.error(
        "WhatsApp Load Error:",
        error
      );

    }
  );

}


// ============================================
// SAVE WHATSAPP
// ============================================

document
  .getElementById("saveWhatsapp")
  .addEventListener(
    "click",
    saveWhatsapp
  );


async function saveWhatsapp() {

  const input =
    document.getElementById(
      "whatsappNumber"
    );


  const number =
    input.value.replace(
      /\D/g,
      ""
    );


  if (number.length < 10) {

    alert(
      "Enter valid WhatsApp number with country code."
    );

    return;

  }


  try {

    await setDoc(
      doc(
        db,
        "settings",
        "store"
      ),
      {
        whatsapp: number
      },
      {
        merge: true
      }
    );


    alert(
      "WhatsApp number saved successfully."
    );

  }

  catch (error) {

    console.error(error);

    alert(
      "Error saving WhatsApp number: " +
      error.message
    );

  }

}


// ============================================
// IMAGE PREVIEW
// ============================================

const imageInput =
  document.getElementById(
    "productImage"
  );


imageInput.addEventListener(
  "change",
  previewImage
);


function previewImage() {

  const file =
    imageInput.files[0];


  const preview =
    document.getElementById(
      "imagePreview"
    );


  if (!file) {

    preview.src = "";

    return;

  }


  if (!file.type.startsWith("image/")) {

    alert(
      "Please select an image file."
    );

    imageInput.value = "";

    preview.src = "";

    return;

  }


  const reader =
    new FileReader();


  reader.onload =
    function (event) {

      preview.src =
        event.target.result;

    };


  reader.readAsDataURL(file);

}


// ============================================
// ADD PRODUCT
// ============================================

document
  .getElementById("productForm")
  .addEventListener(
    "submit",
    addProduct
  );


async function addProduct(event) {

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


  if (!file) {

    alert(
      "Please select product image."
    );

    return;

  }


  // Maximum 5 MB

  if (
    file.size >
    5 * 1024 * 1024
  ) {

    alert(
      "Image must be below 5MB."
    );

    return;

  }


  const productName =
    document
      .getElementById(
        "productName"
      )
      .value
      .trim();


  const productPrice =
    Number(
      document
        .getElementById(
          "productPrice"
        )
        .value
    );


  const productSalePrice =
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
      .map(
        x => x.trim()
      )
      .filter(Boolean);


  const colors =
    document
      .getElementById(
        "productColors"
      )
      .value
      .split(",")
      .map(
        x => x.trim()
      )
      .filter(Boolean);


  const description =
    document
      .getElementById(
        "productDescription"
      )
      .value
      .trim();


  if (!productName) {

    alert(
      "Enter product name."
    );

    return;

  }


  if (
    !productPrice ||
    productPrice <= 0
  ) {

    alert(
      "Enter valid product price."
    );

    return;

  }


  if (
    stock < 0 ||
    Number.isNaN(stock)
  ) {

    alert(
      "Enter valid stock."
    );

    return;

  }


  try {

    status.textContent =
      "Uploading image...";


    // SAFE FILE NAME

    const safeFileName =
      file.name.replace(
        /[^a-zA-Z0-9.-]/g,
        "_"
      );


    const fileName =
      Date.now() +
      "_" +
      safeFileName;


    // STORAGE PATH

    const storageRef =
      ref(
        storage,
        "products/" +
        fileName
      );


    // UPLOAD

    await uploadBytes(
      storageRef,
      file
    );


    status.textContent =
      "Getting image URL...";


    // IMAGE URL

    const imageURL =
      await getDownloadURL(
        storageRef
      );


    status.textContent =
      "Saving product...";


    // FIRESTORE

    await addDoc(
      collection(
        db,
        "products"
      ),
      {

        name:
          productName,

        price:
          productPrice,

        salePrice:
          productSalePrice,

        category:
          category,

        stock:
          stock,

        sizes:
          sizes,

        colors:
          colors,

        description:
          description,

        image:
          imageURL,

        imagePath:
          "products/" +
          fileName,

        badge:
          "NEW",

        createdAt:
          new Date().toISOString()

      }
    );


    status.textContent =
      "✅ Product added successfully!";


    // RESET FORM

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


    // REFRESH

    await loadProducts();

    await loadStats();


  }

  catch (error) {

    console.error(
      "Product Upload Error:",
      error
    );


    status.textContent =
      "❌ Error: " +
      error.message;

  }

}


// ============================================
// LOAD PRODUCTS
// ============================================

async function loadProducts() {

  const box =
    document.getElementById(
      "adminProducts"
    );


  box.innerHTML =
    "Loading products...";


  try {

    const snapshot =
      await getDocs(
        collection(
          db,
          "products"
        )
      );


    if (snapshot.empty) {

      box.innerHTML =
        "No products yet.";

      return;

    }


    box.innerHTML =
      "";


    snapshot.forEach(
      (item) => {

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


        const displayPrice =
          Number(
            product.salePrice ||
            product.price ||
            0
          );


        div.innerHTML = `

          <img
            src="${escapeHTML(
              product.image || ""
            )}"
            alt="${escapeHTML(
              product.name || "Product"
            )}"
          >

          <div class="admin-product-info">

            <strong>
              ${escapeHTML(
                product.name || "Unnamed Product"
              )}
            </strong>

            <span>
              ${escapeHTML(
                product.category || ""
              )}
            </span>

            <span>
              ₹${displayPrice.toLocaleString("en-IN")}
            </span>

            <span>
              Stock: ${
                Number(product.stock || 0)
              }
            </span>

          </div>

          <button
            class="delete-btn"
            type="button">

            DELETE

          </button>

        `;


        const deleteButton =
          div.querySelector(
            ".delete-btn"
          );


        deleteButton.addEventListener(
          "click",
          () =>
            deleteProduct(
              id,
              product
            )
        );


        box.appendChild(div);

      }
    );

  }

  catch (error) {

    console.error(
      "Load Products Error:",
      error
    );


    box.innerHTML =
      "Error loading products.";

  }

}


// ============================================
// DELETE PRODUCT
// ============================================

async function deleteProduct(
  id,
  product
) {

  const confirmed =
    confirm(
      "Delete this product?"
    );


  if (!confirmed) {

    return;

  }


  try {

    // DELETE IMAGE

    if (
      product.imagePath
    ) {

      try {

        await deleteObject(
          ref(
            storage,
            product.imagePath
          )
        );

      }

      catch (imageError) {

        console.log(
          "Image already deleted or unavailable."
        );

      }

    }


    // DELETE FIRESTORE DOCUMENT

    await deleteDoc(
      doc(
        db,
        "products",
        id
      )
    );


    alert(
      "Product deleted successfully."
    );


    await loadProducts();

    await loadStats();

  }

  catch (error) {

    console.error(
      "Delete Product Error:",
      error
    );


    alert(
      "Delete failed: " +
      error.message
    );

  }

}


// ============================================
// LOAD ORDERS
// ============================================

function loadOrders() {

  const box =
    document.getElementById(
      "adminOrders"
    );


  const ordersQuery =
    query(
      collection(
        db,
        "orders"
      ),
      orderBy(
        "createdAt",
        "desc"
      )
    );


  onSnapshot(
    ordersQuery,
    (snapshot) => {

      if (snapshot.empty) {

        box.innerHTML =
          "No orders yet.";

        return;

      }


      box.innerHTML =
        "";


      snapshot.forEach(
        (item) => {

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


          let productsHTML =
            "";


          (
            order.items || []
          ).forEach(
            (product) => {

              productsHTML += `

                <div class="order-product">

                  <img
                    src="${escapeHTML(
                      product.image || ""
                    )}"
                    alt="Product"
                  >

                  <div>

                    <strong>
                      ${escapeHTML(
                        product.name || "Product"
                      )}
                    </strong>

                    <div>
                      Qty:
                      ${Number(
                        product.quantity || 0
                      )}
                    </div>

                    <div>
                      ₹${Number(
                        product.price || 0
                      ).toLocaleString("en-IN")}
                    </div>

                  </div>

                </div>

              `;

            }
          );


          const orderDate =
            order.createdAt
              ? new Date(
                  order.createdAt
                ).toLocaleString(
                  "en-IN"
                )
              : "Date unavailable";


          const orderStatus =
            order.status ||
            "Pending";


          div.innerHTML = `

            <div class="order-top">

              <div>

                <strong>
                  Order #${escapeHTML(
                    id.slice(0, 8)
                  )}
                </strong>

                <div class="order-date">

                  ${orderDate}

                </div>

              </div>


              <select
                class="status-select">

                <option
                  value="Pending"
                  ${
                    orderStatus ===
                    "Pending"
                      ? "selected"
                      : ""
                  }>
                  Pending
                </option>

                <option
                  value="Confirmed"
                  ${
                    orderStatus ===
                    "Confirmed"
                      ? "selected"
                      : ""
                  }>
                  Confirmed
                </option>

                <option
                  value="Shipped"
                  ${
                    orderStatus ===
                    "Shipped"
                      ? "selected"
                      : ""
                  }>
                  Shipped
                </option>

                <option
                  value="Delivered"
                  ${
                    orderStatus ===
                    "Delivered"
                      ? "selected"
                      : ""
                  }>
                  Delivered
                </option>

                <option
                  value="Cancelled"
                  ${
                    orderStatus ===
                    "Cancelled"
                      ? "selected"
                      : ""
                  }>
                  Cancelled
                </option>

              </select>

            </div>


            <div class="customer-box">

              <strong>
                Customer
              </strong>

              <div>
                ${escapeHTML(
                  order.customerName ||
                  "Not available"
                )}
              </div>

              <div>
                ${escapeHTML(
                  order.customerPhone ||
                  "Not available"
                )}
              </div>

              <div>
                ${escapeHTML(
                  order.customerAddress ||
                  "Not available"
                )}
              </div>

            </div>


            <div class="order-products">

              ${productsHTML}

            </div>


            <div class="order-total">

              TOTAL

              <strong>

                ₹${Number(
                  order.total || 0
                ).toLocaleString(
                  "en-IN"
                )}

              </strong>

            </div>

          `;


          const statusSelect =
            div.querySelector(
              ".status-select"
            );


          statusSelect.addEventListener(
            "change",
            async (event) => {

              try {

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


                await loadStats();

              }

              catch (error) {

                console.error(
                  error
                );


                alert(
                  "Unable to update order status: " +
                  error.message
                );

              }

            }
          );


          box.appendChild(div);

        }
      );

    },

    (error) => {

      console.error(
        "Orders Error:",
        error
      );


      box.innerHTML =
        "Error loading orders: " +
        error.message;

    }
  );

}


// ============================================
// HTML ESCAPE
// ============================================

function escapeHTML(value) {

  return String(value)
    .replace(
      /&/g,
      "&amp;"
    )
    .replace(
      /</g,
      "&lt;"
    )
    .replace(
      />/g,
      "&gt;"
    )
    .replace(
      /"/g,
      "&quot;"
    )
    .replace(
      /'/g,
      "&#039;"
    );

}
