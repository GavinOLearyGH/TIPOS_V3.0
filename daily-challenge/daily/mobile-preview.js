/* Same-origin Pages-only desktop test viewport. No identity or scoring code. */
(() => {
  const root='/TIPOS_V3.0/daily-challenge/', key='tipdaily-pages-layout:v1';
  const frame=document.getElementById('tipdaily-preview-frame'), legacy=document.getElementById('legacy-preview');
  const host=location.protocol==='https:'&&location.hostname==='gavinolearygh.github.io'&&location.pathname===root+'mobile-preview.html';
  if(!host){frame.remove();legacy.href='./';return;}
  const home=new URL(root,location.origin);
  const seasonalSeries=new Set(['12','1712','2612','2712','2912'].map(n=>'ser-'+n.padStart(36,'0')));
  const seasonalActivities=new Set(['0701','0602','1303','0504','0805','1606','1207','0508','1509','1610','1611','1712',...Array.from({length:12},(_,i)=>(0x2601+i).toString(16)),...Array.from({length:12},(_,i)=>(0x2701+i).toString(16))].map(n=>'evt-'+n.padStart(36,'0')));
  const seasonal=url=>/tipmas/i.test(url.pathname)||[...url.searchParams.values()].some(v=>seasonalSeries.has(v)||seasonalActivities.has(v)||/tipmas/i.test(v));
  const allowed=url=>url.origin===location.origin&&url.pathname.startsWith(root)&&
    /^(?:index\.html)?$|^course\/(?:index\.html|cross-country\.html|play\.html|range\.html)?$|^course\/releases\/0\.3\.0-8fab16d21f\/course\/(?:play|range)\.html$|^events\/(?:index\.html|series\.html|play\.html)?$/.test(url.pathname.slice(root.length))&&!seasonal(url);
  const target=()=>{try{const value=new URL(new URLSearchParams(location.search).get('page')||root,home);return allowed(value)?value:home;}catch{return home;}};
  let current=target();
  try{sessionStorage.setItem(key,'mobile');}catch{}
  const updateLegacy=url=>{
    const destination=new URL(url.href);destination.searchParams.set('layout','desktop');
    legacy.href=destination.href;
  };
  updateLegacy(current);
  frame.addEventListener('load',()=>{
    try{
      const url=new URL(frame.contentWindow.location.href);
      if(url.protocol==='about:')return;
      if(!allowed(url)){location.replace(url.href);return;}
      current=url;updateLegacy(current);
      // Keep current route in the outer address, allowing reload and deep-link review.
      const outer=new URL(location.href);outer.searchParams.set('page',url.pathname+url.search+url.hash);
      history.replaceState(null,'',outer.href);
      const doc=frame.contentDocument;
      // Product switching and protected/other pages are top-level navigation, never nested in this shell.
      // Do not bypass the existing link handler's pending-start guard: a prevented click still stays prevented.
      doc.addEventListener('click',event=>{
        if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        const a=event.target.closest?.('a[href]');if(!a||a.hasAttribute('download')||a.target==='_blank')return;
        let next;try{next=new URL(a.href,url);}catch{return;}
        if(!['http:','https:'].includes(next.protocol))return;
        if(!allowed(next))a.target='_top';
      },true);
    }catch{/* A cross-origin link should open at top; never inspect foreign content. */}
  });
  frame.src=current.href;
})();
