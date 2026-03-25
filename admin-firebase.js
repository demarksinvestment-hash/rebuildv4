
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getFirestore, doc, setDoc, onSnapshot, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { firebaseConfig, firebasePaths } from "./firebase-config.js";

function $(id){return document.getElementById(id);}
function isConfigured() {
  return firebaseConfig && firebaseConfig.projectId;
}
function buildProfile() {
  return {
    guestName: $("guestName").value.trim() || "Guest",
    trip: $("trip").value.trim() || "Executive Ride",
    mode: $("mode").value,
    chauffeurName: $("chauffeurName").value.trim() || "Ayo",
    vehicleName: $("vehicleName").value.trim() || "Chevrolet Suburban",
    welcomeNote: $("welcomeNote").value.trim() || "Your STYL luxury experience is ready.",
    bookingUrl: $("bookingUrl").value.trim() || "https://stylblackcar.com/",
    youtubeLoungeUrl: "https://www.youtube.com/embed/jfKfPfyJRdk?autoplay=0&rel=0",
    newsUrl: "https://www.youtube.com/embed/live_stream?channel=UCBi2mrWuNuyYy4gbM6fU18Q&autoplay=0",
    sportsMode: $("sportsMode").value,
    updatedAt: new Date().toISOString()
  };
}
function pretty(obj){ return JSON.stringify(obj, null, 2); }
function getBaseDashboardUrl() {
  const custom = $("dashboardBaseUrl").value.trim();
  if (custom) return custom.replace(/\/$/, "");
  const loc = window.location.href.replace(/admin\.html.*$/i, "index.html");
  return loc;
}
function render() {
  const p = buildProfile();
  $("jsonOutput").textContent = pretty(p);
  const params = new URLSearchParams();
  params.set("name", p.guestName);
  params.set("trip", p.trip);
  params.set("mode", p.mode);
  params.set("chauffeurName", p.chauffeurName);
  params.set("vehicleName", p.vehicleName);
  params.set("welcomeNote", p.welcomeNote);
  params.set("bookingUrl", p.bookingUrl);
  params.set("sportsMode", p.sportsMode);
  const profileLink = `${getBaseDashboardUrl()}?${params.toString()}`;
  $("profileLink").textContent = profileLink;
  $("qrPreview").src = `https://api.qrserver.com/v1/create-qr-code/?size=320x320&data=${encodeURIComponent(profileLink)}`;
  $("previewGreeting").textContent = `Welcome ${p.guestName}. Your ${p.vehicleName} is ready for your ${p.trip}.`;
  return { profile: p, profileLink };
}
function copyProfileLink() { navigator.clipboard.writeText($("profileLink").textContent); }
function openProfileLink() { window.open($("profileLink").textContent, "_blank"); }
function setStatus(text) { $("liveStatus").textContent = text; }

let db = null;
let liveDoc = null;

async function saveLiveProfile() {
  if (!db || !liveDoc) { setStatus("Firebase not configured"); return; }
  const { profile } = render();
  await setDoc(liveDoc, { ...profile, updatedAt: serverTimestamp() }, { merge: true });
  setStatus("Live profile saved");
}
async function loadLiveProfile() {
  if (!isConfigured()) {
    setStatus("Fill in firebase-config.js first");
    return;
  }
  const app = initializeApp(firebaseConfig);
  db = getFirestore(app);
  liveDoc = doc(db, firebasePaths.collection, firebasePaths.doc);
  onSnapshot(liveDoc, (snap) => {
    if (!snap.exists()) { setStatus("No live profile yet"); return; }
    const data = snap.data();
    if (data.guestName) $("guestName").value = data.guestName;
    if (data.trip) $("trip").value = data.trip;
    if (data.mode) $("mode").value = data.mode;
    if (data.chauffeurName) $("chauffeurName").value = data.chauffeurName;
    if (data.vehicleName) $("vehicleName").value = data.vehicleName;
    if (data.welcomeNote) $("welcomeNote").value = data.welcomeNote;
    if (data.bookingUrl) $("bookingUrl").value = data.bookingUrl;
    if (data.sportsMode) $("sportsMode").value = data.sportsMode;
    render();
    setStatus("Connected to live sync");
  }, () => setStatus("Live sync error"));
}
window.addEventListener("load", async function() {
  ["guestName","trip","mode","chauffeurName","vehicleName","welcomeNote","bookingUrl","sportsMode","dashboardBaseUrl"].forEach(id => {
    $(id).addEventListener("input", render);
    $(id).addEventListener("change", render);
  });
  $("copyLinkBtn").addEventListener("click", copyProfileLink);
  $("openLinkBtn").addEventListener("click", openProfileLink);
  $("saveLiveBtn").addEventListener("click", saveLiveProfile);
  render();
  await loadLiveProfile();
});
