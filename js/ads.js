const adsDB = firebase.firestore();

async function displayAds(placement) {

  const container = document.getElementById(
    "ad-" + placement
  );

  if (!container) return;

  container.innerHTML = "";

  const today = new Date().toISOString().slice(0, 10);

  const snapshot = await adsDB
    .collection("advertisements")
    .where("status", "==", "active")
    .where("placement", "==", placement)
    .get();

  snapshot.forEach(doc => {

    const ad = doc.data();

    if (today < ad.start || today > ad.expiry) return;

    const wrapper = document.createElement("div");

    const title = document.createElement("h3");
    title.textContent = ad.business;

    const image = document.createElement("img");
    image.src = ad.imageURL;
    image.alt = ad.business;
    image.style.width = "100%";

    const description = document.createElement("p");
    description.textContent = ad.description;

    wrapper.append(title, image, description);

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

}