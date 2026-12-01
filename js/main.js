import { db } from "./firebase.js";
import { collection, getDocs, query, where, limit } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

const $ = id => document.getElementById(id);
let allPosts = [], slides = [], slideIndex = 0, activeCategory = "All", searchTerm = "";
const fallbackImage = "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80";
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const imageFor = p => p.imageUrl || fallbackImage;
const dateFor = p => p.createdAt?.toDate ? p.createdAt.toDate().toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}) : "Karibuni";

$("today").textContent = new Date().toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
$("year").textContent = new Date().getFullYear();

function articleUrl(id){ return `article.html?id=${encodeURIComponent(id)}`; }
function renderSlides(){
  if(!slides.length){ $("heroTitle").innerHTML="Bongo na Dunia.<br><em>Habari kwa wakati!</em>"; return; }
  const p=slides[slideIndex];
  $("heroTitle").textContent=p.title;
  $("heroExcerpt").textContent=p.excerpt;
  $("heroCategory").textContent=p.category || "HABARI";
  $("heroImage").src=imageFor(p); $("heroImage").alt=p.title;
  $("heroLink").href=articleUrl(p.id); $("heroImageLink").href=articleUrl(p.id);
  $("dots").innerHTML=slides.map((_,i)=>`<button aria-label="Slide ${i+1}" class="${i===slideIndex?"active":""}" data-slide="${i}"></button>`).join("");
  $("dots").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{slideIndex=Number(b.dataset.slide);renderSlides();}));
}
function featureCard(p){return `<a class="feature-card" href="${articleUrl(p.id)}"><img src="${safe(imageFor(p))}" alt="${safe(p.title)}" loading="lazy"><div class="feature-copy"><span class="tag">${safe(p.category)}</span><h3>${safe(p.title)}</h3><p>${safe(p.excerpt)}</p><span class="meta">${dateFor(p)} · ${safe(p.author||"Bongo Vibes Desk")}</span></div></a>`;}
function miniCard(p){return `<a class="mini-post" href="${articleUrl(p.id)}"><img src="${safe(imageFor(p))}" alt="" loading="lazy"><div><span class="tag">${safe(p.category)}</span><h3>${safe(p.title)}</h3><small class="meta">${dateFor(p)}</small></div></a>`;}
function articleCard(p){return `<article class="article-card"><a href="${articleUrl(p.id)}"><img src="${safe(imageFor(p))}" alt="${safe(p.title)}" loading="lazy"></a><div class="card-body"><span class="tag">${safe(p.category)}</span><h3><a href="${articleUrl(p.id)}">${safe(p.title)}</a></h3><p>${safe(p.excerpt)}</p><div class="meta">${dateFor(p)} · ${safe(p.author||"Bongo Vibes Desk")}</div><p><a class="read-more" href="${articleUrl(p.id)}">Soma zaidi →</a></p></div></article>`;}
function render(){
  const featured=allPosts.filter(p=>p.featured).slice(0,4);
  slides=featured.length?featured:allPosts.slice(0,4);
  if(slideIndex>=slides.length)slideIndex=0; renderSlides();
  const top=allPosts.slice(0,4);
  $("featuredGrid").innerHTML=top.length?`${featureCard(top[0])}<div class="feature-list">${top.slice(1).map(miniCard).join("")}</div>`:"<p class='loading-card'>Bado hakuna habari. Admin anaweza kuchapisha makala ya kwanza.</p>";
  const trending=allPosts.slice(0,5);
  $("trendingList").innerHTML=trending.length?trending.map((p,i)=>`<a class="trend-item" href="${articleUrl(p.id)}"><span class="trend-num">${i+1}</span><div><h4>${safe(p.title)}</h4><small>${safe(p.category)} · ${dateFor(p)}</small></div></a>`).join(""):"<p class='muted'>Hakuna habari bado.</p>";
  const filtered=allPosts.filter(p=>(activeCategory==="All"||p.category===activeCategory)&&(`${p.title} ${p.excerpt} ${p.content} ${p.category}`).toLowerCase().includes(searchTerm));
  $("articlesGrid").innerHTML=filtered.map(articleCard).join("");
  $("emptyState").hidden=filtered.length>0;
  $("ticker").textContent=allPosts.slice(0,5).map(p=>p.title).join("  •  ")||"Karibu Bongo Vibes Blog — habari mpya zinaendelea kupakiwa.";
}
function setCategory(cat){activeCategory=cat;document.querySelectorAll("[data-category]").forEach(b=>b.classList.toggle("selected",b.dataset.category===cat));render();}
document.querySelectorAll("#categoryPills button").forEach(b=>b.addEventListener("click",()=>setCategory(b.dataset.category)));
document.querySelectorAll(".nav [data-category]").forEach(a=>a.addEventListener("click",()=>setCategory(a.dataset.category)));
$("clearFilter").addEventListener("click",()=>{searchTerm="";$("searchInput").value="";setCategory("All");});
function search(){searchTerm=$("searchInput").value.trim().toLowerCase();$("latest").scrollIntoView({behavior:"smooth"});render();}
$("searchBtn").addEventListener("click",search);$("searchInput").addEventListener("keydown",e=>{if(e.key==="Enter")search();});
$("prevSlide").addEventListener("click",()=>{if(slides.length){slideIndex=(slideIndex-1+slides.length)%slides.length;renderSlides();}});
$("nextSlide").addEventListener("click",()=>{if(slides.length){slideIndex=(slideIndex+1)%slides.length;renderSlides();}});
setInterval(()=>{if(slides.length>1){slideIndex=(slideIndex+1)%slides.length;renderSlides();}},6000);
$("newsletterForm").addEventListener("submit",e=>{e.preventDefault();$("newsletterMessage").textContent="Asante! Newsletter bado inahitaji kuunganishwa na huduma ya email kabla ya kupokea subscribers.";});
try{
  const q=query(collection(db,"posts"),where("published","==",true),limit(60));
  const snap=await getDocs(q);allPosts=snap.docs.map(d=>({id:d.id,...d.data()}));
  allPosts.sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0));render();
}catch(err){console.error(err);$("featuredGrid").innerHTML="<p class='loading-card'>Firebase haijaunganishwa bado. Fuata README kuweka config na database rules.</p>";$("articlesGrid").innerHTML="";}
