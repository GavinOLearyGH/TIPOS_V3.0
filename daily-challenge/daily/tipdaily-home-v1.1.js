/* TIPDaily mobile refinement — reversible presentation, original desktop card order.
 * No gameplay, scoring, event publication, storage, route or network changes.
 */
(() => {
  const main=document.querySelector('main.daily-home');
  if(!main)return;
  const $=id=>document.getElementById(id);
  const mobile=matchMedia('(max-width:650px), (max-width:960px) and (max-height:600px) and (orientation:landscape) and (pointer:coarse)');
  const grid=main.querySelector('.challenge-grid'),winners=main.querySelector('.winners-card'),practice=main.querySelector('.practice-card');
  const slot=$('homepage-notice-slot'),news=$('whats-new'),guide=$('guide'),install=$('home-cta'),conditions=$('today-conditions'),standings=$('leaderboards'),tgn=$('tgn');
  if(!grid||!winners||!practice||!slot||!news||!guide||!install||!conditions||!standings||!tgn)return;
  let undo=[],nav=null,observer=null,resize=null,scrollHandler=null,raf=0,active=false,eventsRequested=false,tgnRequested=false;
  const create=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
  const insert=(node,parent,before=null)=>{parent.insertBefore(node,before);undo.push(()=>node.remove());return node;};
  // Move the actual nodes, including all original event handlers, not clones or new actions.
  const move=(node,parent,before=null)=>{
    if(!node)return;
    const mark=document.createComment('tipdaily-original-position');
    node.before(mark);parent.insertBefore(node,before);
    undo.push(()=>{if(mark.parentNode)mark.replaceWith(node);});
  };
  const focusable=node=>{
    const previous=node.getAttribute('tabindex');node.setAttribute('tabindex','-1');
    undo.push(()=>previous===null?node.removeAttribute('tabindex'):node.setAttribute('tabindex',previous));
  };
  const iconPaths={
    play:'<path d="M5 21V3m0 1c5-4 8 4 14 0v11c-6 4-9-4-14 0"/>',
    standings:'<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 5H3v2a4 4 0 0 0 4 4m10-6h4v2a4 4 0 0 1-4 4"/>',
    tgn:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h4m-4 4h10m-2-4h2"/>',
    events:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-13 4h2m4 0h2m-8 4h2"/>',
    practice:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'
  };
  const icon=key=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('width','20');svg.setAttribute('height','20');
    svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.8');
    svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');
    svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.innerHTML=iconPaths[key];return svg;
  };
  function disclosure(host,contentId,label,before){
    const button=insert(create('button','tipdaily-disclosure',label),host,before);
    button.type='button';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',contentId);
    const panel=insert(create('div','tipdaily-disclosure-panel'),host,before);
    panel.id=contentId;panel.hidden=true;
    button.addEventListener('click',()=>{
      const open=panel.hidden;panel.hidden=!open;button.setAttribute('aria-expanded',String(open));
      button.textContent=open?(label==='Details'?'Hide details':'Hide update'):label;
      if(host.classList.contains('challenge-card'))host.classList.toggle('tipdaily-card-expanded',open);
    });
    return {button,panel};
  }
  function compactCard(card,kind){
    const actions=card.querySelector('.challenge-actions'),title=card.querySelector('h2'),eyebrow=card.querySelector('.eyebrow');
    const lineup=title?.nextElementSibling,description=lineup?.nextElementSibling;
    const setup=$(kind+'-setup'),rule=card.querySelector('.rule'),leader=card.querySelector('.leader-preview');
    if(!actions||!title||!eyebrow||!lineup||!description||!setup||!rule||!leader)return;
    // Reuse lineup text; the shared Springhaven course name is shown once above.
    const prefix=lineup.firstChild;
    if(prefix?.nodeType===Node.TEXT_NODE&&prefix.nodeValue.startsWith('The Springhaven Club - ')){
      const text=prefix.nodeValue;prefix.nodeValue=text.slice('The Springhaven Club - '.length);
      undo.push(()=>{prefix.nodeValue=text;});
    }
    move(title,card,eyebrow);
    const {button,panel}=disclosure(card,'tipdaily-'+kind+'-details','Details',rule);
    button.setAttribute('aria-label','Details for '+title.textContent);
    button.addEventListener('click',()=>button.setAttribute('aria-label',(panel.hidden?'Details for ':'Hide details for ')+title.textContent));
    move(description,panel);move(setup,panel);move(rule,panel);
    const secondary=insert(create('div','challenge-actions tipdaily-detail-actions'),panel);
    for(const action of actions.querySelectorAll('.challenge-practice'))move(action,secondary);
    move(leader,panel);
    undo.push(()=>card.classList.remove('tipdaily-card-expanded'));
  }
  function enter(){
    if(active)return;
    active=true;eventsRequested=false;tgnRequested=false;
    main.classList.add('tipdaily-mobile-home');
    // Keep the original homepage sections in exactly the desktop sequence.
    insert(create('h2','tipdaily-course-title','The Springhaven Club'),main,conditions);
    const conditionsTitle=$('conditions-title'),fullConditionsTitle=conditionsTitle.textContent;
    conditionsTitle.textContent='Playing Conditions';undo.push(()=>{conditionsTitle.textContent=fullConditionsTitle;});
    // The original notice slot stays in its original position, between leaders and install/guide.
    const events=insert(create('section','tipdaily-events-destination'),main,slot);
    events.id='tipdaily-events';events.setAttribute('aria-label','Published events');focusable(events);
    move(slot,events);
    const eventEmpty=insert(create('div','tipdaily-empty-state'),events);
    eventEmpty.append(create('h2','','Events'),create('p','','No event card is currently displayed. Check back for published events.'));
    const playTitle=insert(create('h2','tipdaily-section-title','Today’s challenges'),main,grid);
    playTitle.id='tipdaily-play';focusable(playTitle);
    // Guide, install, challenges, practice, standings and TGN all retain their original positions.
    // Standings shortcut lands on the actual leaders card; its original full-standings link remains.
    const previousWinnersId=winners.getAttribute('id');winners.id='tipdaily-standings-summary';
    undo.push(()=>previousWinnersId===null?winners.removeAttribute('id'):winners.setAttribute('id',previousWinnersId));
    focusable(winners);
    for(const [cardId,kind] of [['hole-in-one','ace'],['three-holes','three'],['play-nine-card','nine'],['play-eighteen-card','eighteen']]){
      const card=$(cardId);if(card)compactCard(card,kind);
    }
    // The Admin-published title, body, list and original Dismiss handler are intact.
    const intro=news.querySelector('.whats-new-intro'),list=news.querySelector('ul'),actions=news.querySelector('.whats-new-actions');
    if(intro&&list&&actions){
      const {panel}=disclosure(news,'tipdaily-update-details','Read update',actions);move(intro,panel);move(list,panel);
    }
    const tgnEmpty=insert(create('section','tipdaily-empty-state'),main,tgn);
    tgnEmpty.id='tipdaily-tgn-empty';focusable(tgnEmpty);
    tgnEmpty.append(create('h2','','TIP Golf News'),create('p','','TGN is not currently available on this page.'));
    focusable($('practice-title'));focusable($('tipsn-title'));
    // V1.1 editorial label and an accessible, locally scrollable table at large text sizes.
    const totalsTitle=$('tgn-numbers-title'),boardWrap=standings.querySelector('#leaderboard-results .table-wrap');
    if(totalsTitle){
      const original=totalsTitle.textContent;totalsTitle.textContent='Game Totals';
      undo.push(()=>{totalsTitle.textContent=original;});
    }
    if(boardWrap){
      for(const [attribute,value] of [['tabindex','0'],['role','region'],['aria-label','Leaderboard results']]){
        const original=boardWrap.getAttribute(attribute);boardWrap.setAttribute(attribute,value);
        undo.push(()=>original===null?boardWrap.removeAttribute(attribute):boardWrap.setAttribute(attribute,original));
      }
    }
    const refreshDestinations=()=>{
      const eventVisible=!slot.hidden;
      events.hidden=!eventVisible&&!eventsRequested;eventEmpty.hidden=eventVisible;
      tgnEmpty.hidden=!tgn.hidden||!tgnRequested;
    };
    observer=new MutationObserver(refreshDestinations);
    observer.observe(slot,{attributes:true,attributeFilter:['hidden']});
    observer.observe(tgn,{attributes:true,attributeFilter:['hidden']});
    refreshDestinations();
    nav=insert(create('nav','tipdaily-section-nav'),document.body);
    nav.setAttribute('aria-label','TIPDaily sections');
    const row=create('div','tipdaily-section-nav-row');nav.append(row);
    // A single destination per shortcut, in document order. The upper leaders
    // summary retains its original card and View full standings link.
    const destinations=[
      ['events','Events','#tipdaily-events',()=>{eventsRequested=true;refreshDestinations();return events;}],
      ['play','Play','#tipdaily-play',()=>playTitle],
      ['practice','Practice','#practice-title',()=>$('practice-title')],
      ['standings','Standings','#leaderboards-title',()=>$('leaderboards-title')],
      ['tgn','TGN','#tipsn-title',()=>{tgnRequested=true;refreshDestinations();return tgn.hidden?tgnEmpty:$('tipsn-title');}]
    ];
    const links=new Map();let selected=null,clickedAt=null;
    const select=key=>{
      if(selected===key)return;
      selected=key;
      for(const [k,link] of links)k===key?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current');
    };
    for(const [key,label,href,getTarget] of destinations){
      const link=create('a','tipdaily-nav-link');
      link.href=href;link.append(icon(key),create('span','',label));row.append(link);links.set(key,link);
      link.addEventListener('click',event=>{
        if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
        event.preventDefault();
        const target=getTarget();if(!target)return;
        target.scrollIntoView({block:'start',behavior:'instant'});target.focus({preventScroll:true});
        clickedAt=window.scrollY;select(key);
      });
    }
    select(events.hidden?'play':'events');
    // Preserve the original leaders-summary link and its date-filter behavior.
    const fullStandings=$('jump-standings'),focusFullStandings=event=>{
      if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      requestAnimationFrame(()=>{
        if(!active)return;
        $('leaderboards-title').focus({preventScroll:true});
        clickedAt=window.scrollY;select('standings');
      });
    };
    fullStandings.addEventListener('click',focusFullStandings);
    undo.push(()=>fullStandings.removeEventListener('click',focusFullStandings));
    // Track each real destination once. A small directional dead band avoids
    // flicker at boundaries as mobile browser chrome or content height changes.
    // A clicked shortcut stays selected until the reader actually scrolls.
    const monitor=()=>{
      raf=0;
      const y=window.scrollY;
      if(clickedAt!==null&&Math.abs(y-clickedAt)<=3)return;
      clickedAt=null;
      const anchors=[['events',events],['play',playTitle],['practice',$('practice-title')],['standings',$('leaderboards-title')],['tgn',tgn.hidden?tgnEmpty:$('tipsn-title')]];
      const visible=anchors.filter(([,el])=>el&&!el.hidden&&el.getClientRects().length);
      if(!visible.length)return;
      const end=document.documentElement.scrollHeight-window.innerHeight;
      if(y<=16){select(visible[0][0]);return;}
      if(end-y<=3){select(visible[visible.length-1][0]);return;}
      const reached=visible.filter(([,el])=>el.getBoundingClientRect().top<=100);
      const candidate=reached.length?reached[reached.length-1]:visible[0];
      const currentIndex=visible.findIndex(([key])=>key===selected),nextIndex=visible.indexOf(candidate);
      if(currentIndex>=0){
        if(nextIndex>currentIndex&&candidate[1].getBoundingClientRect().top>84)return;
        if(nextIndex<currentIndex&&visible[currentIndex][1].getBoundingClientRect().top<116)return;
      }
      select(candidate[0]);
    };
    scrollHandler=()=>{if(!raf)raf=requestAnimationFrame(monitor);};
    window.addEventListener('scroll',scrollHandler,{passive:true});
    const reserve=()=>main.style.setProperty('--tipdaily-nav-height',nav.getBoundingClientRect().height+'px');
    if(typeof ResizeObserver==='function'){resize=new ResizeObserver(reserve);resize.observe(nav);}reserve();
    if(location.hash==='#leaderboards'||location.hash==='#leaderboards-title'||location.hash==='#tipdaily-standings-summary')select('standings');
    if(location.hash==='#tgn'||location.hash==='#tipsn'||location.hash==='#tipsn-title')select('tgn');
  }
  function leave(){
    if(!active)return;
    const focused=document.activeElement,focusWasInNav=nav?.contains(focused);
    observer?.disconnect();resize?.disconnect();
    if(scrollHandler)window.removeEventListener('scroll',scrollHandler);
    if(raf)cancelAnimationFrame(raf);raf=0;
    for(const restore of undo.reverse())restore();
    undo=[];nav=null;active=false;
    main.classList.remove('tipdaily-mobile-home');main.style.removeProperty('--tipdaily-nav-height');
    // A real original focused control can keep focus when moved back to desktop.
    if(focused?.isConnected&&!focusWasInNav)focused.focus?.({preventScroll:true});
  }
  const update=()=>mobile.matches?enter():leave();
  update();mobile.addEventListener?.('change',update);
})();
