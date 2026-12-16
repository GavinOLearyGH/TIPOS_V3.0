import {reactions,readReaction,toggleReaction,reactionCounts} from './leaderboard-reaction-model.mjs';

const iconById=new Map(reactions.map(r=>[r.id,r]));
const svgNS='http://www.w3.org/2000/svg';
function icon(kind){
    if(kind!=='cap'){
        const node=document.createElement('span');
        node.className='reaction-emoji';
        node.textContent=iconById.get(kind).emoji;
        node.setAttribute('aria-hidden','true');
        return node;
    }
    const svg=document.createElementNS(svgNS,'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('class','reaction-cap');
    svg.setAttribute('aria-hidden','true');
    const cap=document.createElementNS(svgNS,'path'),brim=document.createElementNS(svgNS,'path'),mark=document.createElementNS(svgNS,'path');
    cap.setAttribute('d','M4 14v-2a6.5 6.5 0 0 1 13-.5l.15 2.7-5.9.2-4.2 1.8L4 15.4z');
    brim.setAttribute('d','M8 15.7c3.5-1.8 7.8-2.9 11.9-2.2 1.5.25 1.8 1.2.7 1.9-2.2 1.4-6.4 2.2-10.8 1.9z');
    mark.setAttribute('d','m12 6 .8 2.4L15 9.2l-2.2.8-.8 2.3-.8-2.3-2.2-.8 2.2-.8z');
    cap.setAttribute('class','reaction-cap-crown');brim.setAttribute('class','reaction-cap-brim');mark.setAttribute('class','reaction-cap-mark');
    svg.append(cap,brim,mark);
    return svg;
}
const make=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!==undefined)el.textContent=text;
    if(cls)el.className=cls;
    return el;
};

export function mountLeaderboardReactions({storage=()=>window.localStorage}={}){
    const tray=make('div',undefined,'reaction-tray');
    tray.id='leaderboard-reaction-tray';tray.setAttribute('popover','auto');
    tray.setAttribute('role','group');
    const heading=make('p',undefined,'reaction-heading'),choices=make('div',undefined,'reaction-options');
    const status=make('p',undefined,'reaction-status');
    status.setAttribute('role','status');
    tray.append(heading,choices,status);
    document.body.append(tray);
    let active=null;
    const getStorage=()=>{try{return storage();}catch{return null;}};
    function labelFor(id){const reaction=iconById.get(id);return reaction?.selected??reaction?.label;}
    function refreshControl(entry){
        const mine=readReaction(getStorage(),entry.key);
        const counts=reactionCounts(entry.counts,mine);
        const text=counts.map(([id,count])=>labelFor(id)+' '+count).join(', ');
        entry.button.replaceChildren();
        if(!counts.length){
            const placeholder=make('span','☺','reaction-placeholder');placeholder.setAttribute('aria-hidden','true');
            entry.button.append(placeholder);
        }else for(const [id,count] of counts){
            const chip=make('span',undefined,'reaction-chip'+(mine===id?' reaction-mine':''));
            chip.append(icon(id),make('span',count));
            entry.button.append(chip);
        }
        const label='React to '+entry.name+(text?' · '+text:'')+(mine?' · Your reaction: '+labelFor(mine):'');
        entry.button.setAttribute('aria-label',label);entry.button.title=label;
    }
    function close(restoreFocus=false){
        const entry=active;active=null;
        if(tray.matches(':popover-open'))tray.hidePopover();
        entry?.button.setAttribute('aria-expanded','false');
        if(restoreFocus&&entry?.button.isConnected)entry.button.focus();
    }
    function position(){
        if(!active||!active.button.isConnected){close();return;}
        const rect=active.button.getBoundingClientRect(),w=tray.offsetWidth,h=tray.offsetHeight;
        const viewport=window.visualViewport,width=viewport?.width??innerWidth,height=viewport?.height??innerHeight;
        const x=viewport?.offsetLeft??0,y=viewport?.offsetTop??0;
        const below=rect.bottom+6;
        tray.style.left=Math.max(x+8,Math.min(x+width-w-8,rect.right-w))+'px';
        tray.style.top=Math.max(y+8,Math.min(y+height-h-8,below+h+8<=y+height?below:rect.top-h-6))+'px';
    }
    function open(entry){
        if(active?.button===entry.button){close(true);return;}
        close();
        active=entry;
        const copy='React to '+entry.name+'’s result';
        tray.setAttribute('aria-label',copy);heading.textContent=copy;
        status.textContent='';
        const selected=readReaction(getStorage(),entry.key);
        choices.replaceChildren(...reactions.map(r=>{
            const button=make('button');
            button.type='button';button.setAttribute('aria-label',r.label);
            button.setAttribute('aria-pressed',String(r.id===selected));button.title=r.label;
            button.append(icon(r.id),make('span',r.short));
            button.onclick=()=>{
                const {saved}=toggleReaction(getStorage(),entry.key,r.id);
                if(!saved){status.textContent='This browser could not save the reaction.';return;}
                refreshControl(entry);close(true);
            };
            return button;
        }));
        entry.button.setAttribute('aria-expanded','true');
        tray.showPopover();
        position();
        (choices.querySelector('[aria-pressed="true"]')??choices.firstElementChild).focus({preventScroll:true});
    }
    tray.addEventListener('toggle',()=>{if(!tray.matches(':popover-open')&&active)close();});
    tray.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();close(true);}});
    window.addEventListener('resize',()=>{if(active)position();});
    window.addEventListener('scroll',()=>{if(active)position();},{capture:true,passive:true});
    return {close,control({key,name,counts}){
        if(!key)return document.createTextNode('');
        const button=make('button',undefined,'reaction-trigger');
        button.type='button';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',tray.id);
        const entry={key,name,counts,button};
        refreshControl(entry);button.onclick=()=>open(entry);
        return button;
    }};
}
