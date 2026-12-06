export function patchmanDistances(metrics){
    const feet=metrics?.club==='Putter'||metrics?.total<10;
    const unit=feet ? .3048 : .9144, suffix=feet?' ft':' yd';
    return Object.fromEntries(['carry','bounceRoll','total'].map(key=>[key,metrics?(metrics[key]/unit).toFixed(1)+suffix:'—']));
}

export function patchmanShotDetail({count,club,shotType,power,contact,startingLie,outcome,saved=false}){
    return [count?'Shot '+count:null,club,shotType,Number.isFinite(power)?Math.round(power*100)+'%':null,contact,
        startingLie?'From '+startingLie:null,outcome,saved?'Saved':null].filter(Boolean).join(' · ');
}

export function attachShotHUD(toggle,panel){
    let blocked=false,total=null;
    const distance=toggle.querySelector('[data-shot-distance]');
    function close(restoreFocus=false){
        if(panel.hidden)return false;
        panel.hidden=true;
        toggle.setAttribute('aria-expanded','false');
        if(restoreFocus)toggle.focus({preventScroll:true});
        return true;
    }
    function sync(){
        const hidden=blocked||!total;
        if(toggle.hidden!==hidden)toggle.hidden=hidden;
        if(hidden)close();
    }
    toggle.addEventListener('click',()=>{
        if(toggle.hidden)return;
        if(close()){
            toggle.focus({preventScroll:true});
            return;
        }
        panel.hidden=false;
        toggle.setAttribute('aria-expanded','true');
    });
    return {
        close,
        setBlocked(value){blocked=value;sync();},
        setLastShot(value){
            total=value;
            distance.textContent=total??'';
            distance.hidden=!total;
            toggle.setAttribute('aria-label',total?'Last shot · '+total:'Last shot');
            sync();
        }
    };
}
