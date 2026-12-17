/* TIPDaily V1.1 home-only disclosure. No storage, scoring, event or API changes. */
(() => {
  const trigger=document.getElementById('tip-products-toggle');
  const panel=document.getElementById('tip-product-navigation');
  const close=document.getElementById('tip-products-close');
  const status=document.getElementById('tipdaily-product-status');
  if(!trigger||!panel||!close||!status)return;
  const mobile=matchMedia('(max-width:650px), (max-width:960px) and (max-height:600px) and (orientation:landscape) and (pointer:coarse)');
  const isOpen=()=>trigger.getAttribute('aria-expanded')==='true';
  const setOpen=(open,restoreFocus=false)=>{
    trigger.setAttribute('aria-expanded',String(open));
    panel.hidden=!open;
    status.hidden=true;
    if(restoreFocus&&mobile.matches)trigger.focus();
  };
  trigger.addEventListener('click',()=>setOpen(!isOpen()));
  close.addEventListener('click',()=>setOpen(false,true));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&isOpen()){event.preventDefault();setOpen(false,true);}
  });
  // A pending start must be allowed to persist its official session first.
  panel.addEventListener('click',event=>{
    const link=event.target.closest?.('a[data-tip-external]');
    if(!link)return;
    if(document.querySelector('#play-three:disabled,#play-nine:disabled,#play-eighteen:disabled,#play-friend:disabled')){
      event.preventDefault();
      status.textContent='Your challenge is starting. Please wait before switching products.';
      status.hidden=false;
      return;
    }
    setOpen(false);
  });
  mobile.addEventListener?.('change',()=>{if(!mobile.matches)setOpen(false);});
  window.addEventListener('hashchange',()=>setOpen(false));
  window.addEventListener('pageshow',()=>setOpen(false));
})();
