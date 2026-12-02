# The Boutique Window — Swee Lee shop website

Companion website for The Boutique Window AR app. Accounts are shared with the
app through Firebase, so members can sign in to both with the same email and password.

## Running it

The site uses Firebase, which only works when the page is opened through a web
server — **double-clicking `index.html` won't work** (you'll see a blank header and
"Loading…").

- **VS Code:** install the **Live Server** extension, right-click `index.html` →
  **Open with Live Server**.
- **GitHub Pages:** works as-is once published.

## Folder layout (keep it exactly like this)

```
index.html
css/styles.css
js/config.js        Firebase project settings
js/firebase.js      Firebase sign-in + database (shared with the AR app)
js/auth.js          sign in / sign up / profile pages
js/app.js           shop, cart, checkout
js/products.js      products, prices, promo codes
js/email.js         order confirmation emails (EmailJS — see EMAIL-SETUP.md)
js/hero.js, js/membership.js
images/logo.png, images/avatars/, images/instruments/
database.rules.json Firebase security rules (paste into the console)
```

## Firebase setup checklist

1. **Authentication → Sign-in method:** make sure **Email/Password** is enabled
   (it already is if the AR app's sign-up works).
2. **Realtime Database → Rules:** replace the rules with the contents of
   `database.rules.json` and click **Publish**. Without this, anyone can read every
   player's data.
3. **Authentication → Settings → Authorized domains:** add your GitHub Pages domain
   (e.g. `yourname.github.io`) once the site is online. `localhost` is already there.
4. *(Optional)* **Authentication → Templates:** customise the password-reset email.

## Where data is saved

| Path | What | Written by |
|---|---|---|
| `players/<uid>` | Player profile: `id, email, playername, birthday, avatarId, promoCodes, cart` | AR app + website |
| `webProfiles/<uid>/photo` | Profile photo uploaded on the website | website |
| `orders/<uid>/<orderId>` | Orders placed on the website | website |

Website-only data stays out of `players/<uid>` because the AR app saves that whole
object at once and would wipe any extra fields.
