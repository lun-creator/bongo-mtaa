import { db } from "./firebase.js";
import {
doc,
getDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = id => document.getElementById(id);

$("year").textContent = new Date().getFullYear();

const esc = value =>
String(value ?? "").replace(/[&<>"']/g, char => ({
"&": "&",
"<": "<",
">": ">",
'"': """,
"'": "'"
}[char]));

async function loadArticle() {
const articleContent = $("articleContent");
const id = new URLSearchParams(location.search).get("id");

if (!id) {
articleContent.textContent = "Makala haijapatikana. Hakuna ID ya makala kwenye link.";
return;
}

try {
const articleRef = doc(db, "posts", id);
const snap = await getDoc(articleRef);

if (!snap.exists()) {
  articleContent.textContent = "Makala haijapatikana kwenye database.";
  return;
}

const p = snap.data();

if (p.published !== true) {
  articleContent.textContent = "Makala hii bado haijachapishwa.";
  return;
}

document.title = `${p.title || "Makala"} | Bongo Vibes Blog`;

const date = p.createdAt?.toDate
  ? p.createdAt.toDate().toLocaleDateString("sw-TZ", {
      day: "numeric",
      month: "long",
      year: "numeric"
    })
  : "";

articleContent.innerHTML = `
  <span class="tag">${esc(p.category)}</span>
  <h1>${esc(p.title)}</h1>
  <p class="meta">Na ${esc(p.author || "Bongo Vibes Desk")} · ${date}</p>

  ${p.imageUrl ? `
    <img class="article-cover"
         src="${esc(p.imageUrl)}"
         alt="${esc(p.title)}">
  ` : ""}

  <div class="ad-slot article-ad">
    <span class="ad-label">ADVERTISEMENT</span>
    <h3>Support our advertising partners</h3>
    <p>Promote your brand to Bongo Vibes readers.</p>
    <a href="mailto:your-email@example.com">Advertise with us</a>
  </div>

  <div class="body-copy">${esc(p.content).replace(/\n/g, "<br>")}</div>

  <div class="ad-slot article-ad">
    <span class="ad-label">SPONSORED</span>
    <h3>Discover more products and services</h3>
    <p>Business promotion on Bongo Vibes Blog.</p>
    <a href="mailto:your-email@example.com">Contact us</a>
  </div>

  <p><a class="side-link" href="index.html">← Rudi kwenye habari</a></p>
`;

} catch (error) {
console.error("Article loading error:", error);

articleContent.textContent =
  `Imeshindikana kupakia makala: ${error.code || error.message || "Tatizo la Firebase."}`;

}
}

loadArticle();