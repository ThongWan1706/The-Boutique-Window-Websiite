
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  verifyBeforeUpdateEmail
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";
import {
  getDatabase,
  ref,
  get,
  set,
  update,
  remove
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-database.js";
import { firebaseConfig } from "./config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

// Unity avatar IDs 0, 1, 2  ->  images/avatars/Avatar1.jpg ... Avatar3.jpg
const UNITY_AVATARS = ["images/avatars/Avatar1.jpg", "images/avatars/Avatar2.jpg", "images/avatars/Avatar3.jpg"];

const FB = {
  ready: false, // true once we know whether someone is signed in
  user: null,   // the signed-in user's profile (see loadProfile), or null
  orders: [],   // the signed-in user's orders, newest first
  avatars: UNITY_AVATARS
};
window.FB = FB;

/* ---------- Loading the signed-in user's data ---------- */
async function loadProfile(fbUser) {
  const [playerSnap, webSnap, ordersSnap] = await Promise.all([
    get(ref(db, `players/${fbUser.uid}`)),
    get(ref(db, `webProfiles/${fbUser.uid}`)),
    get(ref(db, `orders/${fbUser.uid}`))
  ]);
  const player = playerSnap.val() || {};
  const web = webSnap.val() || {};
  const avatarIndex = parseInt(player.avatarId, 10);
  const unityAvatar = UNITY_AVATARS[avatarIndex] || "";
  let avatarId = "";
  if (player.avatarId !== undefined && player.avatarId !== null) avatarId = player.avatarId;

  FB.user = {
    uid: fbUser.uid,
    email: fbUser.email,
    name: player.playername || fbUser.email.split("@")[0],
    birthday: player.birthday || 0,
    avatarId: avatarId,
    avatar: web.photo || unityAvatar, // uploaded photo wins, else the Unity avatar
    customPhoto: Boolean(web.photo),
    created: Date.parse(fbUser.metadata.creationTime) || Date.now()
  };
  FB.orders = Object.values(ordersSnap.val() || {}).sort((a, b) => b.date - a.date);

  // If the email was changed (after clicking the verification link), keep players/<uid> in step
  if (player.email && player.email !== fbUser.email) {
    update(ref(db, `players/${fbUser.uid}`), { email: fbUser.email }).catch(() => {});
  }
  return FB.user;
}

function announce() {
  window.dispatchEvent(new Event("auth-changed"));
}

onAuthStateChanged(auth, async (fbUser) => {
  if (fbUser) {
    try {
      await loadProfile(fbUser);
    } catch (err) {
      console.error("Couldn't load profile from the database:", err);
      FB.user = { uid: fbUser.uid, email: fbUser.email, name: fbUser.email.split("@")[0], avatar: "", created: Date.now() };
      FB.orders = [];
    }
  } else {
    FB.user = null;
    FB.orders = [];
  }
  FB.ready = true;
  announce();
});

/* ---------- Accounts ---------- */
FB.signUp = async ({ name, email, password, birthday, avatarId }) => {
  await setPersistence(auth, browserLocalPersistence);
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  // Same shape as the Unity app's PlayerData (no password — Firebase Auth already keeps it safely)
  await set(ref(db, `players/${user.uid}`), {
    id: user.uid,
    email: user.email,
    playername: name,
    birthday,
    avatarId: String(avatarId)
  });
  return loadProfile(user);
};

FB.signIn = async (email, password, remember) => {
  await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
  const { user } = await signInWithEmailAndPassword(auth, email, password);
  return loadProfile(user);
};

FB.resetPassword = (email) => sendPasswordResetEmail(auth, email);

FB.signOut = () => signOut(auth);

async function reauth(currentPassword) {
  const cred = EmailAuthProvider.credential(auth.currentUser.email, currentPassword);
  await reauthenticateWithCredential(auth.currentUser, cred);
}

FB.updateName = async (name) => {
  await update(ref(db, `players/${auth.currentUser.uid}`), { playername: name });
  FB.user.name = name;
};

// Firebase sends a link to the NEW address; the email only changes once it's clicked
FB.changeEmail = async (newEmail, currentPassword) => {
  await reauth(currentPassword);
  await verifyBeforeUpdateEmail(auth.currentUser, newEmail);
};

FB.changePassword = async (currentPassword, newPassword) => {
  await reauth(currentPassword);
  await updatePassword(auth.currentUser, newPassword);
};

FB.setPhoto = async (dataUrl) => {
  const uid = auth.currentUser.uid;
  if (dataUrl) await set(ref(db, `webProfiles/${uid}/photo`), dataUrl);
  else await remove(ref(db, `webProfiles/${uid}/photo`));
  await loadProfile(auth.currentUser);
};

FB.setAvatarId = async (avatarId) => {
  await update(ref(db, `players/${auth.currentUser.uid}`), { avatarId: String(avatarId) });
  await loadProfile(auth.currentUser);
};

/* ---------- Orders ---------- */
FB.saveOrder = async (order) => {
  if (!auth.currentUser) return;
  await set(ref(db, `orders/${auth.currentUser.uid}/${order.id}`), order);
  FB.orders = [order, ...FB.orders.filter((o) => o.id !== order.id)];
};

FB.updateOrder = async (orderId, changes) => {
  if (!auth.currentUser) return;
  await update(ref(db, `orders/${auth.currentUser.uid}/${orderId}`), changes);
  FB.orders = FB.orders.map((o) => (o.id === orderId ? { ...o, ...changes } : o));
};

/* ---------- Friendly error messages ---------- */
FB.errorMessage = (err) => {
  const code = err && err.code ? err.code : "";
  const text = err && err.message ? String(err.message) : "";
  const messages = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "Incorrect email or password.",
    "auth/invalid-email": "Please enter a valid email.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Password must be at least 8 characters.",
    "auth/too-many-requests": "Too many attempts. Please wait a few minutes and try again.",
    "auth/network-request-failed": "Can't reach the server. Check your internet connection.",
    "auth/requires-recent-login": "For security, please sign out and sign in again, then retry.",
    "auth/missing-password": "Please enter your password.",
    "auth/operation-not-allowed": "Email sign-in isn't enabled in Firebase (Authentication > Sign-in method).",
    "PERMISSION_DENIED": "The database refused this. Check the Firebase Database Rules.",
    "permission-denied": "The database refused this. Check the Firebase Database Rules."
  };
  if (messages[code]) return messages[code];
  if (text.includes("PERMISSION_DENIED")) return messages.PERMISSION_DENIED;
  return "Something went wrong. Please try again.";
};

// Let the page know Firebase has loaded (even before we know who is signed in)
window.dispatchEvent(new Event("firebase-loaded"));
