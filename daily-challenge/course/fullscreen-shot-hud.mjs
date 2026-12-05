export function patchmanDistances(metrics){
    const feet=metrics?.club==='Putter'||metrics?.total<10;
    const unit=feet ? .3048 : .9144, suffix=feet?' ft':' yd';
    return Object.fromEntries(['carry','bounceRoll','total'].map(key=>[key,metrics?(metrics[key]/unit).toFixed(1)+suffix:'—']));
}

export function attachFullscreenShotHUD(stage,toggle,panel){
    const inlineParent=panel.parentNode;
    const inlineNext=panel.nextSibling;
    let expanded=false, blocked=false, total=null;
    function close(restoreFocus=false){
        if(!expanded||panel.hidden)return false;
        panel.hidden=true;
        toggle.setAttribute('aria-expanded','false');
        if(restoreFocus)toggle.focus({preventScroll:true});
        return true;
    }
    function sync(){
        const hidden=!expanded||blocked||!total;
        if(toggle.hidden!==hidden)toggle.hidden=hidden;
        if(hidden)close();
    }
    toggle.addEventListener('click',()=>{
        if(toggle.hidden||close())return;
        panel.hidden=false;
        toggle.setAttribute('aria-expanded','true');
    });
    return {
        close,
        setExpanded(value){
            if(expanded===value)return;
            close();
            expanded=value;
            if(expanded){panel.hidden=true;stage.append(panel);}
            else{inlineParent.insertBefore(panel,inlineNext);panel.hidden=false;}
            sync();
        },
        setBlocked(value){blocked=value;sync();},
        setLastShot(value){
            total=value;
            toggle.textContent=total?'Last · '+total:'Last';
            toggle.setAttribute('aria-label',total?'Last shot · '+total:'Last shot');
            sync();
        }
    };
}
