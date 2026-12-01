(()=>{
"use strict";
const $=id=>document.getElementById(id),search=$("search"),category=$("category"),year=$("year"),items=[...document.querySelectorAll(".credential")],count=$("count"),more=$("more"),chips=$("chips"),dialog=$("credential-dialog"),dialogContent=$("dialog-content"),back=$("dialog-back");
let dialogQuery="",lang="en",expanded=false,listView=false,spotIndex=0,auto=true,timer=null,modalMode=null,modalProvider=null,modalFromList=false,returnFocus=null,hovering=false,focused=false;
const tr={Aerospace:"Aeroespacial",Management:"Gestión",Leadership:"Liderazgo",Product:"Producto",Technology:"Tecnología"};
const t=(en,es)=>lang==="es"?es:en;
const normalize=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
// Datos del CV generados por scripts/build.mjs a partir de data/cv.json.
const DATA=JSON.parse($("cv-data").textContent);
const publicLinks=DATA.publicLinks;
const records=items.map((el,i)=>({el,i,title:el.querySelector("h3").textContent,provider:el.querySelector("p").textContent,category:el.dataset.category,date:el.querySelector("time").dateTime,mark:[...el.querySelector(".institution-mark").classList].find(s=>s.startsWith("mark-"))}));
const featured=records.filter(r=>DATA.featured.includes(r.title));
const dateLabel=r=>new Intl.DateTimeFormat(lang==="es"?"es-ES":"en-GB",{month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(r.date+"-01T12:00:00Z"));
const catLabel=r=>t(r.category,tr[r.category]);
const node=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};

const logoSources=DATA.logos;
function enhanceLogo(el){
  const key=[...el.classList].find(s=>s.startsWith("mark-")),src=logoSources[key];
  if(!src||el.dataset.logoSource===src)return;
  el.dataset.logoSource=src;el.classList.remove("logo-loaded");el.replaceChildren();
  const img=node("img","institution-image");img.alt="";img.decoding="async";img.referrerPolicy="no-referrer";
  img.addEventListener("load",()=>{if(el.dataset.logoSource!==src||img.parentElement!==el)return;const vector=/\.svg(?:\?|$)/i.test(src);if(vector||Math.max(img.naturalWidth,img.naturalHeight)>=144){el.classList.add("logo-loaded")}else{img.remove()}});
  img.addEventListener("error",()=>{if(el.dataset.logoSource===src&&img.parentElement===el){el.classList.remove("logo-loaded");img.remove()}});
  el.append(img);img.src=src;
}
for(const el of document.querySelectorAll(".institution-mark"))enhanceLogo(el);
for(const img of document.querySelectorAll(".company-mark img")){
  const fail=()=>{if(img.dataset.fallback){const next=img.dataset.fallback;delete img.dataset.fallback;img.src=next;return}img.hidden=true;img.parentElement.classList.add("company-logo-unavailable")};
  img.addEventListener("error",fail);if(img.complete&&!img.naturalWidth)fail();
}
const mark=r=>{const e=node("span","institution-mark "+r.mark);e.setAttribute("aria-hidden","true");enhanceLogo(e);return e};
const button=(txt,fn,cls)=>{const b=node("button",cls,txt);b.type="button";b.addEventListener("click",fn);return b};
const link=(txt,url,cls)=>{const a=node("a",cls,txt);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
const linkedin=DATA.linkedinCertifications;
for(const y of [...new Set(records.map(r=>r.date.slice(0,4)))].sort().reverse()){const o=node("option","",y);o.value=y;year.append(o)}
for(const o of category.options){const b=button(o.textContent,()=>{category.value=b.dataset.value;filter()});b.dataset.value=o.value;chips.append(b)}
for(const r of records){const h=r.el.querySelector("h3"),b=button(r.title,()=>openDetail(r),"detail-trigger");h.replaceChildren(b);r.el.classList.add("interactive");r.el.append(node("span","detail-hint","View details ↗"))}
function filter(){const q=normalize(search.value.trim()),matches=records.filter(r=>(!year.value||r.date.startsWith(year.value))&&(!category.value||r.category===category.value)&&normalize([r.title,r.provider,r.category,catLabel(r),dateLabel(r),...credentialSkills(r).flatMap(s=>[s.en,s.es])].join(" ")).includes(q));const limited=!expanded&&!q&&!category.value&&!year.value;const visible=new Set(limited?matches.slice(0,9):matches);for(const r of records)r.el.hidden=!visible.has(r);$("empty-results").hidden=matches.length!==0;count.textContent=matches.length+" "+t(matches.length===1?"credential":"credentials",matches.length===1?"credencial":"credenciales");more.hidden=!!q||!!category.value||!!year.value||matches.length<=9;more.textContent=expanded?t("Show fewer","Ver menos"):t("Show all credentials","Ver todas las credenciales");more.setAttribute("aria-expanded",String(expanded));for(const b of chips.children)b.setAttribute("aria-pressed",String(b.dataset.value===category.value))}
function setView(list){listView=list;$("catalogue").classList.toggle("list-view",list);$("view-grid").setAttribute("aria-pressed",String(!list));$("view-list").setAttribute("aria-pressed",String(list))}
function showDialog(){if(!dialog.open){returnFocus=document.activeElement;dialog.showModal();document.body.style.overflow="hidden"}$("dialog-close").focus({preventScroll:true});dialog.scrollTop=0;updateTimer()}
function titleEl(title){const h=node("h2","",title);h.id="dialog-title";return h}
function renderDetail(r){modalMode={kind:"detail",r};back.hidden=!modalFromList;const box=node("div","dialog-detail");box.append(mark(r),titleEl(r.title),node("p","provider",r.provider));const dl=node("dl");for(const [k,v] of [[t("Issued","Fecha de emisión"),dateLabel(r)],[t("Learning area","Área de formación"),catLabel(r)]]){const div=node("div");div.append(node("dt","",k),node("dd","",v));dl.append(div)}box.append(dl);const ss=credentialSkills(r);if(ss.length){const section=node("div","credential-related-skills");section.append(node("h3","",t("Related skills","Competencias relacionadas")));const tags=node("div","skill-tags");tags.append(...ss.map(skillButton));section.append(tags);box.append(section)}const url=publicLinks[r.title];if(url){box.append(link(t("View public credential ↗","Ver credencial pública ↗"),url,"cta"))}else{box.append(node("p","note",t("The original certificate is not hosted on this portfolio yet. See the credential section on LinkedIn.","El certificado original todavía no está alojado en este portfolio. Consulta la sección de certificaciones de LinkedIn.")),link(t("View on LinkedIn ↗","Ver en LinkedIn ↗"),linkedin,"cta"))}dialogContent.replaceChildren(box)}
function openDetail(r){if(!dialog.open){modalProvider=null;modalFromList=false}renderDetail(r);showDialog()}
function renderList(provider){modalFromList=true;modalProvider=provider;modalMode={kind:"list",provider};back.hidden=true;const area=provider?.startsWith("area:")?provider.slice(5):null;const rs=area?records.filter(r=>r.category===area):provider?records.filter(r=>r.provider===provider):records;const box=node("div","dialog-institution");if(provider&&!area&&rs.length)box.append(mark(rs[0]));box.append(titleEl(area?t(area,tr[area]):provider||t("Explore credentials","Explorar credenciales")),node("p","note",rs.length+" "+t(rs.length===1?"credential":"credentials",rs.length===1?"credencial":"credenciales")));const input=node("input","dialog-search");input.type="search";input.value=dialogQuery;input.addEventListener("input",()=>{dialogQuery=input.value});input.placeholder=t("Search credentials…","Buscar credenciales…");input.setAttribute("aria-label",input.placeholder);const list=node("div","dialog-list");function fill(){const q=normalize(input.value);const found=rs.filter(r=>normalize([r.title,r.provider,catLabel(r),...credentialSkills(r).flatMap(s=>[s.en,s.es])].join(" ")).includes(q));list.replaceChildren(...found.map(r=>{const b=button("",()=>openDetail(r));const label=node("span");label.append(node("strong","",r.title),node("small","",r.provider+" · "+dateLabel(r)));b.append(mark(r),label);return b}));if(!found.length)list.append(node("p","note",t("No matching credentials.","No hay credenciales coincidentes.")))}input.addEventListener("input",fill);box.append(input,list);fill();dialogContent.replaceChildren(box)}
function openList(provider){dialogQuery="";renderList(provider);showDialog()}
back.addEventListener("click",()=>{const p=modalProvider;renderList(p);$("dialog-close").focus({preventScroll:true})});
$("dialog-close").addEventListener("click",()=>dialog.close());dialog.addEventListener("click",e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}});
dialog.addEventListener("close",()=>{document.body.style.overflow="";modalMode=null;modalProvider=null;modalFromList=false;if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});updateTimer()});
$("browse").addEventListener("click",e=>{e.preventDefault();openList(null)});
for(const b of document.querySelectorAll("[data-institution]"))b.addEventListener("click",()=>openList(b.dataset.institution));for(const b of document.querySelectorAll("[data-area]")){const key=b.dataset.area;const n=records.filter(r=>r.category===key).length;b.querySelector(".area-count").textContent=n;const max=Math.max(1,...Object.keys(tr).map(k=>records.filter(r=>r.category===k).length));b.querySelector(".area-meter i").style.setProperty("--fraction",String(n/max));b.addEventListener("click",()=>openList("area:"+key))}
const rail=$("institution-rail");$("rail-prev").addEventListener("click",()=>rail.scrollBy({left:-Math.max(150,rail.clientWidth*.75),behavior:motion.matches?"instant":"smooth"}));$("rail-next").addEventListener("click",()=>rail.scrollBy({left:Math.max(150,rail.clientWidth*.75),behavior:motion.matches?"instant":"smooth"}));
$("rail-controls").hidden=false;$("view-controls").hidden=false;$("view-grid").addEventListener("click",()=>setView(false));$("view-list").addEventListener("click",()=>setView(true));
const motion=matchMedia("(prefers-reduced-motion: reduce)");auto=!motion.matches;
function renderSpot(animate=false){const r=featured[spotIndex];const spotMark=$("spot-mark");spotMark.className="institution-mark "+r.mark;delete spotMark.dataset.logoSource;enhanceLogo(spotMark);$("spot-provider").textContent=r.provider;$("spot-title").textContent=r.title;$("spot-date").textContent=dateLabel(r);$("spot-position").textContent=(spotIndex+1)+" / "+featured.length;for(const [i,b] of [...$("spot-dots").children].entries()){b.setAttribute("aria-current",String(i===spotIndex));b.setAttribute("aria-label",t("Show credential ","Mostrar credencial ")+(i+1))}if(animate&&!motion.matches){const e=$("spot-open");e.classList.remove("swap");void e.offsetWidth;e.classList.add("swap")}}
function updateTimer(){clearInterval(timer);timer=null;if(auto&&!hovering&&!focused&&!dialog.open&&!$("skill-dialog").open&&!document.hidden&&!motion.matches&&!$("education-view").hidden)timer=setInterval(()=>step(1,false),7000)}
function step(n,manual=true){spotIndex=(spotIndex+n+featured.length)%featured.length;renderSpot(true);if(manual)updateTimer()}
for(let i=0;i<featured.length;i++)$("spot-dots").append(button("",()=>{spotIndex=i;renderSpot(true);updateTimer()}));
$("spot-prev").addEventListener("click",()=>step(-1));$("spot-next").addEventListener("click",()=>step(1));$("spot-open").addEventListener("click",()=>openDetail(featured[spotIndex]));
function formatPause(){$("spot-pause").textContent=auto?"Ⅱ":"▶";$("spot-pause").setAttribute("aria-label",auto?t("Pause slideshow","Pausar carrusel"):t("Play slideshow","Reproducir carrusel"));$("spot-pause").disabled=motion.matches}
$("spot-pause").addEventListener("click",()=>{auto=!auto;formatPause();updateTimer()});$("spotlight").addEventListener("mouseenter",()=>{hovering=true;updateTimer()});$("spotlight").addEventListener("mouseleave",()=>{hovering=false;updateTimer()});$("spotlight").addEventListener("focusin",()=>{focused=true;updateTimer()});$("spotlight").addEventListener("focusout",e=>{if(!$("spotlight").contains(e.relatedTarget)){focused=false;updateTimer()}});document.addEventListener("visibilitychange",updateTimer);motion.addEventListener?.("change",()=>{auto=!motion.matches;formatPause();updateTimer()});
function refresh(){document.documentElement.lang=lang;for(const el of document.querySelectorAll("[data-en][data-es]"))el.textContent=el.dataset[lang];for(const o of category.options)o.textContent=o.value?t(o.value,tr[o.value]):t("All categories","Todas las categorías");year.options[0].textContent=t("All years","Todos los años");search.placeholder=t("Course, institution or skill","Curso, institución o competencia");search.setAttribute("aria-label",search.placeholder);category.setAttribute("aria-label",t("Filter by category","Filtrar por categoría"));year.setAttribute("aria-label",t("Filter by year","Filtrar por año"));$("language").textContent=t("ES","EN");$("language").setAttribute("aria-label",t("Switch to Spanish","Cambiar a inglés"));for(const r of records){r.el.querySelector("time").textContent=dateLabel(r);r.el.querySelector("small").firstChild.textContent=catLabel(r)+" · ";r.el.querySelector(".detail-hint").textContent=t("View details ↗","Ver detalles ↗");renderCredentialPreview(r)}for(const b of chips.children)b.textContent=[...category.options].find(o=>o.value===b.dataset.value).textContent;for(const [id,en,es] of [["spot-prev","Previous credential","Credencial anterior"],["spot-next","Next credential","Credencial siguiente"],["rail-prev","Previous institutions","Instituciones anteriores"],["rail-next","Next institutions","Instituciones siguientes"],["dialog-close","Close","Cerrar"]])$(id).setAttribute("aria-label",t(en,es));formatPause();renderSpot();filter();if(dialog.open&&modalMode){if(modalMode.kind==="detail")renderDetail(modalMode.r);else renderList(modalMode.provider)}}
search.addEventListener("input",filter);category.addEventListener("change",filter);year.addEventListener("change",filter);more.addEventListener("click",()=>{expanded=!expanded;filter()});$("reset").addEventListener("click",()=>{search.value="";category.value="";year.value="";expanded=false;filter()});$("language").addEventListener("click",()=>{lang=t("es","en");try{localStorage.setItem("portfolio-language",lang)}catch{}refresh()});try{if(localStorage.getItem("portfolio-language")==="es")lang="es"}catch{}
$("total").textContent=records.length;$("institution-total").textContent=new Set(records.map(r=>r.provider)).size+1;$("area-total").textContent=new Set(records.map(r=>r.category)).size;$("spotlight").hidden=false;


// Public skill relationships transcribed from the supplied LinkedIn profile and CV (data/cv.json).
const skillData=DATA.skills;
const skillByName=new Map(skillData.map(s=>[s.en,s]));
function skillButton(s){const b=button(t(s.en,s.es),()=>openSkill(s),"skill-tag skill-"+s.kind);return b}
function credentialSkills(r){return skillData.filter(s=>s.courses.includes(r.title))}
function renderCredentialPreview(r){
  let preview=r.el.querySelector(".credential-evidence");
  if(!preview){preview=node("div","credential-evidence");r.el.insertBefore(preview,r.el.querySelector(".detail-hint"))}
  const ss=credentialSkills(r);preview.replaceChildren();preview.hidden=!ss.length;if(!ss.length)return;
  preview.append(node("span","evidence-title",ss.length+" "+t(ss.length===1?"linked skill":"linked skills",ss.length===1?"competencia vinculada":"competencias vinculadas")));
  const tags=node("div","evidence-tags");for(const s of ss.slice(0,2))tags.append(node("span","evidence-token skill-"+s.kind,t(s.en,s.es)));if(ss.length>2)tags.append(node("span","evidence-more","+"+(ss.length-2)));preview.append(tags)
}
const institutionButtons=[...document.querySelectorAll("[data-institution]")];
function renderInstitutionCounts(){for(const b of institutionButtons){let el=b.querySelector(".institution-count");if(!el){el=node("span","institution-count");b.append(el)}const n=records.filter(r=>r.provider===b.dataset.institution).length;el.textContent=n+" "+t(n===1?"credential":"credentials",n===1?"acreditación":"acreditaciones")}}
const institutionToggle=$("institution-toggle");
let showInstitutions=false;
function setInstitutionView(){rail.classList.toggle("all-institutions",showInstitutions);institutionToggle.setAttribute("aria-expanded",String(showInstitutions));institutionToggle.dataset.en=showInstitutions?"Compact view":"View all institutions";institutionToggle.dataset.es=showInstitutions?"Vista compacta":"Ver todas las instituciones";institutionToggle.textContent=institutionToggle.dataset[lang];$("rail-controls").hidden=showInstitutions;if(!showInstitutions)rail.scrollLeft=0}
institutionToggle.hidden=false;institutionToggle.addEventListener("click",()=>{showInstitutions=!showInstitutions;setInstitutionView()});setInstitutionView();renderInstitutionCounts();$("language").addEventListener("click",renderInstitutionCounts);
const skillDialog=$("skill-dialog"),skillContent=$("skill-dialog-content");
function openSkill(s){const box=node("div","skill-detail");const head=node("h2","",t(s.en,s.es));head.id="skill-dialog-title";box.append(head,node("p","note",s.source==="linkedin"?t("LinkedIn profile · documented associations","Perfil de LinkedIn · asociaciones documentadas"):t("CV · additional skill","CV · competencia adicional")));const list=node("div","skill-connections");const cs=records.filter(r=>s.courses.includes(r.title));if(cs.length){list.append(node("h3","",t("Related credentials","Acreditaciones relacionadas")));for(const r of cs){const b=button("",()=>{skillDialog.close();openDetail(r)},"skill-connection");b.append(mark(r));const tx=node("span");tx.append(node("strong","",r.title),node("small","",r.provider));b.append(tx);list.append(b)}}if(s.roles.length){list.append(node("h3","",t("Related experience","Experiencia relacionada")));for(const key of s.roles){const el=$("role-"+key);if(!el)continue;const b=button("",()=>{skillDialog.close();if(dialog.open)dialog.close();el.querySelector("details").open=true;el.scrollIntoView({behavior:motion.matches?"instant":"smooth",block:"start"});el.querySelector("summary").focus({preventScroll:true})},"skill-connection");const tx=node("span");tx.append(node("strong","",el.querySelector(".role-title").textContent),node("small","",el.querySelector(".company").textContent));b.append(tx);list.append(b)}}if(s.reportedRoles>s.roles.length)list.append(node("p","note",t("LinkedIn lists "+s.reportedRoles+" related roles; "+s.roles.length+" individually identified here.","LinkedIn indica "+s.reportedRoles+" puestos relacionados; "+s.roles.length+" identificados individualmente aquí.")));if(!cs.length&&!s.roles.length)list.append(node("p","note",t("No individual associations identified in the supplied material.","No se han identificado asociaciones individuales en el material facilitado.")));box.append(list);skillContent.replaceChildren(box);if(!skillDialog.open)skillDialog.showModal();$("skill-close").focus();updateTimer()}
$("skill-close").addEventListener("click",()=>skillDialog.close());skillDialog.addEventListener("close",updateTimer);document.addEventListener("click",e=>{const b=e.target.closest("[data-skill]");if(b&&skillByName.has(b.dataset.skill))openSkill(skillByName.get(b.dataset.skill))});
function filterSkills(){const q=normalize($("skill-search").value.trim());let n=0;for(const group of document.querySelectorAll(".professional-skills .skill-group,.skill-cv")){let visible=0;for(const b of group.querySelectorAll("[data-skill]")){const s=skillByName.get(b.dataset.skill);b.hidden=!!q&&!normalize(s.en+" "+s.es).includes(q);if(!b.hidden){visible++;if(s.source==="linkedin")n++}}group.hidden=!visible}$("skill-count").textContent=n+" "+t("LinkedIn skills","competencias de LinkedIn");$("skill-search").placeholder=t("Search skills…","Buscar competencias…")}
$("skill-search").addEventListener("input",filterSkills);filterSkills();$("language").addEventListener("click",filterSkills);
// One document, with credentials before experience and projects.
const navLinks=[...document.querySelectorAll("[data-section]")];
const navSections={education:$("education-view"),experience:$("experience"),projects:$("projects")};
const heroName=document.querySelector(".hero h1");
function fitName(){if(!heroName)return;heroName.style.removeProperty("font-size");const available=heroName.clientWidth,needed=heroName.scrollWidth;if(available>0&&needed>available+1){const size=parseFloat(getComputedStyle(heroName).fontSize);heroName.style.fontSize=Math.max(10,Math.floor(size*available/needed*.99*10)/10)+"px"}}
function updateNavigation(){let key="education";const line=window.innerHeight*.32;for(const k of ["experience","projects"]){if(navSections[k].getBoundingClientRect().top<=line)key=k}for(const link of navLinks){if(link.dataset.section===key)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current")}}
const roles=[...document.querySelectorAll(".career-card")],expand=$("expand-roles");
function updateExpand(){const all=roles.every(x=>x.open);expand.dataset.en=all?"Collapse all":"Expand all";expand.dataset.es=all?"Contraer todo":"Expandir todo";expand.textContent=expand.dataset[lang];expand.setAttribute("aria-expanded",String(all))}
expand.hidden=false;expand.addEventListener("click",()=>{const open=!roles.every(x=>x.open);roles.forEach(x=>x.open=open);updateExpand()});for(const role of roles)role.addEventListener("toggle",updateExpand);updateExpand();
let progressPending=false;
const railLinks=[...document.querySelectorAll("[data-rail]")];const railSections=railLinks.map(a=>({a,target:$(a.dataset.rail)}));let railActive=null;
function updateRail(fraction){let current=railSections[0];const line=Math.min(180,window.innerHeight*.28);for(const item of railSections){if(item.target.getBoundingClientRect().top<=line)current=item}if(fraction>=.997&&fraction>0)current=railSections.at(-1);if(railActive!==current){railActive=current;for(const item of railSections){if(item===current)item.a.setAttribute("aria-current","location");else item.a.removeAttribute("aria-current")}}$("rail-current").textContent=current.a.querySelector(".rail-label").textContent;$("rail-progress-fill").style.width=(fraction*100)+"%"}
function updateProgress(){progressPending=false;updateNavigation();const max=document.documentElement.scrollHeight-window.innerHeight;const fraction=max>0?Math.max(0,Math.min(1,window.scrollY/max)):0;$("reading-fill").style.transform="scaleX("+fraction+")";updateRail(fraction)}
function queueProgress(){if(!progressPending){progressPending=true;requestAnimationFrame(updateProgress)}}
window.addEventListener("scroll",queueProgress,{passive:true});window.addEventListener("resize",()=>{fitName();queueProgress()});document.fonts?.ready.then(fitName);fitName();updateProgress();$("language").addEventListener("click",queueProgress);for(const item of railSections)item.a.addEventListener("click",queueProgress);if("ResizeObserver" in window){const railResize=new ResizeObserver(queueProgress);railResize.observe(document.querySelector("main"))}

// Replay reveals each time content re-enters the viewport, in either direction.
if("IntersectionObserver" in window){
  const targets=[...document.querySelectorAll(".credential,.learning-area,.institution-grid button,.career-card,.venture-card,.skill-group,.language-group")];
  const visible=new Set();
  let observer=null,lastY=window.scrollY,direction=1;
  window.addEventListener("scroll",()=>{const y=window.scrollY;if(y!==lastY)direction=y>lastY?1:-1;lastY=y},{passive:true});
  function onReveal(entries){
    for(const entry of entries){
      const el=entry.target;
      if(!entry.isIntersecting){
        visible.delete(el);el.classList.remove("reveal-now");continue;
      }
      if(visible.has(el))continue;
      visible.add(el);
      if(motion.matches)continue;
      el.style.setProperty("--reveal-y","0px");
      el.classList.add("reveal-now");
    }
  }
  function configureReveals(){
    if(observer)observer.disconnect();
    visible.clear();
    for(const el of targets)el.classList.remove("reveal-now");
    if(motion.matches)return;
    observer=new IntersectionObserver(onReveal,{threshold:0});
    for(const [i,el] of targets.entries()){
      el.style.setProperty("--reveal-delay",String((i%3)*45)+"ms");
      observer.observe(el);
    }
  }
  configureReveals();
  motion.addEventListener?.("change",configureReveals);
}
refresh();filterSkills();renderInstitutionCounts();updateProgress();updateTimer();
})();