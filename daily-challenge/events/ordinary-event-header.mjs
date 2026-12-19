// Ordinary-event-only mobile shell. Reuse the canonical TIPDaily header and disclosure.
const mobile=()=>matchMedia('(max-width:650px), (max-width:960px) and (max-height:600px) and (orientation:landscape) and (pointer:coarse)');
let listening=false,started=false;
const markup=`<header class="tip-app-header tipdaily-event-product-header" style="display:none">
    <div class="tip-app-header__row">
      <a class="tip-app-header__identity" href="../" aria-label="TIPDaily home">
        <span class="tip-app-header__mark" aria-hidden="true"><svg viewBox="0 0 24 26" aria-hidden="true" focusable="false"><path d="M3 2.5 Q7.5 5.2 12 2.5 Q16.5 5.2 21 2.5 V13 C21 17.8 18.3 20.2 12 24 C5.7 20.2 3 17.8 3 13 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></span>
        <span class="tip-app-header__copy"><h1 class="tip-app-header__name">TIP<strong>Daily</strong></h1><span class="tip-app-header__descriptor">Daily Challenge</span></span>
      </a>
      <button class="tip-app-header__menu" id="tip-products-toggle" type="button" aria-label="Explore TIP products" aria-expanded="false" aria-controls="tip-product-navigation">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
      </button>
    </div>
    <nav class="tip-product-nav" id="tip-product-navigation" aria-label="TIP products" hidden>
      <div class="tip-product-nav__head"><h2>Explore The Irish Par</h2><button class="tip-product-nav__close" type="button" id="tip-products-close" aria-label="Close product navigation">×</button></div>
      <a class="tip-product-nav__link" href="https://www.theirishpar.com/" data-tip-external><span>The Irish Par<small>Golf. Beyond the Course.</small></span><span aria-hidden="true">↗</span></a>
      <h3>TIP Games</h3>
      <span class="tip-product-nav__link tip-product-nav__current" aria-current="page"><span>TIPDaily<small>Daily Challenge</small></span><span class="tip-product-nav__status">Current</span></span>
      <a class="tip-product-nav__link" href="https://gavinolearygh.github.io/TIPWars/" data-tip-external><span>TIPWars<small>Golf Strategy Simulation</small></span><span aria-hidden="true">↗</span></a>
      <h3>TIPOS</h3>
      <a class="tip-product-nav__link" href="https://gavinolearygh.github.io/TIPOS_V3.0/" data-tip-external><span>TIPCoach<small>Tell · Ask · Explore</small></span><span aria-hidden="true">↗</span></a>
      <a class="tip-product-nav__link" href="https://gavinolearygh.github.io/TIP7_v0.1/" data-tip-external><span>TIP7<small>Stretch &amp; Strength</small></span><span aria-hidden="true">↗</span></a>
      <a class="tip-product-nav__link" href="https://gavinolearygh.github.io/TIP9_v0.1/" data-tip-external><span>TIP9<small>Swing &amp; Skill</small></span><span aria-hidden="true">↗</span></a>
      <p class="tipdaily-product-status" id="tipdaily-product-status" role="status" hidden></p>
    </nav>
  </header>`;
export function mountOrdinaryEventHeader(){
 if(!document.body.classList.contains('tipdaily-standard-event'))return;
 const media=mobile();
 if(!listening){
  listening=true;
  media.addEventListener?.('change',()=>mountOrdinaryEventHeader());
 }
 if(!media.matches||started)return;
 started=true;
 const sheet=document.createElement('link');
 sheet.rel='stylesheet';sheet.href=new URL('../daily/tip-shell-v1.1.css?v=1.1.0',import.meta.url).href;
 sheet.addEventListener('load',async()=>{
  // The old event masthead remains in place until the normal header is ready.
  if(!document.body.classList.contains('tipdaily-standard-event'))return;
  const template=document.createElement('template');template.innerHTML=markup;
  const preview=location.protocol==='https:'&&location.hostname==='gavinolearygh.github.io';
  if(preview){
   const heading=[...template.content.querySelectorAll('h3')].find(h=>h.textContent==='TIPOS');
   if(heading)heading.textContent='TIP Training';
  }
  document.body.prepend(template.content);
  if(preview){
   try{
    const {fillProductPanel}=await import('../../tipcore-panel-phase5.mjs?v=brand015');
    fillProductPanel(document,'tipdaily');
   }catch{/* Preserve the original ordinary-event disclosure if the local registry is unavailable. */}
  }
  try{
   await import('../daily/tipdaily-product-nav.js?v=1.1.0');
   document.body.classList.add('tipdaily-has-event-header');
  }catch{/* Keep the original event navigation if the disclosure asset is unavailable. */}
 },{once:true});
 document.head.append(sheet);
}
