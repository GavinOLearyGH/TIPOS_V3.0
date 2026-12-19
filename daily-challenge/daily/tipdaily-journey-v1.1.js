/* TIPDaily V1.1 — optional mobile shortcut; not a setup selector or new game route. */
(() => {
  function init(){
    const wrapper=document.querySelector('.tipdaily-hole-jump');
    const select=document.getElementById('tipdaily-hole-jump');
    if(!wrapper||!select)return;
    const titles=[...document.querySelectorAll('#holes .hole-card h2[id]')];
    if(!titles.length)return;
    for(const title of titles){
      const card=title.closest('.hole-card');
      const number=card.querySelector('.hole-number').textContent;
      select.add(new Option(number+' — '+title.textContent,title.id));
    }
    wrapper.hidden=false;
    select.addEventListener('change',()=>{
      const target=document.getElementById(select.value);
      if(!target)return;
      const previous=target.getAttribute('tabindex');
      target.setAttribute('tabindex','-1');
      target.focus({preventScroll:true});
      target.closest('.hole-card').scrollIntoView({block:'start',behavior:'auto'});
      const restore=()=>previous===null?target.removeAttribute('tabindex'):target.setAttribute('tabindex',previous);
      // Removing a temporary tabindex while focused can blur the heading.
      // The preview policy keeps the announcement target until focus naturally leaves.
      if(document.documentElement.dataset.tipFocus==='0.1.4'&&document.activeElement===target)target.addEventListener('blur',restore,{once:true});
      else restore();
      // Reset the navigation control so the same card can be reached again.
      select.value='';
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
