const minute=60_000,day=24*60*minute;

export function tipmasPromoState(now,opens,closes){
    if(!Number.isFinite(opens)||!Number.isFinite(closes)||closes<=opens)return null;
    if(now>=closes)return {eyebrow:'TIPmas',caption:'Event ended',button:'View TIPmas',wait:null};
    if(now>=opens)return {eyebrow:'Special Event',caption:'Now open',button:'Play TIPmas',wait:Math.min(day,closes-now)};

    const remaining=opens-now;
    let countdown,wait;
    if(remaining>day){
        const days=Math.ceil(remaining/day);
        countdown=days+' days';
        wait=remaining-(days-1)*day;
    }else if(remaining<=minute){
        countdown='under a minute';
        wait=remaining;
    }else{
        const minutes=Math.ceil(remaining/minute);
        const hours=Math.floor(minutes/60),rest=minutes%60;
        countdown=hours?hours+'h'+(rest?' '+rest+'m':''):rest+'m';
        wait=remaining-(minutes-1)*minute;
    }
    return {eyebrow:'Coming Soon',caption:'Opens in '+countdown,button:'View TIPmas',wait};
}

export function setupTipmasPromo(card){
    if(!card)return;
    const opens=Date.parse(card.dataset.opens),closes=Date.parse(card.dataset.closes);
    const eyebrow=card.querySelector('.tipmas-promo-eyebrow'),caption=card.querySelector('.tipmas-promo-opening'),button=card.querySelector('.tipmas-promo-link');
    let timer,previous;
    function update(){
        clearTimeout(timer);
        const state=tipmasPromoState(Date.now(),opens,closes);
        if(!state)return;
        if(state.eyebrow!==previous?.eyebrow)eyebrow.textContent=state.eyebrow;
        if(state.caption!==previous?.caption)caption.textContent=state.caption;
        if(state.button!==previous?.button)button.textContent=state.button;
        previous=state;
        if(state.wait!==null)timer=setTimeout(update,state.wait);
    }
    update();
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
    window.addEventListener('pageshow',event=>{if(event.persisted)update();});

    if('IntersectionObserver' in window&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches){
        const observer=new IntersectionObserver(entries=>{
            if(entries.some(entry=>entry.isIntersecting)){
                observer.disconnect();
                card.classList.add('is-snowing');
            }
        },{threshold:.25});
        observer.observe(card);
    }
}

if(typeof document!=='undefined')setupTipmasPromo(document.querySelector('.tipmas-promo'));
