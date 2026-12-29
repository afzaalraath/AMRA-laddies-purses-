
import {
  db,
  collection,
  getDocs
} from "./firebase.js";

// ===================================
// 1. DEFAULT PRODUCTS
// ===================================

let P = [
  ['Amber Chain Tote', 2000, 'amber-chain-tote.jpg'],
  ['Burgundy Bloom Tote', 2000, 'burgundy-floral-tote.jpg'],
  ['Monochrome Icon Tote', 2000, 'monochrome-classic-tote.jpg'],
  ['Nude Elegance Tote', 2000, 'nude-elegance-tote.jpg'],
  ['Blush Croc Handbag', 2000, 'blush-croc-handbag.jpg'],
  ['Burgundy Luxe Handbag', 2000, 'burgundy-croc-handbag.jpg'],
  ['Golden Girl Art Tote', 2500, 'golden-girl-art-tote.jpg']
];

// ===================================
// 2. CART
// ===================================

let C = [];

try {
  C = JSON.parse(localStorage.getItem('amraCart') || '[]');
  if (!Array.isArray(C)) C = [];
} catch {
  C = [];
}

const m = n => 'Rs. ' + Number(n).toLocaleString('en-PK');

const deliveryCharge = 250;

// ===================================
// 3. LOAD FIREBASE PRODUCTS
// ===================================

async function loadProducts() {
  try {
    const snap = await getDocs(collection(db, "products"));

    if (!snap.empty) {
      P = snap.docs.map(d => {
        const data = d.data();

        return [
          data.name,
          Number(data.price),
          data.image
        ];
      }).filter(p =>
        p[0] && Number.isFinite(p[1]) && p[2]
      );
    }

  } catch (error) {
    console.error("Firebase error:", error);
    console.log("Using default products.");
  }

  products('featured', 4);
  products('shop');
  products('allproducts');

  render();
}

// ===================================
// 4. DISPLAY PRODUCTS
// ===================================

function products(id, limit) {
  const e = document.getElementById(id);

  if (!e) return;

  e.innerHTML = P.slice(0, limit || P.length)
    .map((p, i) => `
      <div class="product">

        <img
          src="${p[2]}"
          alt="${p[0]}"
          onerror="this.style.display='none'"
        >

        <div class="pi">

          <div class="pt">
            <b>${p[0]}</b>
            <span class="price">${m(p[1])}</span>
          </div>

          <button
            class="buy-now"
            onclick="buyNow(${i})">
            Buy Now
          </button>

          <button
            class="add-cart"
            onclick="add(${i})">
            Add to Cart
          </button>

        </div>
      </div>
    `).join('');
}

// ===================================
// 5. ADD TO CART
// ===================================

function add(i) {
  if (!P[i]) return;

  let item = C.find(x => x.i === i);

  if (item) {
    item.q++;
  } else {
    C.push({
      i: i,
      q: 1
    });
  }

  save();
  openCart();
  toast('Added to cart!');
}

// ===================================
// 6. BUY NOW
// ===================================

function buyNow(i) {
  if (!P[i]) return;

  C = [{
    i: i,
    q: 1
  }];

  save();
  order();
}

// ===================================
// 7. SAVE CART
// ===================================

function save() {
  localStorage.setItem(
    'amraCart',
    JSON.stringify(C)
  );

  render();
}

// ===================================
// 8. RENDER CART
// ===================================

function render() {

  C = C.filter(x =>
    P[x.i] &&
    Number.isInteger(x.q) &&
    x.q > 0
  );

  let count = C.reduce(
    (s, x) => s + x.q,
    0
  );

  let subtotal = C.reduce(
    (s, x) => s + P[x.i][1] * x.q,
    0
  );

  let delivery = C.length ? deliveryCharge : 0;

  document.querySelectorAll('.badge').forEach(x => {
    x.textContent = count;
  });

  const e = document.getElementById('items');

  if (e) {
    e.innerHTML = C.length
      ? C.map(x => `
        <div class="item">

          <img
            src="${P[x.i][2]}"
            alt="${P[x.i][0]}"
          >

          <div>
            <b>${P[x.i][0]}</b>

            <br>

            <small>${m(P[x.i][1])}</small>

            <br>

            <button onclick="qty(${x.i}, -1)">−</button>

            ${x.q}

            <button onclick="qty(${x.i}, 1)">+</button>
          </div>

          <b>${m(P[x.i][1] * x.q)}</b>

        </div>
      `).join('')
      : '<p class="muted">Your cart is empty.</p>';
  }

  const values = {
    sub: subtotal,
    del: delivery,
    total: subtotal + delivery
  };

  Object.keys(values).forEach(id => {
    const el = document.getElementById(id);

    if (el) {
      el.textContent = m(values[id]);
    }
  });
}

// ===================================
// 9. CHANGE QUANTITY
// ===================================

function qty(i, d) {

  const item = C.find(x => x.i === i);

  if (!item) return;

  item.q += d;

  if (item.q <= 0) {
    C = C.filter(x => x.i !== i);
  }

  save();
}

// ===================================
// 10. OPEN CART
// ===================================

function openCart() {

  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('overlay');

  if (drawer) drawer.classList.add('open');

  if (overlay) overlay.classList.add('show');

  render();
}

// ===================================
// 11. CLOSE CART
// ===================================

function closeCart() {

  const drawer = document.getElementById('drawer');
  const overlay = document.getElementById('overlay');

  if (drawer) drawer.classList.remove('open');

  if (overlay) overlay.classList.remove('show');
}

// ===================================
// 12. ORDER FORM
// ===================================

function order() {

  if (!C.length) {
    toast('Your cart is empty!');
    return;
  }

  const modal = document.getElementById('modal');

  if (!modal) {
    toast('Checkout is not available on this page.');
    return;
  }

  closeCart();

  let details = C.map(x =>
    `${P[x.i][0]} x ${x.q} = ${m(P[x.i][1] * x.q)}`
  ).join('\n');

  let subtotal = C.reduce(
    (s, x) => s + P[x.i][1] * x.q,
    0
  );

  const detailInput = document.getElementById('details');
  const totalInput = document.getElementById('ototal');

  if (detailInput) detailInput.value = details;

  if (totalInput) {
    totalInput.value = m(subtotal + deliveryCharge);
  }

  modal.classList.add('show');
}

// ===================================
// 13. CLOSE MODAL
// ===================================

function closeModal() {

  const modal = document.getElementById('modal');

  if (modal) modal.classList.remove('show');
}

// ===================================
// 14. TOAST MESSAGE
// ===================================

let toastTimer;

function toast(message) {

  const e = document.getElementById('toast');

  if (!e) return;

  e.textContent = message;
  e.classList.add('show');

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    e.classList.remove('show');
  }, 2000);
}

// ===================================
// 15. CHECKOUT SUBMISSION
// ===================================

function setupForm() {

  const f = document.getElementById('form');

  if (!f) return;

  f.addEventListener('submit', async e => {

    e.preventDefault();

    if (!C.length) {
      toast('Your cart is empty!');
      return;
    }

    const button = f.querySelector('[type="submit"]');

    if (button) {
      button.disabled = true;
      button.textContent = 'Sending Order...';
    }

    try {

      const response = await fetch(f.action, {
        method: 'POST',
        body: new FormData(f),
        headers: {
          Accept: 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Order submission failed');
      }

      C = [];
      save();

      f.innerHTML = `
        <h2>Order Received! ✓</h2>
        <p>Your order has been sent to AMRA.</p>
        <p>We will contact you for confirmation.</p>
      `;

    } catch (error) {

      console.error(error);

      toast('Could not send order. Try again.');

      if (button) {
        button.disabled = false;
        button.textContent = 'Send Order';
      }
    }
  });
}

// ===================================
// 16. INITIALIZE WEBSITE
// ===================================

document.addEventListener('DOMContentLoaded', () => {

  render();

  setupForm();

  loadProducts();

});

// ===================================
// 17. MAKE FUNCTIONS AVAILABLE
// ===================================

window.products = products;
window.add = add;
window.buyNow = buyNow;
window.qty = qty;
window.openCart = openCart;
window.closeCart = closeCart;
window.order = order;
window.closeModal = closeModal;
window.toast = toast;

