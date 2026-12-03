import { auth, db, storage, ADMIN_UID }
from "./firebase.js";

import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  getDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-storage.js";

const $ = id => document.getElementById(id);

let currentAdmin = null;
let currentImagePath = "";

function message(text) {
  $("adMessage").textContent = text;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// CHECK ADMIN AUTHENTICATION

auth.onAuthStateChanged(user => {
  currentAdmin = user && user.uid === ADMIN_UID
    ? user
    : null;

  if (currentAdmin) {
    loadAdvertisements();
  }
});

// RESET FORM

function resetAdForm() {
  $("adForm").reset();

  $("adId").value = "";
  $("adActive").checked = true;

  $("adFormHeading").textContent =
    "➕ Create advertisement";

  $("adSaveBtn").textContent =
    "Publish advertisement →";

  currentImagePath = "";

  message("");
}

$("adResetBtn").addEventListener(
  "click",
  resetAdForm
);

// LOAD ADVERTISEMENTS

async function loadAdvertisements() {

  if (!currentAdmin) return;

  $("advertisementList").textContent =
    "Loading advertisements...";

  try {

    const snapshot = await getDocs(
      collection(db, "advertisements")
    );

    const ads = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    const today = new Date().toISOString().slice(0, 10);

    const active = ads.filter(ad =>
      ad.active &&
      ad.startDate <= today &&
      ad.endDate >= today
    );

    const expired = ads.filter(ad =>
      ad.endDate < today
    );

    $("activeAds").textContent = active.length;
    $("expiredAds").textContent = expired.length;
    $("totalAds").textContent = ads.length;

    if (!ads.length) {
      $("advertisementList").innerHTML =
        "<p class='muted'>No advertisements yet.</p>";
      return;
    }

    $("advertisementList").innerHTML =
      ads.map(ad => {

        const isExpired = ad.endDate < today;

        return `
          <div class="ad-item">

            <img
              src="${escapeHTML(ad.imageUrl)}"
              alt="Advertisement banner"
              loading="lazy"
            >

            <h3>${escapeHTML(ad.business)}</h3>

            <p>${escapeHTML(ad.title)}</p>

            <p>
              Position: ${escapeHTML(ad.position)}
            </p>

            <p>
              ${escapeHTML(ad.startDate)}
              → ${escapeHTML(ad.endDate)}
            </p>

            <span class="ad-status ${isExpired ? "expired" : ""}">
              ${isExpired ? "Expired" : ad.active ? "Active / Scheduled" : "Paused"}
            </span>

            <div>
              <button data-edit-ad="${escapeHTML(ad.id)}">
                Edit
              </button>

              <button data-toggle-ad="${escapeHTML(ad.id)}">
                ${ad.active ? "Pause" : "Activate"}
              </button>

              <button data-delete-ad="${escapeHTML(ad.id)}">
                Delete
              </button>
            </div>

          </div>
        `;

      }).join("");

    document.querySelectorAll("[data-edit-ad]")
      .forEach(button => {
        button.addEventListener("click", () =>
          editAdvertisement(button.dataset.editAd)
        );
      });

    document.querySelectorAll("[data-toggle-ad]")
      .forEach(button => {
        button.addEventListener("click", () =>
          toggleAdvertisement(button.dataset.toggleAd)
        );
      });

    document.querySelectorAll("[data-delete-ad]")
      .forEach(button => {
        button.addEventListener("click", () =>
          removeAdvertisement(button.dataset.deleteAd)
        );
      });

  } catch (error) {

    console.error(error);

    $("advertisementList").textContent =
      "Error: " + error.message;

  }
}

$("refreshAds").addEventListener(
  "click",
  loadAdvertisements
);

// EDIT ADVERTISEMENT

async function editAdvertisement(id) {

  try {

    const snapshot = await getDoc(
      doc(db, "advertisements", id)
    );

    if (!snapshot.exists()) return;

    const ad = snapshot.data();

    $("adId").value = id;
    $("adBusiness").value = ad.business || "";
    $("adTitle").value = ad.title || "";
    $("adDescription").value = ad.description || "";
    $("adLink").value = ad.link || "";
    $("adPosition").value = ad.position || "homepage";
    $("adStart").value = ad.startDate || "";
    $("adEnd").value = ad.endDate || "";
    $("adActive").checked = !!ad.active;

    currentImagePath = ad.imagePath || "";

    $("adFormHeading").textContent =
      "✏️ Edit advertisement";

    $("adSaveBtn").textContent =
      "Save changes →";

    $("adForm").scrollIntoView({
      behavior: "smooth"
    });

  } catch (error) {

    alert(error.message);

  }
}

// ACTIVATE / PAUSE

async function toggleAdvertisement(id) {

  if (!currentAdmin) return;

  try {

    const adRef = doc(db, "advertisements", id);

    const snapshot = await getDoc(adRef);

    if (!snapshot.exists()) return;

    await updateDoc(adRef, {
      active: !snapshot.data().active,
      updatedAt: serverTimestamp()
    });

    await loadAdvertisements();

  } catch (error) {

    alert("Update failed: " + error.message);

  }
}

// DELETE ADVERTISEMENT

async function removeAdvertisement(id) {

  if (!currentAdmin) return;

  if (!confirm("Delete this advertisement?")) return;

  try {

    const adRef = doc(db, "advertisements", id);

    const snapshot = await getDoc(adRef);

    if (!snapshot.exists()) return;

    const ad = snapshot.data();

    await deleteDoc(adRef);

    if (ad.imagePath) {

      try {

        await deleteObject(
          ref(storage, ad.imagePath)
        );

      } catch (error) {

        console.warn("Image cleanup failed:", error);

      }

    }

    await loadAdvertisements();

  } catch (error) {

    alert("Delete failed: " + error.message);

  }
}

// SAVE ADVERTISEMENT

$("adForm").addEventListener("submit", async event => {

  event.preventDefault();

  if (!currentAdmin) {
    message("Admin access required.");
    return;
  }

  const button = $("adSaveBtn");

  button.disabled = true;

  message("Saving advertisement...");

  try {

    const business = $("adBusiness").value.trim();
    const title = $("adTitle").value.trim();
    const description = $("adDescription").value.trim();
    const link = $("adLink").value.trim();

    const startDate = $("adStart").value;
    const endDate = $("adEnd").value;

    if (endDate < startDate) {
      throw new Error(
        "Expiry date cannot be before start date."
      );
    }

    const validURL = new URL(link);

    if (!["http:", "https:"].includes(validURL.protocol)) {
      throw new Error("Use a valid HTTP or HTTPS destination URL.");
    }

    let imageUrl = "";
    let imagePath = currentImagePath;

    const imageFile = $("adImage").files[0];

    if (imageFile) {

      if (!imageFile.type.startsWith("image/")) {
        throw new Error("Choose a valid image.");
      }

      if (imageFile.size > 5 * 1024 * 1024) {
        throw new Error("Image must be below 5MB.");
      }

      const filename = imageFile.name.replace(
        /[^a-zA-Z0-9._-]/g,
        "_"
      );

      imagePath =
        `ad-banners/${currentAdmin.uid}/${Date.now()}-${filename}`;

      const imageRef = ref(storage, imagePath);

      await uploadBytes(imageRef, imageFile, {
        contentType: imageFile.type
      });

      imageUrl = await getDownloadURL(imageRef);

    } else if ($("adId").value) {

      const existing = await getDoc(
        doc(db, "advertisements", $("adId").value)
      );

      imageUrl = existing.data()?.imageUrl || "";

    } else {

      throw new Error("Please upload an advertisement banner.");

    }

    const data = {

      business,
      title,
      description,
      link,

      position: $("adPosition").value,

      startDate,
      endDate,

      imageUrl,
      imagePath,

      active: $("adActive").checked,

      updatedAt: serverTimestamp()

    };

    const existingId = $("adId").value;

    if (existingId) {

      await updateDoc(
        doc(db, "advertisements", existingId),
        data
      );

    } else {

      data.createdAt = serverTimestamp();

      await addDoc(
        collection(db, "advertisements"),
        data
      );

    }

    resetAdForm();

    message("Advertisement saved successfully!");

    await loadAdvertisements();

  } catch (error) {

    console.error(error);

    message("Error: " + error.message);

  } finally {

    button.disabled = false;

  }

});