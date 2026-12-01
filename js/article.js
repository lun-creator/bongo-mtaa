import { db } from "./firebase.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
const $=id=>document.getElementById(id);$("year").textContent=new Date().getFullYear();
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const id=new URLSearchParams(location.search).get("id");
if(!id){$("articleContent").textContent="Makala haijapatikana."; }
else try{
 const snap=await getDoc(doc(db,"posts",id));
 if(!snap.exists()||!snap.data().published){$("articleContent").textContent="Makala haijapatikana au haijachapishwa."; }
 else{
  const p=snap.data();document.title=`${p.title} | Bongo Vibes Blog`;
  const date=p.createdAt?.toDate?p.createdAt.toDate().toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}):"";
  
$("articleContent").innerHTML=`
  <span class="tag">${esc(p.category)}</span>
  <h1>${esc(p.title)}</h1>
  <p class="meta">Na ${esc(p.author||"Bongo Vibes Desk")} · ${date}</p>

  ${p.imageUrl ? `<img class="article-cover" src="${esc(p.imageUrl)}" alt="${esc(p.title)}">` : ""}

  <div class="ad-slot article-ad">
    <span class="ad-label">ADVERTISEMENT</span>
    <h3>Support our advertising partners</h3>
    <p>Promote your brand to Bongo Vibes readers.</p>
    <a href="mailto:your-email@example.com">Advertise with us</a>
  </div>

  <p class="body-copy">${esc(p.content)}</p>

  <div class="ad-slot article-ad">
    <span class="ad-label">SPONSORED</span>
    <h3>Discover more products and services</h3>
    <p>Business promotion on Bongo Vibes Blog.</p>
    <a href="mailto:your-email@example.com">Contact us</a>
  </div>

  <p><a class="side-link" href="index.html">← Rudi kwenye habari</a></p>
`;
}catch(e){console.error(e);$("articleContent").textContent="Imeshindikana kupakia makala. Hakikisha Firebase config imewekwa.";}
