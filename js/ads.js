import { db } from "./js/firebase.js";
import {
collection,
getDocs,
query,
where
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export async function displayAds(placement) {
const container = document.getElementById("ad-" + placement);
if (!container) return;

try {
const q = query(
collection(db, "advertisements"),
where("status", "==", "active"),
where("placement", "==", placement)
);

const snapshot = await getDocs(q);
const today = new Date().toISOString().slice(0, 10);

snapshot.forEach(document => {
  const ad = document.data();

  if (today < ad.start || today > ad.expiry) return;

  const wrapper = document.createElement("div");

  const title = document.createElement("h3");
  title.textContent = ad.business || "Sponsored";

  wrapper.appendChild(title);

  if (ad.imageURL) {
    const image = document.createElement("img");
    image.src = ad.imageURL;
    image.alt = ad.business || "Advertisement";
    image.style.width = "100%";
    wrapper.appendChild(image);
  }

  const description = document.createElement("p");
  description.textContent = ad.description || "";
  wrapper.appendChild(description);

  if (ad.link) {
    const link = document.createElement("a");
    link.href = ad.link;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Visit Advertiser";
    wrapper.appendChild(link);
  }

  container.appendChild(wrapper);
});

} catch (error) {
console.error("Advertisement loading error:", error);
}
}