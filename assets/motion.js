// Precision layer behaviour: hero entrance, metric count-up, empty-state
// actions and explanations. Motion is skipped under prefers-reduced-motion.
(()=>{
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const $=id=>document.getElementById(id);

// Hero: start the ground-track wipe once fonts are in, so nothing reflows mid-animation.
const hero=document.querySelector(".hero");
if(hero){const go=()=>requestAnimationFrame(()=>hero.classList.add("is-ready"));(document.fonts?.ready||Promise.resolve()).then(go,go)}

// Metrics: count up once when the strip first becomes visible.
const metrics=document.querySelector(".metrics");
if(metrics&&"IntersectionObserver" in window&&!reduce.matches){
  const io=new IntersectionObserver(entries=>{
    if(!entries.some(e=>e.isIntersecting))return;io.disconnect();
    for(const el of metrics.querySelectorAll("strong")){
      const m=el.textContent.trim().match(/^(\d+)(.*)$/);if(!m)continue;
      const end=+m[1],suffix=m[2],t0=performance.now(),dur=700;
      const tick=now=>{const p=Math.min(1,(now-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=Math.round(end*e)+suffix;if(p<1)requestAnimationFrame(tick)};
      requestAnimationFrame(tick);
    }
  },{threshold:.4});
  io.observe(metrics);
}

// Empty states: give every empty result a way out (UX-08).
document.addEventListener("click",e=>{
  if(e.target.closest("[data-reset-filters]"))$("reset")?.click();
  if(e.target.closest("[data-clear-skills]")){const s=$("skill-search");s.value="";s.dispatchEvent(new Event("input",{bubbles:true}));s.focus()}
});
const skillSearch=$("skill-search"),skillEmpty=$("skill-empty");
function updateSkillEmpty(){
  if(!skillSearch||!skillEmpty)return;
  const groups=[...document.querySelectorAll(".professional-skills .skill-group,.skill-cv")];
  skillEmpty.hidden=!skillSearch.value.trim()||groups.some(g=>!g.hidden);
}
skillSearch?.addEventListener("input",updateSkillEmpty);

// Disabled pause button: say why (UX-09).
const pause=$("spot-pause"),note=$("spot-pause-note");
function explainPause(){
  if(!pause||!note)return;
  note.hidden=!pause.disabled;
  if(pause.disabled){pause.setAttribute("aria-describedby","spot-pause-note");pause.title=note.textContent.trim()}
  else{pause.removeAttribute("aria-describedby");pause.removeAttribute("title")}
}
explainPause();
reduce.addEventListener?.("change",()=>setTimeout(explainPause));
$("language")?.addEventListener("click",()=>setTimeout(explainPause));
})();

// Experience chart: draw the role bars once when the intro scrolls into view.
(()=>{
const chart=document.querySelector(".intro-chart");if(!chart)return;
if(matchMedia("(prefers-reduced-motion: reduce)").matches||!("IntersectionObserver" in window)){chart.classList.add("is-drawn");return}
const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){chart.classList.add("is-drawn");io.disconnect()}},{threshold:.3});io.observe(chart);
})();
