// The course and range share native fullscreen and the available-viewport fallback.
export function attachGameFullscreen(stage,canvas,expandButton,cancelInput,onExpandedChange){
    let nativeFullscreen=false;
    function setExpanded(expanded){
        cancelInput();
        stage.classList.toggle('is-expanded',expanded);
        expandButton.setAttribute('aria-pressed',String(expanded));
        const label=expanded?'Exit fullscreen':'Fullscreen';
        expandButton.setAttribute('aria-label',label);
        expandButton.title=label;
        onExpandedChange?.(expanded);
    }
    expandButton.onclick=async()=>{
        if(document.fullscreenElement===stage){
            await document.exitFullscreen().catch(()=>{});
            return;
        }
        if(stage.classList.contains('is-expanded')){
            setExpanded(false);
            return;
        }
        if(document.fullscreenEnabled&&stage.requestFullscreen){
            expandButton.disabled=true;
            try{
                await stage.requestFullscreen();
                return;
            }catch{/* Use the available browser viewport. */}
            finally{expandButton.disabled=false;}
        }
        setExpanded(true);
    };
    document.addEventListener('fullscreenchange',()=>{
        if(document.fullscreenElement===stage){
            nativeFullscreen=true;
            setExpanded(true);
        }else if(nativeFullscreen){
            nativeFullscreen=false;
            setExpanded(false);
        }
    });
    new ResizeObserver(()=>{
        if(stage.classList.contains('is-expanded'))cancelInput();
    }).observe(canvas);
    return {
        setExpanded,
        exitFallback(){
            if(nativeFullscreen||!stage.classList.contains('is-expanded'))return false;
            setExpanded(false);
            return true;
        }
    };
}

export function fitExpandedPull(stage,pull,rect,startY){
    if(pull&&stage.classList.contains('is-expanded')){
        // Keep a full pull reachable on short screens.
        pull.travel=Math.min(pull.travel,Math.max(24,rect.bottom-startY-20));
    }
}
