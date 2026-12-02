
const MEMBER_BENEFITS = [
  {
    icon: "truck",
    title: "Free shipping, always",
    text: "Every order ships free for members — no minimum spend.",
    highlight: true
  },
  {
    icon: "tag",
    title: "15% off with MEMBER15",
    text: "Use code MEMBER15 at checkout for 15% off your order.",
    highlight: true
  },
  {
    icon: "star",
    title: "Early access",
    text: "Shop new arrivals and sales before everyone else.",
    highlight: true
  },
  {
    icon: "gift",
    title: "Birthday treat",
    text: "A special voucher in your inbox during your birthday month."
  },
  {
    icon: "wrench",
    title: "Free instrument setup",
    text: "A complimentary setup and tune-up for every instrument you buy."
  },
  {
    icon: "receipt",
    title: "Order history & faster checkout",
    text: "Your details are saved, and every order is tracked in your profile."
  }
];

const MEMBER_FAQ = [
  ["Is membership free?", "Yes. Creating an account is completely free, and there's no subscription."],
  ["How do I use my 15% discount?", "Sign in, then enter MEMBER15 in the promo code box in your cart."],
  ["Can I combine MEMBER15 with other codes?", "One promo code can be used per order. Free member shipping applies on top of any code."],
  ["How do I cancel?", "You can simply stop using your account at any time — there's nothing to cancel."]
];

const ICONS = {
  truck: '<path d="M3 6h11v9H3zM14 9h4l3 3v3h-7" /><circle cx="7" cy="17" r="2" /><circle cx="17" cy="17" r="2" />',
  tag: '<path d="M3 12V4h8l10 10-8 8z" /><circle cx="7.5" cy="8.5" r="1.5" />',
  star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" />',
  gift: '<path d="M4 11h16v10H4zM3 7h18v4H3zM12 7v14M12 7c-1.5-3-5-3-5-1s3 1 5 1zm0 0c1.5-3 5-3 5-1s-3 1-5 1z" />',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.1L3 17.7 6.3 21l6.3-6.3a4 4 0 0 0 5.1-5.4l-2.6 2.6-2.4-.6-.6-2.4z" />',
  receipt: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM8 8h8M8 12h8M8 16h5" />'
};
function icon(name) {
  return `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

/* ---------- Homepage section ---------- */
function memberBannerHtml() {
  const user = currentUser();
  const perks = MEMBER_BENEFITS.filter((b) => b.highlight);

  return `
    <section class="member-banner">
      <div class="member-copy">
        <p class="eyebrow">Swee Lee Members</p>
        ${
          user
            ? `<h2>You're a member, ${escapeHtml(user.name.split(" ")[0])}!</h2>
               <p>Your perks are active. Don't forget code <strong>MEMBER15</strong> for 15% off.</p>`
            : `<h2>Join free and unlock member perks.</h2>
               <p>Sign up in under a minute — no fees, no subscription.</p>`
        }
        <ul class="member-perks">
          ${perks.map((b) => `<li>${icon(b.icon)}<span>${escapeHtml(b.title)}</span></li>`).join("")}
        </ul>
        <div class="member-actions">
          ${
            user
              ? `<a href="#shop" class="btn">Shop now</a>`
              : `<a href="#signup" class="btn">Sign up — it's free</a>`
          }
          <a href="#membership" class="btn btn-outline">See all benefits</a>
        </div>
      </div>
      <div class="member-card" aria-hidden="true">
        <span class="card-chip"></span>
        <span class="card-brand"><img src="images/logo.png" alt="Swee Lee" onerror="this.replaceWith('Swee Lee')" /></span>
        <span class="card-name">${user ? escapeHtml(user.name) : "Your name here"}</span>
        <span class="card-label">MEMBER</span>
      </div>
    </section>`;
}

/* ---------- #membership page ---------- */
function pageMembership() {
  const user = currentUser();
  return `
    <section class="member-hero">
      <p class="eyebrow">Membership</p>
      <h1>More music, more perks.</h1>
      <p>Membership is free. Create an account and these benefits apply straight away.</p>
      <div class="member-actions center">
        ${
          user
            ? `<span class="member-status">✓ You're a member</span><a href="#shop" class="btn">Start shopping</a>`
            : `<a href="#signup" class="btn">Become a member</a><a href="#signin" class="btn btn-outline">I already have an account</a>`
        }
      </div>
    </section>

    <section>
      <h2 class="section-title">Member benefits</h2>
      <div class="benefit-grid">
        ${MEMBER_BENEFITS.map(
          (b) => `
          <article class="benefit">
            <div class="benefit-icon">${icon(b.icon)}</div>
            <h3>${escapeHtml(b.title)}</h3>
            <p>${escapeHtml(b.text)}</p>
          </article>`
        ).join("")}
      </div>
    </section>

    <section class="compare">
      <h2 class="section-title">Guest vs member</h2>
      <table>
        <thead><tr><th></th><th>Guest</th><th class="is-member">Member</th></tr></thead>
        <tbody>
          <tr><td>Shipping</td><td>${money(SHIPPING_FEE)} (free over ${money(FREE_SHIPPING_OVER)})</td><td class="is-member">Always free</td></tr>
          <tr><td>MEMBER15 — 15% off</td><td>—</td><td class="is-member">✓</td></tr>
          <tr><td>Early access to sales</td><td>—</td><td class="is-member">✓</td></tr>
          <tr><td>Birthday treat</td><td>—</td><td class="is-member">✓</td></tr>
          <tr><td>Free instrument setup</td><td>—</td><td class="is-member">✓</td></tr>
          <tr><td>Order history</td><td>—</td><td class="is-member">✓</td></tr>
        </tbody>
      </table>
    </section>

    <section>
      <h2 class="section-title">How it works</h2>
      <ol class="steps">
        <li><strong>Sign up</strong><span>Create a free account with your name and email.</span></li>
        <li><strong>Sign in</strong><span>Your perks switch on as soon as you're signed in.</span></li>
        <li><strong>Save</strong><span>Free shipping applies automatically — add MEMBER15 at checkout.</span></li>
      </ol>
    </section>

    <section class="faq">
      <h2 class="section-title">Questions</h2>
      ${MEMBER_FAQ.map(([q, a]) => `<details><summary>${escapeHtml(q)}</summary><p>${escapeHtml(a)}</p></details>`).join("")}
    </section>

    ${
      user
        ? ""
        : `<section class="member-cta">
            <h2>Ready to join?</h2>
            <p>It's free and takes less than a minute.</p>
            <a href="#signup" class="btn">Create my free account</a>
          </section>`
    }`;
}
