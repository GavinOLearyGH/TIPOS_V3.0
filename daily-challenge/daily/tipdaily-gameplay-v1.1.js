/* Phase 5: mobile chrome only. This module neither reads nor writes gameplay state. */
(() => {
  const body=document.body, main=body.querySelector('main'), header=main?.querySelector(':scope > header');
  if(!body.classList.contains('course-play')||!header||!main.querySelector('#scene'))return;
  const media=matchMedia('(max-width:650px), (max-width:960px) and (max-height:600px) and (orientation:landscape) and (pointer:coarse)');
  const range=body.classList.contains('range-play'), help=main.querySelector('.play-help'), actions=main.querySelector('.round-actions');
  let initialized=false;
  function prepare() {
    if(initialized)return;
    initialized=true;
    const identity=document.createElement('div');
    identity.className='tipdaily-game-identity';
    identity.innerHTML='<svg viewBox="0 0 24 26" aria-hidden="true" focusable="false"><path d="M3 2.5 Q7.5 5.2 12 2.5 Q16.5 5.2 21 2.5 V13 C21 17.8 18.3 20.2 12 24 C5.7 20.2 3 17.8 3 13 Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg><span><strong>TIP<span>Daily</span></strong><small>'+(range?'Springhaven · Driving range':'The Springhaven Club')+'</small></span>';
    header.firstElementChild.prepend(identity);
    if(help){
      const button=document.createElement('button');
      button.type='button';button.className='tipdaily-game-help-toggle';
      button.setAttribute('aria-controls','tipdaily-game-help-copy');button.setAttribute('aria-expanded','false');
      button.textContent='How to play';
      const copy=document.createElement('div');copy.className='tipdaily-game-help-copy';copy.id='tipdaily-game-help-copy';
      for(const paragraph of [...help.querySelectorAll(':scope > p')])copy.append(paragraph);
      help.append(button,copy);
      button.addEventListener('click',()=>button.setAttribute('aria-expanded',String(button.getAttribute('aria-expanded')!=='true')));
    }
  }
  function sync(){
    if(media.matches){
      prepare();body.classList.add('tipdaily-gameplay');
      if(help&&actions&&help.nextElementSibling===actions)main.insertBefore(actions,help);
    }else{
      body.classList.remove('tipdaily-gameplay');
      if(help&&actions&&actions.nextElementSibling===help)main.insertBefore(help,actions);
    }
  }
  sync();media.addEventListener('change',sync);
})();
