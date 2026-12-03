import { db } from "./firebase.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const box = document.getElementById("articleContent");

const esc = value =>
  String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[c]);

async function loadArticle() {
  try {
    const id = new URLSearchParams(location.search).get("id");

    if (!id) {
      box.textContent = "Makala haijapatikana.";
      return;
    }

    const snap = await getDoc(doc(db, "posts", id));

    if (!snap.exists() || snap.data().published !== true) {
      box.textContent = "Makala haijapatikana au haijachapishwa.";
      return;
    }

    const p = snap.data();

    document.title = `${p.title} | Bongo Vibes Blog`;

    const date = p.createdAt?.toDate
      ? p.createdAt.toDate().toLocaleDateString("sw-TZ")
      : "";

    box.innerHTML = `
      <span class="tag">${esc(p.category)}</span>

      <h1>${esc(p.title)}</h1>

      <p class="meta">
        Na ${esc(p.author || "Bongo Vibes Desk")} · ${date}
      </p>

      ${p.imageUrl ? `
        <img class="article-cover"
        src="${esc(p.imageUrl)}"
        alt="${esc(p.title)}">
      ` : ""}

      <div class="ad-slot article-ad">
        <span class="ad-label">ADVERTISEMENT</span>
        <h3>Tangaza biashara yako nasi</h3>
        <p>Fikia wasomaji wa Bongo Vibes Blog.</p>
      </div>

      <div class="body-copy">${esc(p.content).replace(/\n/g, "<br>")}</div>

      <p>
        <a class="side-link" href="index.html">
          ← Rudi kwenye habari
        </a>
      </p>
    `;

  } catch (error) {
    console.error("Article error:", error);

    box.innerHTML = `
      <h2>Imeshindikana kupakia makala.</h2>
      <p>${esc(error.message)}</p>
    `;
  }
}

loadArticle();

document.getElementById("year").textContent =
  new Date().getFullYear();