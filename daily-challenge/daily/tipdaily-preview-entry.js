/* Phase 8: exact GitHub Pages host only. No gameplay, device or scoring changes. */
(() => {
  const root='/TIPOS_V3.0/daily-challenge/';
  if(location.hostname!=='gavinolearygh.github.io'||location.protocol!=='https:'||!location.pathname.startsWith(root) )return;
  const selection=new URLSearchParams(location.search).get('layout');
  const key='tipdaily-pages-layout:v1';
  let legacy=selection==='desktop';
  try {
    if(window.self===window.top&&(selection==='desktop'||selection==='mobile'))sessionStorage.setItem(key,selection);
    if(!selection)legacy=sessionStorage.getItem(key)==='desktop';
  }catch{}
  if(!legacy&&!new URLSearchParams(location.search).has('event')&&/\/course\/(?:index\.html|cross-country\.html)?$/.test(location.pathname)){
    document.addEventListener('DOMContentLoaded',()=>{
      if(document.getElementById('tip-product-navigation'))void import(new URL(root+'daily/tipdaily-menu-phase5.mjs',location.origin).href).catch(()=>{});
    },{once:true});
  }
  if(window.self!==window.top)return;
  // On narrow screens and existing touch-landscape layouts the native responsive page
  // already delivers the approved mobile UI. The frame is only a wide-screen test viewport.
  const narrowTouch=matchMedia('(pointer:coarse)').matches&&(screen.width<=560||(screen.width<=960&&screen.height<=600&&screen.width>screen.height));
  const nativeMobile=narrowTouch||matchMedia('(max-width:560px), (max-width:960px) and (max-height:600px) and (orientation:landscape) and (pointer:coarse)').matches;
  if(legacy||nativeMobile||new URLSearchParams(location.search).has('event'))return;
  const current=new URL(location.href);
  current.searchParams.delete('layout');
  const shell=new URL(root+'mobile-preview.html',location.origin);
  shell.searchParams.set('page',current.pathname+current.search+current.hash);
  location.replace(shell.href);
})();
