const key='irish-par-theme';
const choiceKey='irish-par-theme-choice';

export function clubTheme(fallback){
    const requested=new URLSearchParams(globalThis.location?.search).get('theme');
    if(requested==='springhaven'||requested==='irish-par')return requested;
    try{
        const choice=globalThis.sessionStorage.getItem(choiceKey);
        if(choice==='springhaven'||choice==='irish-par')return choice;
        // A surface-specific default should not inherit the old site's automatic green default.
        return fallback??(globalThis.sessionStorage.getItem(key)==='springhaven'?'springhaven':'irish-par');
    }catch{return fallback??'irish-par';}
}

export function applyClubTheme(fallback){
    const theme=clubTheme(fallback);
    if(globalThis.document?.documentElement)document.documentElement.dataset.clubTheme=theme;
    try{
        globalThis.sessionStorage.setItem(key,theme);
        const requested=new URLSearchParams(globalThis.location?.search).get('theme');
        if(requested==='springhaven'||requested==='irish-par')globalThis.sessionStorage.setItem(choiceKey,requested);
    }catch{}
    return theme;
}

export function themedURL(url){
    if(clubTheme()==='springhaven')url.searchParams.set('theme','springhaven');
    return url;
}

// Keep the initial paint and the navigation module on the same theme selection.
export function clubThemeHead(){
    return `<head><script>(()=>{const key=${JSON.stringify(key)},choiceKey=${JSON.stringify(choiceKey)};${clubTheme.toString()}
(${applyClubTheme.toString()})();})();</script>`;
}
