
const AUTH = { redirect: "tbw_redirect" };

/* ---------- Who is signed in ---------- */
// window.FB is created by firebase.js, which loads a moment after this file
function currentUser() {
  if (window.FB && window.FB.user) {
    return window.FB.user;
  }
  return null;
}
function authReady() {
  if (window.FB && window.FB.ready) {
    return true;
  }
  return false;
}

function passwordProblem(pw) {
  if (pw.length < 8) return "Password must be at least 8 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return "Password must contain letters and numbers.";
  return "";
}

/* Re-draw the page whenever someone signs in or out (or Firebase finishes loading) */
window.addEventListener("auth-changed", () => {
  renderAuthNav();
  render();
});

/* ---------- Header ---------- */
function renderAuthNav() {
  const el = document.getElementById("authNav");
  if (!authReady()) {
    el.innerHTML = ""; // don't flash "Sign in" for someone who is actually signed in
    return;
  }
  const user = currentUser();
  el.innerHTML = user
    ? `<a href="#profile" data-link="profile" class="profile-link${user.avatar ? " has-photo" : ""}" aria-label="My profile" title="My profile">
        ${user.avatar ? `<img src="${user.avatar}" alt="" />` : `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
        </svg>`}
        <span class="profile-label">Profile</span>
      </a>`
    : `<a href="#signin" data-link="signin" class="nav-cta">Sign in</a>`;
}

/* ---------- Shared bits ---------- */
function authShell(title, subtitle, body) {
  return `
    <div class="auth-wrap">
      <div class="auth-card">
        <h1>${title}</h1>
        ${subtitle ? `<p class="muted">${subtitle}</p>` : ""}
        ${body}
      </div>
    </div>`;
}
function loadingPage() {
  return `<div class="empty-state"><p class="muted">Loading…</p></div>`;
}
function passwordField(name, label, autocomplete) {
  return `
    <label>${label}
      <span class="pw-field">
        <input name="${name}" type="password" required autocomplete="${autocomplete}" />
        <button type="button" class="pw-toggle" data-action="toggle-pw" aria-label="Show password">Show</button>
      </span>
    </label>`;
}
function formError(form, msg, ok = false) {
  const box = form.querySelector(".form-msg");
  box.textContent = msg;
  box.className = "form-msg " + (msg ? (ok ? "ok" : "error") : "");
}
/* Disable the submit button while Firebase is working */
async function busy(form, label, task) {
  const btn = form.querySelector("button[type=submit]");
  const old = btn.textContent;
  btn.disabled = true;
  btn.textContent = label;
  try {
    return await task();
  } finally {
    btn.disabled = false;
    btn.textContent = old;
  }
}
function avatarPicker(selected = 0) {
  // One round picture per avatar (the same 3 avatars as the Unity app)
  let choices = "";
  window.FB.avatars.forEach((src, i) => {
    const checked = i === Number(selected) ? "checked" : "";
    choices += `
      <label>
        <input type="radio" name="avatarId" value="${i}" ${checked} />
        <img src="${src}" alt="Avatar ${i + 1}" />
      </label>`;
  });

  return `
    <fieldset class="avatar-pick">
      <legend>Choose an avatar <span class="muted small">(also used in the AR app)</span></legend>
      ${choices}
    </fieldset>`;
}

/* ---------- Pages ---------- */
function pageSignIn() {
  if (!authReady()) return loadingPage();
  if (currentUser()) return alreadySignedIn();
  return authShell(
    "Welcome back",
    "Sign in with your Swee Lee account — the same one you use in the AR app.",
    `<form id="signinForm" novalidate>
      <label>Email<input name="email" type="email" required autocomplete="email" /></label>
      ${passwordField("password", "Password", "current-password")}
      <div class="auth-row">
        <label class="radio"><input type="checkbox" name="remember" checked /> Remember me</label>
        <a href="#forgot" class="link-btn">Forgot password?</a>
      </div>
      <p class="form-msg"></p>
      <button type="submit" class="btn btn-block">Sign in</button>
    </form>
    <div class="divider"><span>New to Swee Lee?</span></div>
    <a href="#signup" class="btn btn-outline btn-block">Create an account</a>`
  );
}

function pageSignUp() {
  if (!authReady()) return loadingPage();
  if (currentUser()) return alreadySignedIn();
  return authShell(
    "Create an account",
    `Membership is free: get free shipping, 15% off and more. <a href="#membership" class="link-btn">See benefits</a>`,
    `<form id="signupForm" novalidate>
      <label>Name<input name="name" required autocomplete="nickname" maxlength="40" /></label>
      <label>Email<input name="email" type="email" required autocomplete="email" /></label>
      <label>Birthday<input name="birthday" type="date" required max="${new Date().toISOString().slice(0, 10)}" /></label>
      ${avatarPicker(0)}
      ${passwordField("password", "Password", "new-password")}
      <p class="hint">At least 8 characters, with letters and numbers.</p>
      ${passwordField("confirm", "Confirm password", "new-password")}
      <label class="radio"><input type="checkbox" name="terms" required /> I agree to the terms and privacy policy</label>
      <p class="form-msg"></p>
      <button type="submit" class="btn btn-block">Sign up</button>
    </form>
    <p class="auth-switch">Already have an account? <a href="#signin" class="link-btn">Sign in</a></p>`
  );
}

function pageForgot() {
  return authShell(
    "Forgot password",
    "Enter your email and we'll send you a link to reset your password.",
    `<form id="forgotForm" novalidate>
      <label>Email<input name="email" type="email" required autocomplete="email" /></label>
      <p class="form-msg"></p>
      <button type="submit" class="btn btn-block">Send reset link</button>
    </form>
    <p class="auth-switch"><a href="#signin" class="link-btn">← Back to sign in</a></p>`
  );
}

function pageLogout() {
  if (!authReady()) return loadingPage();
  const user = currentUser();
  if (!user) {
    return authShell(
      "You're logged out",
      "Thanks for visiting Swee Lee.",
      `<div class="auth-actions">
        <a href="#signin" class="btn">Sign in again</a>
        <a href="#shop" class="btn btn-outline">Continue shopping</a>
      </div>`
    );
  }
  return authShell(
    "Log out?",
    `You're signed in as <strong>${escapeHtml(user.email)}</strong>.`,
    `<div class="auth-actions">
      <button class="btn" data-action="logout">Log out</button>
      <a href="#home" class="btn btn-outline">Cancel</a>
    </div>`
  );
}

function pageProfile() {
  if (!authReady()) return loadingPage();
  const user = currentUser();
  if (!user) {
    // Send them to sign in, then bring them back here
    sessionStorage.setItem(AUTH.redirect, "#profile");
    return pageSignIn();
  }
  const initials = user.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  const since = new Date(user.created).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  const orders = window.FB.orders;

  return `
    <div class="page-head"><h1>My profile</h1></div>

    <section class="profile-head">
      <div class="avatar-edit">
        <label class="avatar" title="Upload a profile photo">
          ${user.avatar ? `<img src="${user.avatar}" alt="Profile photo" />` : escapeHtml(initials)}
          <span class="avatar-overlay" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
          <input type="file" id="avatarInput" accept="image/*" hidden />
        </label>
        ${user.customPhoto ? `<button type="button" class="link-btn danger avatar-remove" data-action="remove-avatar">Remove photo</button>` : ""}
      </div>
      <div>
        <h2>${escapeHtml(user.name)}</h2>
        <p class="muted">${escapeHtml(user.email)} · Member since ${since}</p>
      </div>
      <a href="#logout" class="btn btn-outline">Log out</a>
    </section>

    <div class="profile-grid">
      <form id="detailsForm" class="panel" novalidate>
        <h3>Account details</h3>
        <label>Name<input name="name" required maxlength="40" value="${escapeHtml(user.name)}" autocomplete="nickname" /></label>
        <label>Email<input name="email" type="email" required value="${escapeHtml(user.email)}" autocomplete="email" /></label>
        <div id="emailConfirm" hidden>
          ${passwordField("current", "Current password", "current-password")}
          <p class="hint">We'll send a link to the new email. Your email changes once you click it.</p>
        </div>
        ${user.customPhoto ? "" : avatarPicker(user.avatarId === "" ? -1 : user.avatarId)}
        <p class="form-msg"></p>
        <button type="submit" class="btn">Save changes</button>
      </form>

      <form id="passwordForm" class="panel" novalidate>
        <h3>Change password</h3>
        ${passwordField("current", "Current password", "current-password")}
        ${passwordField("password", "New password", "new-password")}
        <p class="hint">At least 8 characters, with letters and numbers.</p>
        ${passwordField("confirm", "Confirm new password", "new-password")}
        <p class="form-msg"></p>
        <button type="submit" class="btn">Update password</button>
      </form>
    </div>

    <section class="panel">
      <h3>Order history</h3>
      ${
        orders.length
          ? `<div class="orders">${orders
              .map(
                (o) => `
            <div class="order">
              <div><strong>#${escapeHtml(o.id)}</strong><span class="muted">${new Date(o.date).toLocaleDateString()}</span></div>
              <div class="order-items">${(o.items || []).map((i) => `${escapeHtml(i.name)} × ${i.qty}`).join(", ")}</div>
              <div class="order-total">
                ${money(o.total)}
                ${o.emailTo ? `<button class="link-btn small" data-action="view-email" data-order="${escapeHtml(o.id)}">View email</button>` : ""}
              </div>
            </div>`
              )
              .join("")}</div>`
          : `<p class="muted">You haven't placed any orders yet. <a href="#shop" class="link-btn">Start shopping →</a></p>`
      }
    </section>`;
}

function alreadySignedIn() {
  const user = currentUser();
  return authShell(
    `You're signed in`,
    `as <strong>${escapeHtml(user.email)}</strong>.`,
    `<div class="auth-actions">
      <a href="#shop" class="btn">Go shopping</a>
      <a href="#logout" class="btn btn-outline">Log out</a>
    </div>`
  );
}

/* ---------- Form handlers ---------- */

// Connect each form on the current page to its handler.
// A page only has some of these forms, so we check each one exists first.
function initAuthPage() {
  const signin = document.getElementById("signinForm");
  const signup = document.getElementById("signupForm");
  const forgot = document.getElementById("forgotForm");
  const details = document.getElementById("detailsForm");
  const changePw = document.getElementById("passwordForm");
  const avatarInput = document.getElementById("avatarInput");

  if (signin) {
    signin.addEventListener("submit", handleSignIn);
  }
  if (signup) {
    signup.addEventListener("submit", handleSignUp);
  }
  if (forgot) {
    forgot.addEventListener("submit", handleForgot);
  }
  if (avatarInput) {
    avatarInput.addEventListener("change", handlePhotoUpload);
  }
  if (details) {
    details.email.addEventListener("input", handleEmailTyping);
    details.addEventListener("submit", handleDetails);
  }
  if (changePw) {
    changePw.addEventListener("submit", handleChangePassword);
  }
}

// Sign in form
async function handleSignIn(e) {
  e.preventDefault();
  const f = e.target;
  if (!f.checkValidity()) return formError(f, "Please enter your email and password.");
  try {
    const user = await busy(f, "Signing in…", () => FB.signIn(f.email.value.trim(), f.password.value, f.remember.checked));
    afterLogin(`Welcome back, ${user.name.split(" ")[0]}!`);
  } catch (err) {
    formError(f, FB.errorMessage(err));
  }
}

// Sign up form
async function handleSignUp(e) {
  e.preventDefault();
  const f = e.target;
  const name = f.name.value.trim();
  const email = f.email.value.trim();
  if (!name) return formError(f, "Please enter your name.");
  if (!f.email.checkValidity() || !email) return formError(f, "Please enter a valid email.");
  if (!f.birthday.value) return formError(f, "Please enter your birthday.");
  const problem = passwordProblem(f.password.value);
  if (problem) return formError(f, problem);
  if (f.password.value !== f.confirm.value) return formError(f, "Passwords do not match.");
  if (!f.terms.checked) return formError(f, "Please agree to the terms to continue.");

  // Birthday as a timestamp (ms), the same way the Unity app stores it
  const [y, m, d] = f.birthday.value.split("-").map(Number);
  const birthday = new Date(y, m - 1, d).getTime();
  try {
    await busy(f, "Creating account…", () =>
      FB.signUp({ name, email, password: f.password.value, birthday, avatarId: f.avatarId.value })
    );
    afterLogin(`Account created. Welcome, ${name.split(" ")[0]}!`);
  } catch (err) {
    formError(f, FB.errorMessage(err));
  }
}

// Forgot password form
async function handleForgot(e) {
  e.preventDefault();
  const f = e.target;
  const email = f.email.value.trim();
  if (!email || !f.email.checkValidity()) return formError(f, "Please enter a valid email.");
  try {
    await busy(f, "Sending…", () => FB.resetPassword(email));
    // Same message whether or not the account exists, so emails can't be guessed
    formError(f, `If an account exists for ${email}, a reset link is on its way. Check your inbox (and spam folder).`, true);
  } catch (err) {
    formError(f, FB.errorMessage(err));
  }
}

// Profile photo upload (clicking the round photo on the profile page)
async function handlePhotoUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  if (!file.type.startsWith("image/")) return toast("Please choose an image file.");
  try {
    await FB.setPhoto(await squareImage(file, 256));
    toast("Profile photo updated");
  } catch (err) {
    if (err && err.code) {
      toast(FB.errorMessage(err)); // a Firebase problem
    } else {
      toast("Sorry, that image couldn't be loaded.");
    }
  }
  renderAuthNav();
  render();
}

// Show the "Current password" box only when the email is being changed
function handleEmailTyping() {
  const details = document.getElementById("detailsForm");
  const changed = details.email.value.trim().toLowerCase() !== currentUser().email.toLowerCase();
  document.getElementById("emailConfirm").hidden = !changed;
  details.current.required = changed;
}

// Account details form (name, email, avatar)
async function handleDetails(e) {
  e.preventDefault();
  const f = e.target;
  const user = currentUser();
  const name = f.name.value.trim();
  const email = f.email.value.trim();
  const emailChanged = email.toLowerCase() !== user.email.toLowerCase();
  const avatarId = f.avatarId ? f.avatarId.value : null;
  if (!name) return formError(f, "Please enter your name.");
  if (!email || !f.email.checkValidity()) return formError(f, "Please enter a valid email.");
  if (emailChanged && !f.current.value) return formError(f, "Please enter your current password to change your email.");

  try {
    await busy(f, "Saving…", async () => {
      if (name !== user.name) await FB.updateName(name);
      if (avatarId !== null && avatarId !== String(user.avatarId)) await FB.setAvatarId(avatarId);
      if (emailChanged) await FB.changeEmail(email, f.current.value);
    });
    renderAuthNav();
    render();
    if (emailChanged) {
      toast(`Check ${email} — click the link we sent to finish changing your email.`);
    } else {
      toast("Profile updated");
    }
  } catch (err) {
    formError(f, FB.errorMessage(err));
  }
}

// Change password form
async function handleChangePassword(e) {
  e.preventDefault();
  const f = e.target;
  if (!f.current.value) return formError(f, "Please enter your current password.");
  const problem = passwordProblem(f.password.value);
  if (problem) return formError(f, problem);
  if (f.password.value !== f.confirm.value) return formError(f, "New passwords do not match.");
  try {
    await busy(f, "Updating…", () => FB.changePassword(f.current.value, f.password.value));
    f.reset();
    formError(f, "");
    toast("Password updated");
  } catch (err) {
    if (err && err.code === "auth/invalid-credential") {
      formError(f, "Current password is incorrect.");
    } else {
      formError(f, FB.errorMessage(err));
    }
  }
}

/* Crop an image to a centred square and shrink it (keeps the database small) */
function squareImage(file, size) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); reject(); };
    img.onload = () => {
      const side = Math.min(img.width, img.height);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.src = url;
  });
}

function afterLogin(msg) {
  renderAuthNav();
  toast(msg);
  const back = sessionStorage.getItem(AUTH.redirect);
  sessionStorage.removeItem(AUTH.redirect);
  const target = back || "#home";
  if (location.hash === target) render();
  else location.hash = target;
}

/* Clicks on auth pages */
document.getElementById("app").addEventListener("click", async (e) => {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  if (el.dataset.action === "toggle-pw") {
    const input = el.previousElementSibling;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    el.textContent = show ? "Hide" : "Show";
    el.setAttribute("aria-label", show ? "Hide password" : "Show password");
  }
  if (el.dataset.action === "logout") {
    await FB.signOut(); // "auth-changed" re-draws the page
    toast("You've been logged out.");
  }
  if (el.dataset.action === "remove-avatar") {
    try {
      await FB.setPhoto("");
      toast("Profile photo removed");
    } catch (err) {
      toast(FB.errorMessage(err));
    }
    renderAuthNav();
    render();
  }
});
