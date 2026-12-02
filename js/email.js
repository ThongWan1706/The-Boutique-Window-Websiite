
const EMAIL_CONFIG = {
  serviceId: "",  // e.g. "service_abc123"   (Email Services page)
  templateId: "", // e.g. "template_xyz789"  (Email Templates page)
  publicKey: ""   // e.g. "AbCdEfGh12345"    (Account > General > Public Key)
};

const EMAILJS_SDK = "https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js";

function emailConfigured() {
  return Boolean(EMAIL_CONFIG.serviceId && EMAIL_CONFIG.templateId && EMAIL_CONFIG.publicKey);
}

/* Load the EmailJS library only when it's first needed */
let emailjsReady;
function loadEmailJS() {
  if (emailjsReady) return emailjsReady; // already loading / loaded
  emailjsReady = new Promise((resolve, reject) => {
    if (window.emailjs) return resolve(window.emailjs);
    const s = document.createElement("script");
    s.src = EMAILJS_SDK;
    s.onload = () => resolve(window.emailjs);
    s.onerror = () => {
      emailjsReady = null; // allow a retry later
      reject(new Error("Couldn't load the email service. Check your internet connection."));
    };
    document.head.appendChild(s);
  });
  return emailjsReady;
}

/* ---------- The email itself (inline styles, so it looks right in Gmail/Outlook) ---------- */
function orderEmailHtml(order) {
  const e = escapeHtml;
  const date = new Date(order.date).toLocaleString("en-SG", { dateStyle: "long", timeStyle: "short" });
  const row = (label, value, style = "") =>
    `<tr><td style="padding:6px 0;color:#7a7166;${style}">${label}</td><td style="padding:6px 0;text-align:right;${style}">${value}</td></tr>`;

  const items = order.items
    .map(
      (i) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #eee5d8;">
          <strong style="color:#1f1b16;">${e(i.name)}</strong><br>
          <span style="color:#7a7166;font-size:13px;">Qty ${i.qty}${i.price != null ? ` × ${money(i.price)}` : ""}</span>
        </td>
        <td style="padding:12px 0;border-bottom:1px solid #eee5d8;text-align:right;vertical-align:top;">
          ${i.price != null ? money(i.price * i.qty) : ""}
        </td>
      </tr>`
    )
    .join("");

  const t = order.totals;
  const totals = t
    ? `
      ${row("Subtotal", money(t.subtotal))}
      ${t.discount > 0 ? row(`Discount (${e(t.code)})`, "−" + money(t.discount), "color:#2f7d4f;") : ""}
      ${row("Shipping", t.shipping === 0 ? "FREE" : money(t.shipping))}
      ${row(`GST (${Math.round(TAX_RATE * 100)}%)`, money(t.tax))}
      <tr><td style="padding:12px 0 0;border-top:2px solid #1f1b16;font-size:17px;"><strong>Total</strong></td>
          <td style="padding:12px 0 0;border-top:2px solid #1f1b16;font-size:17px;text-align:right;"><strong>${money(order.total)}</strong></td></tr>`
    : row("Total", money(order.total), "font-weight:700;");

  const payLabel = { card: "Card", paynow: "PayNow", cod: "Cash on delivery" }[order.payment] || "";

  return `<!DOCTYPE html>
<html><body style="margin:0;padding:0;background:#f6f2e9;font-family:Arial,Helvetica,sans-serif;color:#1f1b16;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f2e9;padding:24px 12px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;">
        <tr><td style="background:#1f1b16;padding:22px 28px;">
          <span style="color:#ffffff;font-size:24px;font-weight:900;letter-spacing:1px;">SWEE LEE</span>
        </td></tr>
        <tr><td style="padding:28px;">
          <h1 style="margin:0 0 8px;font-size:22px;">Thanks for your order, ${e(order.name.split(" ")[0])}!</h1>
          <p style="margin:0 0 20px;color:#5a4f44;line-height:1.5;">
            We've received your order and we're getting it ready. Here's a summary for your records.
          </p>
          <table role="presentation" width="100%" style="background:#f6e6dc;border-radius:10px;padding:14px 16px;margin-bottom:20px;">
            <tr><td style="font-size:13px;color:#8f4220;">ORDER NUMBER</td><td style="font-size:13px;color:#8f4220;text-align:right;">DATE</td></tr>
            <tr><td style="font-size:18px;font-weight:700;">#${e(order.id)}</td><td style="text-align:right;">${e(date)}</td></tr>
          </table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;">${items}</table>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:15px;margin-top:10px;">${totals}</table>
          ${
            order.address
              ? `<h2 style="font-size:15px;margin:26px 0 6px;">Delivering to</h2>
                 <p style="margin:0;color:#5a4f44;line-height:1.5;">${e(order.name)}<br>${e(order.address)}</p>`
              : ""
          }
          ${payLabel ? `<p style="margin:16px 0 0;color:#5a4f44;">Payment: <strong>${payLabel}</strong></p>` : ""}
          <p style="margin:28px 0 0;color:#5a4f44;line-height:1.5;">
            Questions about your order? Just reply to this email.<br>— The Swee Lee team
          </p>
        </td></tr>
        <tr><td style="background:#faf7f2;padding:16px 28px;color:#a39a8e;font-size:12px;text-align:center;">
          You're receiving this because you placed an order at Swee Lee.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

/* ---------- Sending ---------- */
async function sendOrderEmail(order) {
  if (!emailConfigured()) return { status: "demo" };
  try {
    const emailjs = await loadEmailJS();
    await emailjs.send(
      EMAIL_CONFIG.serviceId,
      EMAIL_CONFIG.templateId,
      {
        to_email: order.emailTo,
        to_name: order.name,
        order_id: order.id,
        order_total: money(order.total),
        subject: `Your Swee Lee order #${order.id}`,
        message_html: orderEmailHtml(order)
      },
      { publicKey: EMAIL_CONFIG.publicKey }
    );
    return { status: "sent" };
  } catch (err) {
    let message = "Unknown error";
    if (err && err.text) message = err.text;
    else if (err && err.message) message = err.message;
    return { status: "failed", error: message };
  }
}

/* Save the email result on the order (last order + order history) */
function setOrderEmailStatus(orderId, result) {
  const changes = { emailStatus: result.status, emailError: result.error || null };
  const last = load("tbw_last_order", null);
  if (last && last.id === orderId) save("tbw_last_order", { ...last, ...changes });
  // Members' orders also live in Firebase
  if (window.FB && FB.orders.some((o) => o.id === orderId)) {
    FB.updateOrder(orderId, changes).catch(() => {});
  }
  refreshEmailStatus();
}

function findOrder(id) {
  const last = load("tbw_last_order", null);
  if (last && last.id === id) return last;
  if (window.FB) return FB.orders.find((o) => o.id === id);
  return undefined;
}

/* The status line on the order-confirmed page */
function emailStatusHtml(order) {
  const to = `<strong>${escapeHtml(order.emailTo)}</strong>`;
  const view = `<button class="link-btn" data-action="view-email" data-order="${order.id}">View email</button>`;
  switch (order.emailStatus) {
    case "sent":
      return `<span class="email-dot ok"></span> Confirmation email sent to ${to}. ${view}`;
    case "failed":
      return `<span class="email-dot err"></span> We couldn't send the email to ${to}. ${view}
              <button class="link-btn" data-action="resend-email" data-order="${order.id}">Try again</button>`;
    case "demo":
      return `<span class="email-dot demo"></span> Demo mode: email not sent (EmailJS isn't set up yet). ${view}`;
    default:
      return `<span class="email-dot sending"></span> Sending confirmation email to ${to}…`;
  }
}
function refreshEmailStatus() {
  const el = document.getElementById("emailStatus");
  const order = load("tbw_last_order", null);
  if (el && order) el.innerHTML = emailStatusHtml(order);
}

/* Close the email preview pop-up, if it's open */
function closeEmailPreview() {
  const modal = document.getElementById("emailModal");
  if (modal) modal.remove();
}

/* Preview the email in a pop-up */
function showEmailPreview(order) {
  closeEmailPreview();
  const modal = document.createElement("div");
  modal.id = "emailModal";
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-box" role="dialog" aria-modal="true" aria-label="Order confirmation email">
      <div class="modal-head">
        <div>
          <strong>Your Swee Lee order #${escapeHtml(order.id)}</strong>
          <span class="muted small">To: ${escapeHtml(order.emailTo)}</span>
        </div>
        <button class="modal-close" data-close aria-label="Close">✕</button>
      </div>
      <iframe title="Email preview" sandbox></iframe>
    </div>`;
  modal.querySelector("iframe").srcdoc = orderEmailHtml(order);
  modal.addEventListener("click", (e) => {
    if (e.target === modal || e.target.closest("[data-close]")) modal.remove();
  });
  document.addEventListener("keydown", function esc(e) {
    if (e.key === "Escape") {
      modal.remove();
      document.removeEventListener("keydown", esc);
    }
  });
  document.body.appendChild(modal);
  modal.querySelector(".modal-close").focus();
}

// Close the preview if the customer moves to another page
window.addEventListener("hashchange", closeEmailPreview);

/* Buttons: View email / Try again (on the success page and in order history) */
document.getElementById("app").addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action='view-email'], [data-action='resend-email']");
  if (!el) return;
  const order = findOrder(el.dataset.order);
  if (!order) return toast("Order not found.");
  if (el.dataset.action === "view-email") return showEmailPreview(order);
  setOrderEmailStatus(order.id, { status: "sending" });
  setOrderEmailStatus(order.id, await sendOrderEmail(order));
});
