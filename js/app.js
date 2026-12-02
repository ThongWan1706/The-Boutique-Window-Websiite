
const STORAGE = {
  cart: "tbw_cart",
  promo: "tbw_promo"
};

const app = document.getElementById("app");
const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/* ---------- Storage helpers ---------- */
function load(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (v === null || v === undefined) return fallback; // nothing saved yet
    return v;
  } catch {
    return fallback;
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    toast("Storage is full — try a smaller image.");
    return false;
  }
}

/* ---------- Products ---------- */
function allProducts() {
  return DEFAULT_PRODUCTS;
}
function findProduct(id) {
  return allProducts().find((p) => p.id === id);
}
function categories() {
  return [...new Set(allProducts().map((p) => p.category))];
}

/* Does this product come in more than one colour? */
function hasColours(p) {
  return Boolean(p.variants && p.variants.length > 0);
}

/* Colour options: returns the chosen variant, or the first one, or null */
function variantOf(p, name) {
  if (!hasColours(p)) return null;
  return p.variants.find((v) => v.name === name) || p.variants[0];
}
/* "Acoustic Guitar" + "Red" -> how a cart line is named */
function lineLabel(p, variant) {
  return variant ? `${p.name} (${variant})` : p.name;
}

/* Image (for the chosen colour) or a coloured placeholder with the item's initials */
function productImage(p, cls = "", variant) {
  let image = p.image;
  const chosen = variantOf(p, variant);
  if (chosen && chosen.image) image = chosen.image; // picture for the chosen colour
  if (image) {
    return `<img class="${cls}" src="${image}" alt="${escapeHtml(lineLabel(p, variant))}" loading="lazy" />`;
  }
  const hue = [...p.name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  const initials = p.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return `<div class="placeholder ${cls}" style="--h:${hue}"><span>${initials}</span></div>`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- Cart ---------- */
function getCart() {
  // Drop entries whose product no longer exists (e.g. removed from products.js)
  return load(STORAGE.cart, []).filter((line) => findProduct(line.id));
}
function setCart(cart) {
  save(STORAGE.cart, cart);
  updateBadge();
}
/* A cart line is one product in one colour, e.g. "p1|Red" */
const lineKey = (l) => `${l.id}|${l.variant || ""}`;

function addToCart(id, qty = 1, variant) {
  const p = findProduct(id);
  const chosen = variantOf(p, variant); // default to the first colour
  variant = chosen ? chosen.name : undefined;
  const cart = getCart();
  const line = cart.find((l) => l.id === id && (l.variant || undefined) === variant);
  if (line) line.qty += qty;
  else cart.push(variant ? { id, qty, variant } : { id, qty });
  setCart(cart);
  toast(`Added ${lineLabel(p, variant)} to cart`);
}
function updateQty(key, qty) {
  let cart = getCart();
  if (qty <= 0) cart = cart.filter((l) => lineKey(l) !== key);
  else cart.find((l) => lineKey(l) === key).qty = qty;
  setCart(cart);
}
function updateBadge() {
  const count = getCart().reduce((n, l) => n + l.qty, 0);
  const badge = document.getElementById("cartBadge");
  badge.textContent = count;
  badge.classList.toggle("hidden", count === 0);
  // Cart count is also shown on the Menu button, since Cart lives inside the menu
  const menuBadge = document.getElementById("menuBadge");
  menuBadge.textContent = count;
  menuBadge.classList.toggle("hidden", count === 0);
  document.getElementById("cartSummary").textContent =
    count === 0 ? "Your cart is empty" : `${count} item${count === 1 ? "" : "s"} · ${money(calcTotals().total)}`;
}

/* ---------- Totals & promo ---------- */
function calcTotals() {
  const cart = getCart();
  const subtotal = cart.reduce((s, l) => s + findProduct(l.id).price * l.qty, 0);
  const code = load(STORAGE.promo, null);
  const promo = code && PROMO_CODES[code];

  const member = !!currentUser();
  let discount = 0;
  let freeShip = subtotal >= FREE_SHIPPING_OVER || (member && MEMBERS_FREE_SHIPPING);
  let promoNote = "";

  if (promo) {
    if (promo.membersOnly && !member) {
      // e.g. they applied it, then logged out
      promoNote = `Sign in to use the member code ${code}.`;
    } else if (subtotal < promo.minSpend) {
      promoNote = `Spend ${money(promo.minSpend - subtotal)} more to use ${code}.`;
    } else if (promo.type === "percent") {
      discount = subtotal * (promo.value / 100);
    } else if (promo.type === "fixed") {
      discount = Math.min(promo.value, subtotal);
    } else if (promo.type === "shipping") {
      freeShip = true;
    }
  }

  const shipping = cart.length === 0 || freeShip ? 0 : SHIPPING_FEE;
  const taxable = subtotal - discount;
  const tax = taxable * TAX_RATE;
  const total = taxable + shipping + tax;

  // Show the "Member perk" tag only when membership is the reason shipping is free
  const usedFreeShipCode = Boolean(promo && promo.type === "shipping");
  const memberShipping = member && MEMBERS_FREE_SHIPPING && subtotal < FREE_SHIPPING_OVER && !usedFreeShipCode;
  return { cart, subtotal, discount, shipping, tax, total, code: promo ? code : null, promo, promoNote, memberShipping };
}

function applyPromo(raw) {
  const code = raw.trim().toUpperCase();
  if (!code) return { ok: false, msg: "Please enter a promo code." };
  if (!PROMO_CODES[code]) return { ok: false, msg: `"${code}" is not a valid promo code.` };
  if (PROMO_CODES[code].membersOnly && !currentUser()) {
    return { ok: false, msg: `${code} is for members only. Sign in or create a free account to use it.` };
  }
  save(STORAGE.promo, code);
  return { ok: true, msg: `${code} applied — ${PROMO_CODES[code].label}.` };
}
function removePromo() {
  localStorage.removeItem(STORAGE.promo);
}

function summaryHtml(t, { showPromo = true } = {}) {
  return `
    <div class="summary-rows">
      <div class="row"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
      ${t.discount > 0 ? `<div class="row discount"><span>Discount (${t.code})</span><span>−${money(t.discount)}</span></div>` : ""}
      <div class="row"><span>Shipping${t.memberShipping ? ` <span class="member-tag">Member perk</span>` : ""}</span><span>${t.shipping === 0 ? "FREE" : money(t.shipping)}</span></div>
      <div class="row"><span>GST (${Math.round(TAX_RATE * 100)}%)</span><span>${money(t.tax)}</span></div>
      <div class="row total"><span>Total</span><span>${money(t.total)}</span></div>
    </div>
    ${showPromo ? promoBoxHtml(t) : ""}
  `;
}

function promoBoxHtml(t) {
  if (t.code) {
    return `
      <div class="promo applied">
        <div>
          <strong>${t.code}</strong> — ${t.promo.label}
          ${t.promoNote ? `<p class="promo-msg warn">${t.promoNote}</p>` : ""}
        </div>
        <button class="link-btn" data-action="remove-promo">Remove</button>
      </div>`;
  }
  return `
    <form class="promo" data-action="promo-form">
      <label for="promoInput">Promo code</label>
      <div class="promo-row">
        <input id="promoInput" type="text" placeholder="e.g. WELCOME10" autocomplete="off" />
        <button type="submit" class="btn btn-outline">Apply</button>
      </div>
      <p class="promo-msg" id="promoMsg"></p>
      ${
        currentUser()
          ? `<p class="promo-tip">Member tip: use <strong>MEMBER15</strong> for 15% off.</p>`
          : `<p class="promo-tip"><a href="#membership" class="link-btn">Members</a> get free shipping and 15% off.</p>`
      }
    </form>`;
}

/* =========================================================
   Pages
   ========================================================= */

function pageHome() {
  const featured = allProducts().filter((p) => p.featured).slice(0, 4);
  return `
    <section class="hero">
      <div class="hero-text">
        <p class="eyebrow">New season collection</p>
        <h1>Find the instrument that sounds like <em>you</em>.</h1>
        <p>Hand-picked guitars, keys, percussion and wind instruments — delivered to your door.</p>
        <div class="hero-actions">
          <a href="#shop" class="btn">Shop now</a>
        </div>
        <p class="hero-promo">Use code <strong>WELCOME10</strong> for 10% off your first order.</p>
      </div>
      <div class="hero-art">
        <button type="button" class="note n1" data-depth="18" data-tone="0" aria-label="Play a note"><span>♪</span></button>
        <button type="button" class="note n2" data-depth="34" data-tone="2" aria-label="Play a chord"><span>♫</span></button>
        <button type="button" class="note n3" data-depth="10" data-tone="4" aria-label="Play a note"><span>♩</span></button>
        <p class="hero-hint">Tap the notes, or anywhere here, to play ♪</p>
      </div>
    </section>

    <section>
      <h2 class="section-title">Shop by category</h2>
      <div class="cat-grid">
        ${categories().map((c) => `<a href="#shop" class="cat-card" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</a>`).join("")}
      </div>
    </section>

    <section>
      <div class="section-head">
        <h2 class="section-title">Featured</h2>
        <a href="#shop" class="link-btn">View all →</a>
      </div>
      <div class="grid">${featured.map(cardHtml).join("")}</div>
    </section>

    ${memberBannerHtml()}

    <section class="perks">
      <div><strong>Free shipping</strong><span>on orders over ${money(FREE_SHIPPING_OVER)} — or always, for members</span></div>
      <div><strong>30-day returns</strong><span>no questions asked</span></div>
      <div><strong>Secure checkout</strong><span>your details stay safe</span></div>
    </section>
  `;
}

let shopFilter = { cat: "All", q: "", sort: "featured" };

function pageShop() {
  const cats = ["All", ...categories()];
  return `
    <div class="page-head">
      <h1>Shop</h1>
      <p>${allProducts().length} items</p>
    </div>
    <div class="shop-layout">
      <aside class="shop-menu">
        <h3>Categories</h3>
        <ul>
          ${cats
            .map(
              (c) => `<li><button class="cat-btn ${c === shopFilter.cat ? "active" : ""}" data-action="filter-cat" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button></li>`
            )
            .join("")}
        </ul>
      </aside>
      <div>
        <div class="toolbar">
          <input type="search" id="searchInput" placeholder="Search items…" value="${escapeHtml(shopFilter.q)}" />
          <select id="sortSelect">
            <option value="featured">Sort: Featured</option>
            <option value="low">Price: Low to high</option>
            <option value="high">Price: High to low</option>
            <option value="name">Name: A–Z</option>
          </select>
        </div>
        <div class="grid" id="productGrid"></div>
      </div>
    </div>
  `;
}

function renderProductGrid() {
  const grid = document.getElementById("productGrid");
  if (!grid) return;
  let items = allProducts();
  if (shopFilter.cat !== "All") items = items.filter((p) => p.category === shopFilter.cat);
  if (shopFilter.q) {
    const q = shopFilter.q.toLowerCase();
    items = items.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }
  if (shopFilter.sort === "low") items.sort((a, b) => a.price - b.price);
  if (shopFilter.sort === "high") items.sort((a, b) => b.price - a.price);
  if (shopFilter.sort === "name") items.sort((a, b) => a.name.localeCompare(b.name));
  if (shopFilter.sort === "featured") items.sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));

  grid.innerHTML = items.length ? items.map(cardHtml).join("") : `<p class="empty">No items match your search.</p>`;
}

function cardHtml(p) {
  return `
    <article class="card">
      <a href="#item/${p.id}" class="card-img">${productImage(p)}</a>
      <div class="card-body">
        <span class="tag">${escapeHtml(p.category)}</span>
        <h3><a href="#item/${p.id}">${escapeHtml(p.name)}</a></h3>
        ${
          hasColours(p)
            ? `<a href="#item/${p.id}" class="card-swatches" title="${p.variants.length} colours available">
                ${p.variants.map((v) => `<span style="--c:${v.swatch}" aria-hidden="true"></span>`).join("")}
                <small>${p.variants.length} colours</small>
              </a>`
            : ""
        }
        <div class="card-foot">
          <span class="price">${money(p.price)}</span>
          <button class="btn btn-sm" data-action="add" data-id="${p.id}">Add to cart</button>
        </div>
      </div>
    </article>`;
}

function pageItem(id) {
  const p = findProduct(id);
  if (!p) return `<div class="empty-state"><h1>Item not found</h1><a href="#shop" class="btn">Back to shop</a></div>`;
  const related = allProducts().filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
  return `
    <a href="#shop" class="back-link">← Back to shop</a>
    <section class="item">
      <div class="item-img" id="itemImg">${productImage(p)}</div>
      <div class="item-info">
        <span class="tag">${escapeHtml(p.category)}</span>
        <h1>${escapeHtml(p.name)}</h1>
        <p class="price big">${money(p.price)}</p>
        <p class="desc">${escapeHtml(p.description)}</p>
        ${
          hasColours(p)
            ? `<div class="colour-pick">
                <p>Colour: <strong id="colourName">${escapeHtml(p.variants[0].name)}</strong></p>
                <div class="swatches" role="radiogroup" aria-label="Colour">
                  ${p.variants
                    .map(
                      (v, i) => `<button type="button" class="swatch ${i === 0 ? "selected" : ""}" role="radio"
                        aria-checked="${i === 0}" aria-label="${escapeHtml(v.name)}" title="${escapeHtml(v.name)}"
                        style="--c:${v.swatch}" data-action="pick-colour" data-id="${p.id}" data-variant="${escapeHtml(v.name)}"></button>`
                    )
                    .join("")}
                </div>
              </div>`
            : ""
        }
        <div class="qty-add">
          <div class="qty">
            <button type="button" data-action="item-qty" data-delta="-1" aria-label="Decrease">−</button>
            <input id="itemQty" type="number" min="1" value="1" />
            <button type="button" data-action="item-qty" data-delta="1" aria-label="Increase">+</button>
          </div>
          <button class="btn" data-action="add-qty" data-id="${p.id}">Add to cart</button>
        </div>
        <ul class="item-perks">
          <li>Free shipping on orders over ${money(FREE_SHIPPING_OVER)}</li>
          <li>30-day returns</li>
        </ul>
      </div>
    </section>
    ${related.length ? `<section><h2 class="section-title">You may also like</h2><div class="grid">${related.map(cardHtml).join("")}</div></section>` : ""}
  `;
}

function pageCart() {
  const t = calcTotals();
  if (t.cart.length === 0) {
    return `<div class="empty-state"><h1>Your cart is empty</h1><p>Looks like you haven't added anything yet.</p><a href="#shop" class="btn">Start shopping</a></div>`;
  }
  return `
    <div class="page-head"><h1>Your cart</h1></div>
    <div class="cart-layout">
      <div class="cart-lines">
        ${t.cart
          .map((l) => {
            const p = findProduct(l.id);
            const key = escapeHtml(lineKey(l));
            return `
            <div class="cart-line">
              <a href="#item/${p.id}" class="thumb">${productImage(p, "", l.variant)}</a>
              <div class="line-info">
                <a href="#item/${p.id}"><strong>${escapeHtml(p.name)}</strong></a>
                ${l.variant ? `<span class="muted">Colour: ${escapeHtml(l.variant)}</span>` : ""}
                <span class="muted">${money(p.price)} each</span>
                <button class="link-btn danger" data-action="remove" data-key="${key}">Remove</button>
              </div>
              <div class="qty">
                <button data-action="qty" data-key="${key}" data-qty="${l.qty - 1}" aria-label="Decrease">−</button>
                <span>${l.qty}</span>
                <button data-action="qty" data-key="${key}" data-qty="${l.qty + 1}" aria-label="Increase">+</button>
              </div>
              <div class="line-total">${money(p.price * l.qty)}</div>
            </div>`;
          })
          .join("")}
        <a href="#shop" class="back-link">← Continue shopping</a>
      </div>
      <aside class="summary">
        <h2>Order summary</h2>
        ${summaryHtml(t)}
        <a href="#checkout" class="btn btn-block">Proceed to checkout</a>
      </aside>
    </div>
  `;
}

function pageCheckout() {
  const t = calcTotals();
  if (t.cart.length === 0) {
    location.hash = "#cart";
    return "";
  }
  return `
    <div class="page-head"><h1>Checkout</h1></div>
    <div class="cart-layout">
      <form class="checkout-form" id="checkoutForm" novalidate>
        ${
          currentUser()
            ? `<p class="signed-in-note">Signed in as <strong>${escapeHtml(currentUser().email)}</strong></p>`
            : `<p class="signed-in-note">Have an account? <a href="#signin" class="link-btn" data-action="signin-from-checkout">Sign in</a> for a faster checkout.</p>`
        }
        <fieldset>
          <legend>Contact</legend>
          <label>Full name<input name="name" required /></label>
          <label>Email<input name="email" type="email" required /></label>
          <label>Phone<input name="phone" type="tel" /></label>
        </fieldset>
        <fieldset>
          <legend>Delivery address</legend>
          <label>Address<input name="address" required /></label>
          <div class="two">
            <label>Unit / Apt<input name="unit" /></label>
            <label>Postal code<input name="postal" required pattern="\\d{6}" placeholder="6 digits" /></label>
          </div>
        </fieldset>
        <fieldset>
          <legend>Payment</legend>
          <div class="pay-options">
            <label class="radio"><input type="radio" name="pay" value="card" checked /> Card</label>
            <label class="radio"><input type="radio" name="pay" value="paynow" /> PayNow</label>
            <label class="radio"><input type="radio" name="pay" value="cod" /> Cash on delivery</label>
          </div>
          <div id="cardFields">
            <label>Name on card<input name="cardName" /></label>
            <label>Card number<input name="cardNumber" inputmode="numeric" placeholder="1234 5678 9012 3456" maxlength="19" /></label>
            <div class="two">
              <label>Expiry<input name="cardExp" placeholder="MM/YY" maxlength="5" /></label>
              <label>CVV<input name="cardCvv" inputmode="numeric" maxlength="4" /></label>
            </div>
          </div>
          <p class="muted small">Demo store — no real payment is taken.</p>
        </fieldset>
        <button type="submit" class="btn btn-block">Place order · ${money(t.total)}</button>
      </form>
      <aside class="summary">
        <h2>Order summary</h2>
        <ul class="mini-lines">
          ${t.cart
            .map((l) => {
              const p = findProduct(l.id);
              return `<li><span class="mini-thumb">${productImage(p, "", l.variant)}<b>${l.qty}</b></span><span>${escapeHtml(lineLabel(p, l.variant))}</span><span>${money(p.price * l.qty)}</span></li>`;
            })
            .join("")}
        </ul>
        ${summaryHtml(t)}
        <a href="#cart" class="back-link">← Edit cart</a>
      </aside>
    </div>
  `;
}

function pageSuccess() {
  const order = load("tbw_last_order", null);
  if (!order) return `<div class="empty-state"><h1>No recent order</h1><a href="#shop" class="btn">Shop now</a></div>`;
  return `
    <div class="empty-state success">
      <div class="check">✓</div>
      <h1>Thank you, ${escapeHtml(order.name)}!</h1>
      <p>Your order <strong>#${order.id}</strong> has been placed.</p>
      <p>Total paid: <strong>${money(order.total)}</strong></p>
      <p class="email-status" id="emailStatus" aria-live="polite">${emailStatusHtml(order)}</p>
      <a href="#shop" class="btn">Continue shopping</a>
    </div>`;
}

/* =========================================================
   Router
   ========================================================= */
function render() {
  const hash = location.hash.slice(1) || "home";
  const [route, param] = hash.split("/");

  const pages = {
    home: pageHome,
    shop: pageShop,
    item: () => pageItem(param),
    cart: pageCart,
    checkout: pageCheckout,
    success: pageSuccess,
    signin: pageSignIn,
    signup: pageSignUp,
    forgot: pageForgot,
    profile: pageProfile,
    membership: pageMembership,
    logout: pageLogout
  };
  app.innerHTML = (pages[route] || pageHome)();
  renderAuthNav();

  // Active nav link
  const navRoute = { item: "shop", signup: "signin", forgot: "signin", logout: "profile" }[route] || route;
  document.querySelectorAll("#mainNav a, #authNav a").forEach((a) => {
    a.classList.toggle("active", a.dataset.link === navRoute);
  });
  closeMenu();
  window.scrollTo(0, 0);

  if (route === "home") initHero();
  if (route === "shop") {
    document.getElementById("sortSelect").value = shopFilter.sort;
    renderProductGrid();
  }
  if (route === "checkout") initCheckout();
  if (["signin", "signup", "forgot", "profile"].includes(route)) initAuthPage(route);
}

/* =========================================================
   Events (delegated)
   ========================================================= */
app.addEventListener("click", (e) => {
  // Category links (home page) set the shop filter
  const catLink = e.target.closest("[data-cat]");
  if (catLink && catLink.tagName === "A") shopFilter = { ...shopFilter, cat: catLink.dataset.cat, q: "" };

  const el = e.target.closest("[data-action]");
  if (!el) return;
  const { action, id } = el.dataset;

  switch (action) {
    case "signin-from-checkout":
      sessionStorage.setItem("tbw_redirect", "#checkout");
      break;
    case "add":
      addToCart(id);
      break;
    case "add-qty": {
      const qty = Math.max(1, parseInt(document.getElementById("itemQty").value) || 1);
      const selected = document.querySelector(".swatch.selected");
      const colour = selected ? selected.dataset.variant : undefined;
      addToCart(id, qty, colour);
      break;
    }
    case "pick-colour": {
      const p = findProduct(id);
      const v = variantOf(p, el.dataset.variant);
      document.querySelectorAll(".swatch").forEach((s) => {
        s.classList.toggle("selected", s === el);
        s.setAttribute("aria-checked", s === el);
      });
      document.getElementById("colourName").textContent = v.name;
      document.getElementById("itemImg").innerHTML = productImage(p, "", v.name);
      break;
    }
    case "item-qty": {
      const input = document.getElementById("itemQty");
      input.value = Math.max(1, (parseInt(input.value) || 1) + parseInt(el.dataset.delta));
      break;
    }
    case "qty":
      updateQty(el.dataset.key, parseInt(el.dataset.qty));
      render();
      break;
    case "remove":
      updateQty(el.dataset.key, 0);
      render();
      break;
    case "remove-promo":
      removePromo();
      render();
      break;
    case "filter-cat":
      shopFilter.cat = el.dataset.cat;
      document.querySelectorAll(".cat-btn").forEach((b) => b.classList.toggle("active", b === el));
      renderProductGrid();
      break;
  }
});

app.addEventListener("submit", (e) => {
  if (e.target.matches("[data-action='promo-form']")) {
    e.preventDefault();
    const res = applyPromo(document.getElementById("promoInput").value);
    if (res.ok) {
      render();
      toast(res.msg);
    } else {
      const msg = document.getElementById("promoMsg");
      msg.textContent = res.msg;
      msg.className = "promo-msg error";
    }
  }
});

app.addEventListener("input", (e) => {
  if (e.target.id === "searchInput") {
    shopFilter.q = e.target.value;
    renderProductGrid();
  }
});
app.addEventListener("change", (e) => {
  if (e.target.id === "sortSelect") {
    shopFilter.sort = e.target.value;
    renderProductGrid();
  }
});

/* ---------- Checkout ---------- */
function initCheckout() {
  const form = document.getElementById("checkoutForm");
  const cardFields = document.getElementById("cardFields");
  const cardInputs = cardFields.querySelectorAll("input");

  const syncPay = () => {
    const isCard = form.pay.value === "card";
    cardFields.hidden = !isCard;
    cardInputs.forEach((i) => (i.required = isCard));
  };
  const user = currentUser();
  if (user) {
    form.name.value = user.name;
    form.email.value = user.email;
  }

  form.querySelectorAll("input[name='pay']").forEach((r) => r.addEventListener("change", syncPay));
  syncPay();

  // Light formatting for card number / expiry
  form.cardNumber.addEventListener("input", (e) => {
    e.target.value = e.target.value.replace(/\D/g, "").slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
  });
  form.cardExp.addEventListener("input", (e) => {
    const v = e.target.value.replace(/\D/g, "").slice(0, 4);
    e.target.value = v.length > 2 ? v.slice(0, 2) + "/" + v.slice(2) : v;
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    form.classList.add("validated");
    if (!form.checkValidity()) {
      form.querySelector(":invalid").focus();
      return toast("Please fill in the highlighted fields.");
    }
    const t = calcTotals();
    const user = currentUser();
    const account = user ? user.email : null;
    const order = {
      id: Math.random().toString(36).slice(2, 8).toUpperCase(),
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      // The confirmation goes to the account holder; guests get it at the email they typed
      emailTo: account || form.email.value.trim(),
      emailStatus: "sending",
      total: t.total,
      totals: { subtotal: t.subtotal, discount: t.discount, code: t.code, shipping: t.shipping, tax: t.tax },
      date: Date.now(),
      items: t.cart.map((l) => {
        const p = findProduct(l.id);
        return { name: lineLabel(p, l.variant), qty: l.qty, price: p.price };
      }),
      address: [form.address.value.trim(), form.unit.value.trim(), `Singapore ${form.postal.value.trim()}`].filter(Boolean).join(", "),
      payment: form.pay.value,
      account
    };
    save("tbw_last_order", order);
    // Members: save the order to Firebase (orders/<uid>/<orderId>) for their order history
    if (order.account) {
      FB.saveOrder(order).catch((err) => toast("Order placed, but it couldn't be saved to your account: " + FB.errorMessage(err)));
    }
    setCart([]);
    removePromo();
    location.hash = "#success";
    // Send the confirmation email in the background; the success page shows its progress
    sendOrderEmail(order).then((result) => setOrderEmailStatus(order.id, result));
  });
}

/* =========================================================
   Header menu, toast, init
   ========================================================= */
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle.addEventListener("click", () => {
  const open = mainNav.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", open);
});
// Close the menu when clicking outside it, or pressing Escape
document.addEventListener("click", (e) => {
  if (mainNav.classList.contains("open") && !e.target.closest(".menu-wrap")) closeMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && mainNav.classList.contains("open")) {
    closeMenu();
    menuToggle.focus();
  }
});
function closeMenu() {
  mainNav.classList.remove("open");
  menuToggle.setAttribute("aria-expanded", "false");
}
mainNav.addEventListener("click", (e) => {
  // Clicking "Shop" in the menu resets the filter
  if (e.target.closest("[data-link='shop']")) {
    shopFilter = { cat: "All", q: "", sort: "featured" };
    if (location.hash === "#shop") render(); // no hashchange fires when already on the page
  }
});

let toastTimer;
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2200);
}

document.getElementById("year").textContent = new Date().getFullYear();
window.addEventListener("hashchange", render);
updateBadge();
render();
