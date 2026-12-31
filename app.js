const SOURCE="https://iptv-org.github.io/iptv/index.m3u";
const CHANNELS_API="https://iptv-org.github.io/api/channels.json";
const COUNTRIES_API="https://iptv-org.github.io/api/countries.json";
const $=id=>document.getElementById(id);
let all=[],hls=null,countryNames=new Map(),countryFlags=new Map(),apiChannelCountries=new Map();
const favKey="tdt-world-favorites-v2";
const favorites=new Set(JSON.parse(localStorage.getItem(favKey)||"[]"));

/* ISO-3166 alpha-2 to continent. Territories are assigned to their geographic region. */
const continentCodes={
"América del Norte":"US CA MX GL BM PM","América Central":"BZ CR SV GT HN NI PA",
"Caribe":"AG AI AW BB BL BQ BS CU CW DM DO GD GP HT JM KN KY LC MF MQ MS PR SX TC TT VC VG VI",
"América del Sur":"AR BO BR CL CO EC FK GF GY PE PY SR UY VE",
"Europa":"AD AL AT AX BA BE BG BY CH CY CZ DE DK EE ES FI FO FR GB GG GI GR HR HU IE IM IS IT JE LI LT LU LV MC MD ME MK MT NL NO PL PT RO RS SE SI SJ SK SM TR UA VA XK",
"Asia":"AE AF AM AZ BD BH BN BT CN GE HK ID IN IQ IR JO JP KG KH KP KR KW KZ LA LB LK MM MN MO MV MY NP OM PH PK PS QA SA SG SY TH TJ TL TM TW UZ VN YE",
"África":"AO BF BI BJ BW CD CF CG CI CM CV DJ DZ EG EH ER ET GA GH GM GN GQ GW KE KM LR LS LY MA MG ML MR MU MW MZ NA NE NG RW SC SD SL SN SO SS ST SZ TD TG TN TZ UG ZA",
"Oceanía":"AS AU CK FJ FM GU KI MH MP NC NF NR NU NZ PF PG PW SB TK TO TV VU WF WS"
};
const continentMap={};
for(const [continent,codes] of Object.entries(continentCodes))
  for(const code of codes.split(/\s+/))continentMap[code]=continent;

const norm=s=>(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function countryCode(raw){
  const value=(raw||"").split(/[;,]/)[0].trim();
  if(/^[A-Z]{2}$/.test(value.toUpperCase()))return value.toUpperCase();
  const aliases={
    "peru":"PE","united states":"US","usa":"US","estados unidos":"US","canada":"CA",
    "mexico":"MX","brazil":"BR","brasil":"BR","argentina":"AR","chile":"CL",
    "colombia":"CO","ecuador":"EC","venezuela":"VE","bolivia":"BO","paraguay":"PY",
    "uruguay":"UY","spain":"ES","espana":"ES","france":"FR","germany":"DE",
    "italy":"IT","italia":"IT","united kingdom":"GB","uk":"GB","portugal":"PT",
    "japan":"JP","china":"CN","india":"IN","australia":"AU","new zealand":"NZ",
    "south africa":"ZA"
  };
  return aliases[norm(value)]||"";
}
function parseM3U(src){
  const rows=[];let meta=null;
  for(const raw of src.split(/\r?\n/)){
    const line=raw.trim();
    if(line.startsWith("#EXTINF:")){
      const a={};
      for(const m of line.matchAll(/([\w-]+)="([^"]*)"/g))a[m[1].toLowerCase()]=m[2];
      meta={
        name:line.slice(line.lastIndexOf(",")+1).trim(),
        country:countryCode(a["tvg-country"]||""),
        tvgId:(a["tvg-id"]||"").trim(),
        category:a["group-title"]||"General",
        language:a["tvg-language"]||""
      };
    }else if(/^https?:\/\//i.test(line)&&meta){
      const id=meta.tvgId||norm(meta.name)+"-"+(meta.country||"xx");
      rows.push({...meta,id,urls:[line]});meta=null;
    }
  }
  return rows;
}
function dedupe(rows){
  const map=new Map();
  for(const c of rows){
    const k=(c.tvgId||c.id).toLowerCase();
    if(!map.has(k))map.set(k,{...c,urls:[...c.urls]});
    else for(const u of c.urls)if(!map.get(k).urls.includes(u))map.get(k).urls.push(u);
  }
  return [...map.values()];
}
async function fetchJson(url){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),18000);
  try{
    const r=await fetch(url,{signal:controller.signal,cache:"no-cache"});
    if(!r.ok)throw Error("HTTP "+r.status);
    return await r.json();
  }finally{clearTimeout(timer)}
}
async function loadCountryData(){
  const results=await Promise.allSettled([fetchJson(CHANNELS_API),fetchJson(COUNTRIES_API)]);
  if(results[0].status==="fulfilled"){
    for(const item of results[0].value){
      if(item.id&&item.country)apiChannelCountries.set(item.id,item.country.toUpperCase());
    }
  }
  if(results[1].status==="fulfilled"){
    for(const item of results[1].value){
      if(item.code&&item.name){
        countryNames.set(item.code.toUpperCase(),item.name);
        if(item.flag)countryFlags.set(item.code.toUpperCase(),item.flag);
      }
    }
  }
  for(const c of all){
    const fromApi=c.tvgId?apiChannelCountries.get(c.tvgId):"";
    if(fromApi)c.country=fromApi;
    if(!countryNames.has(c.country)&&c.country)c.countryName=c.country;
  }
}
function countryLabel(code){
  if(!code)return "País no indicado";
  const flag=countryFlags.get(code)||"";
  return `${flag?flag+" ":""}${countryNames.get(code)||code}`;
}
function setupContinents(){
  const toolbar=document.querySelector(".toolbar");
  if(!toolbar||$("continent"))return;
  const s=document.createElement("select");s.id="continent";
  s.setAttribute("aria-label","Continente");
  s.innerHTML='<option value="">Todos los continentes</option>'+
    Object.keys(continentCodes).map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");
  toolbar.insertBefore(s,$("country"));
  s.addEventListener("change",()=>{populateCountries();render()});
}
function populateCountries(){
  const continent=$("continent")?.value||"";
  const countries=[...new Set(all.filter(c=>!continent||continentMap[c.country]===continent)
    .map(c=>c.country).filter(Boolean))].sort((a,b)=>countryLabel(a).localeCompare(countryLabel(b),"es"));
  const old=$("country").value;
  $("country").innerHTML='<option value="">Todos los países</option>'+
    countries.map(code=>`<option value="${esc(code)}">${esc(countryLabel(code))}</option>`).join("");
  if(countries.includes(old))$("country").value=old;
}
function populateFilters(){
  setupContinents();populateCountries();
  const cats=[...new Set(all.map(c=>c.category).filter(Boolean))].sort();
  $("category").innerHTML='<option value="">Todas las categorías</option>'+
    cats.map(x=>`<option value="${esc(x)}">${esc(x)}</option>`).join("");
}
function render(){
  const q=norm($("search").value),co=$("country").value,ca=$("category").value,
    cont=$("continent")?.value||"",only=$("only-fav").checked;
  const list=all.filter(c=>
    (!q||norm(c.name+" "+countryLabel(c.country)+" "+c.category+" "+c.language).includes(q))&&
    (!co||c.country===co)&&(!ca||c.category===ca)&&
    (!cont||continentMap[c.country]===cont)&&(!only||favorites.has(c.id)));
  $("count").textContent=`${list.length.toLocaleString()} canales`;
  $("channels").innerHTML=list.slice(0,2000).map(c=>`
    <button class="channel" data-id="${esc(c.id)}" type="button">
      <span class="channeltext"><strong>${esc(c.name)}</strong>
      <small>${esc(countryLabel(c.country))} · ${esc(c.category)} · ${esc(c.language)}</small></span>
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
  let index=0,failed=false;
  const tryNext=()=>{
    if(failed)return;
    if(index>=c.urls.length){$("playing").textContent=c.name+" — señal no disponible";return}
    const url=c.urls[index++];v.pause();v.removeAttribute("src");v.load();
    if(window.Hls&&Hls.isSupported()){
      hls=new Hls();hls.loadSource(url);hls.attachMedia(v);
      hls.on(Hls.Events.MANIFEST_PARSED,()=>v.play().catch(()=>{}));
      hls.on(Hls.Events.ERROR,(e,d)=>{if(d.fatal){hls.destroy();hls=null;tryNext()}});
    }else{v.src=url;v.play().catch(()=>tryNext())}
  };
  v.onerror=()=>tryNext();tryNext();
}
async function load(){
  $("status").textContent="Actualizando catálogo y datos de países…";
  try{
    const [m3u]=await Promise.all([fetch(SOURCE+"?t="+Date.now()).then(r=>{if(!r.ok)throw Error("M3U "+r.status);return r.text()})]);
    all=dedupe(parseM3U(m3u));
    await loadCountryData();
    populateFilters();render();
    const known=all.filter(c=>c.country).length;
    $("status").textContent=`Catálogo cargado: ${all.length.toLocaleString()} canales · ${known.toLocaleString()} con país identificado.`;
  }catch(e){
    $("status").textContent="No se pudo cargar el catálogo. Comprueba tu conexión e inténtalo de nuevo.";
  }
}
$("search").addEventListener("input",render);
$("country").addEventListener("change",render);
$("category").addEventListener("change",render);
$("only-fav").addEventListener("change",render);
$("refresh").addEventListener("click",load);
if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(()=>{});
setupContinents();load();
