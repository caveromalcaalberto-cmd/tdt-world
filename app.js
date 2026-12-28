const SOURCE="https://iptv-org.github.io/iptv/index.m3u";
const $=id=>document.getElementById(id);
let all=[],hls=null;
const favKey="tdt-world-favorites-v2";
const favorites=new Set(JSON.parse(localStorage.getItem(favKey)||"[]"));
const continentMap={};
const continentCodes={
"América":"AG AI AW BB BL BM BQ BS BZ CA CL CO CR CU CW DM DO EC FK GD GF GL GP GT GY HN HT JM KN KY LC MF MQ MS MX NI PA PE PM PR PY SR SV SX TC TT US UY VC VE VG VI AR BO BR",
"Europa":"AD AL AT AX BA BE BG BY CH CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SJ SK SM TR UA VA XK",
"Asia":"AE AF AM AZ BD BH BN BT CN GE HK ID IN IQ IR JO JP KG KH KP LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TW UZ VN YE",
"África":"AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG ZA ZM ZW",
"Oceanía":"AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PW SB TK TO TV VU WF WS"
};
for(const [continent,codes] of Object.entries(continentCodes)){
  for(const code of codes.split(" "))continentMap[code]=continent;
}
const norm=s=>(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function parseM3U(src){
const countryAliases={
"peru":"PE","perú":"PE",
"united states":"US","usa":"US","estados unidos":"US",
"canada":"CA","mexico":"MX","méxico":"MX",
"brazil":"BR","brasil":"BR",
"argentina":"AR","chile":"CL","colombia":"CO",
"ecuador":"EC","venezuela":"VE","bolivia":"BO",
"paraguay":"PY","uruguay":"UY",
"spain":"ES","españa":"ES","france":"FR",
"germany":"DE","italy":"IT","italia":"IT",
"united kingdom":"GB","portugal":"PT",
"japan":"JP","china":"CN","india":"IN",
"australia":"AU","new zealand":"NZ",
"south africa":"ZA"
};
let rows=[],meta=null;
for(const raw of src.split(/\r?\n/)){
const line=raw.trim();
if(line.startsWith("#EXTINF:")){
const a={};
for(const m of line.matchAll(/([\w-]+)="([^"]*)"/g))
a[m[1].toLowerCase()]=m[2];
const name=line.slice(line.lastIndexOf(",")+1).trim();
let country=(a["tvg-country"]||"").split(";")[0].trim().toUpperCase();
if(!country){
const matches=[...name.matchAll(/\(([^)]+)\)/g)];
for(const m of matches){
const found=countryAliases[m[1].trim().toLowerCase()];
if(found){country=found;break;}
}
}
meta={
name,
country,
category:a["group-title"]||"General",
language:a["tvg-language"]||"",
id:a["tvg-id"]||""
};
}else if(line.startsWith("http")&&meta){
rows.push({...meta,id:meta.id||norm(meta.name)+norm(meta.country),urls:[line]});
meta=null;
}}
return rows;
}
let rows=[],meta=null;
for(const raw of src.split(/\r?\n/)){
const line=raw.trim();
if(line.startsWith("#EXTINF:")){
const a={};for(const m of line.matchAll(/([\w-]+)="([^"]*)"/g))a[m[1].toLowerCase()]=m[2];
meta={name:line.slice(line.lastIndexOf(",")+1).trim(),country:a["tvg-country"]||"",category:a["group-title"]||"General",language:a["tvg-language"]||"",id:a["tvg-id"]||""};
}else if(line.startsWith("http")&&meta){
rows.push({...meta,id:meta.id||norm(meta.name)+norm(meta.country),urls:[line]});meta=null;
}}
return rows;
}
function dedupe(rows){
const map=new Map();
for(const c of rows){
const k=(c.id||norm(c.name+c.country)).toLowerCase();
if(!map.has(k))map.set(k,{...c,urls:[...c.urls]});
else for(const u of c.urls)if(!map.get(k).urls.includes(u))map.get(k).urls.push(u);
}
return [...map.values()];
}
function setupContinents(){
const toolbar=document.querySelector(".toolbar");
if(!toolbar||$("continent"))return;
const s=document.createElement("select");
s.id="continent";s.setAttribute("aria-label","Continente");
s.innerHTML='<option value="">Todos los continentes</option>'+["América","Europa","Asia","África","Oceanía"].map(x=>`<option>${x}</option>`).join("");
toolbar.insertBefore(s,$("country"));
s.addEventListener("change",()=>{populateCountries();render()});
}
function populateCountries(){
const continent=$("continent")?.value||"";
const countries=[...new Set(all.filter(c=>!continent||continentMap[c.country.split(";")[0].trim().toUpperCase()]===continent).map(c=>c.country).filter(Boolean))].sort();
const old=$("country").value;
$("country").innerHTML='<option value="">Todos los países</option>'+countries.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");
if(countries.includes(old))$("country").value=old;
}
function populateFilters(){
setupContinents();populateCountries();
const cats=[...new Set(all.map(c=>c.category).filter(Boolean))].sort();
$("category").innerHTML='<option value="">Todas las categorías</option>'+cats.map(x=>`<option>${esc(x)}</option>`).join("");
}
function render(){
const q=norm($("search").value),co=$("country").value,ca=$("category").value,cont=$("continent")?.value||"",only=$("only-fav").checked;
const list=all.filter(c=>
(!q||norm(c.name+" "+c.country+" "+c.category+" "+c.language).includes(q))&&
(!co||c.country===co)&&(!ca||c.category===ca)&&
(!cont||continentMap[c.country.split(";")[0].trim().toUpperCase()]===cont)&&
(!only||favorites.has(c.id)));
$("count").textContent=`${list.length.toLocaleString()} canales`;
$("channels").innerHTML=list.slice(0,2000).map(c=>`
<button class="channel" data-id="${esc(c.id)}" type="button">
<span class="channeltext"><strong>${esc(c.name)}</strong>
<small>${esc(c.country||"País no indicado")} · ${esc(c.category)} · ${esc(c.language)}</small></span>
<span class="fav ${favorites.has(c.id)?"active":""}" data-fav="${esc(c.id)}">${favorites.has(c.id)?"★":"☆"}</span>
</button>`).join("")||"<p>No se encontraron canales.</p>";
document.querySelectorAll(".channel").forEach(b=>b.onclick=e=>{
if(e.target.closest("[data-fav]"))return;
const c=all.find(x=>x.id===b.dataset.id);if(c)play(c);
});
document.querySelectorAll("[data-fav]").forEach(el=>el.onclick=e=>{
e.stopPropagation();const id=el.dataset.fav;
favorites.has(id)?favorites.delete(id):favorites.add(id);
localStorage.setItem(favKey,JSON.stringify([...favorites]));render();
});
}
function play(c){
const v=$("video");$("playing").textContent=c.name;
if(hls){hls.destroy();hls=null}
let index=0;
function start(){
const url=c.urls[index];if(!url)return;
v.pause();v.removeAttribute("src");v.load();
if(window.Hls&&Hls.isSupported()){
hls=new Hls();hls.loadSource(url);hls.attachMedia(v);
hls.on(Hls.Events.MANIFEST_PARSED,()=>v.play().catch(()=>{}));
hls.on(Hls.Events.ERROR,(e,d)=>{if(d.fatal&&index<c.urls.length-1){hls.destroy();hls=null;index++;start()}});
}else{v.src=url;v.play().catch(()=>{})}
}
v.onerror=()=>{if(index<c.urls.length-1){index++;start()}};
start();
}
async function load(){
$("status").textContent="Actualizando canales internacionales…";
try{
const r=await fetch(SOURCE+"?t="+Date.now());
if(!r.ok)throw Error();
all=dedupe(parseM3U(await r.text()));
populateFilters();render();
$("status").textContent=`Catálogo cargado: ${all.length.toLocaleString()} canales.`;
}catch(e){$("status").textContent="No se pudo cargar el catálogo. Comprueba tu conexión."}
}
$("search").addEventListener("input",render);
$("country").addEventListener("change",render);
$("category").addEventListener("change",render);
$("only-fav").addEventListener("change",render);
$("refresh").addEventListener("click",load);
if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
setupContinents();load();
