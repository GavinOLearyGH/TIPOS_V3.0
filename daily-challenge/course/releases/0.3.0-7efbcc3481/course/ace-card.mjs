import {classifyScore,highlightLabels} from '../core/scoring-highlights.mjs';
import {windReading} from '../core/wind.mjs';

const modeLabels={ace:'Play 1',three:'Play 3',nine:'Play 9',eighteen:'Play 18',practice:'Practice Ace'};
export function aceCardData({last,strokes,penalties,pin,hole,par,mode,day,wind,event,courseLabel}){
    if(last?.outcome!=='holed'||!classifyScore({par,strokes,penalties})?.ace||!Number.isFinite(last.from?.x)||!Number.isFinite(last.from?.z)||
        !Number.isFinite(pin?.x)||!Number.isFinite(pin?.z)||!last.metrics?.club)return null;
    const dx=pin.x-last.from.x,dz=pin.z-last.from.z;
    if(Math.hypot(dx,dz)<1)return null;
    const atStrike=last.metrics.wind??wind;
    const windText=Number.isFinite(atStrike?.x)&&Number.isFinite(atStrike?.z)?
        windReading({x:atStrike.x,z:atStrike.z},Math.atan2(dz,dx)).text:null;
    return {hole,par,day,...(courseLabel&&{courseLabel}),mode:event||modeLabels[mode]||modeLabels.practice,practice:mode==='practice',
        yards:Math.round(Math.hypot(dx,dz)/.9144),club:last.metrics.club,wind:windText};
}
export function achievementCardData(args){
    const {last,strokes,penalties,pin,hole,par,mode,day,wind,event,courseLabel}=args;
    const score=classifyScore({par,strokes,penalties});
    if(!score||last?.outcome!=='holed')return null;
    if(score.ace)return aceCardData(args);
    const dx=pin?.x-last.from?.x,dz=pin?.z-last.from?.z;
    const club=last.metrics?.club, distance=Math.hypot(dx,dz)/.9144;
    const finish=Number.isFinite(distance)&&distance>=10&&typeof club==='string'&&!/putter/i.test(club);
    const atStrike=last.metrics?.wind??wind;
    return {kind:score.card,strokes,hole,par,day,...(courseLabel&&{courseLabel}),
        mode:event||(mode==='practice'?'Practice':modeLabels[mode])||'Practice',practice:mode==='practice',
        yards:finish?Math.round(distance):null,club:finish?club:null,
        wind:finish&&Number.isFinite(atStrike?.x)&&Number.isFinite(atStrike?.z)?
            windReading({x:atStrike.x,z:atStrike.z},Math.atan2(dz,dx)).text:null};
}
const achievementName=card=>highlightLabels[card.kind??'ace'];
const scoreText=card=>card.kind?card.strokes+' on a Par '+card.par:'Hole in one';
const finishText=card=>card.kind?(card.yards!=null?'Holed out from '+card.yards+' yd · '+card.club:''):
    card.yards+' yd tee to pin · '+card.club;
const formattedDay=day=>new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(day+'T12:00:00Z'));
export const cleanAceName=value=>typeof value==='string'?
    value.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ').slice(0,28):'';
const storageKey='springhaven-last-ace-card:v1';

export function drawAceCard(canvas,card,art){
    canvas.width=900;canvas.height=1125;
    const ctx=canvas.getContext('2d');
    const bg=ctx.createLinearGradient(0,0,0,1125);
    const colors=card.kind==='albatross'?['#32264e','#120e21','#e2c8ff']:card.kind==='eagle'?['#213d55','#0c202f','#b9e5f8']:['#183c2c','#0c211a','#f2d290'];
    bg.addColorStop(0,colors[0]);bg.addColorStop(1,colors[1]);
    ctx.fillStyle=bg;ctx.fillRect(0,0,900,1125);
    if(art?.width){
        const w=808,h=333,aspect=w/h;
        const sw=Math.min(art.width,art.height*aspect),sh=sw/aspect;
        ctx.drawImage(art,(art.width-sw)/2,(art.height-sh)/2,sw,sh,46,345,w,h);
    }else{
        ctx.fillStyle='#355744';ctx.fillRect(46,345,808,333);
        ctx.strokeStyle='#87a37c';ctx.lineWidth=2;
        for(let i=0;i<6;i++){ctx.beginPath();ctx.ellipse(450,512,60+i*55,23+i*18,0,0,Math.PI*2);ctx.stroke();}
        ctx.strokeStyle='#f1d294';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(450,550);ctx.lineTo(450,420);ctx.stroke();
        ctx.fillStyle='#f1d294';ctx.beginPath();ctx.moveTo(450,420);ctx.lineTo(529,448);ctx.lineTo(450,470);ctx.fill();
    }
    ctx.strokeStyle='#a38a57';ctx.lineWidth=2;ctx.strokeRect(27,27,846,1071);ctx.strokeRect(46,345,808,333);
    const say=(text,y,font,color='#f9f1dc')=>{
        ctx.fillStyle=color;ctx.textAlign='center';ctx.font=font;ctx.fillText(text,450,y,795);
    };
    say('T H E   I R I S H   P A R',89,'700 23px system-ui','#e5c98d');
    say(achievementName(card).toUpperCase(),263,'bold '+(card.kind==='albatross'?104:card.kind==='eagle'?149:182)+'px Georgia',colors[2]);
    say(card.kind?scoreText(card):'H O L E   I N   O N E',312,'700 27px system-ui');
    say((card.courseLabel??'Springhaven')+'  ·  Hole '+card.hole+'  ·  Par '+card.par,756,'700 38px Georgia');
    if(finishText(card))say(finishText(card),824,'700 39px system-ui');
    if(card.wind||!card.kind)say(card.wind?'Wind at strike  ·  '+card.wind:'Wind at strike not recorded',883,'26px system-ui');
    if(card.name)say(card.name,944,'700 32px Georgia');
    say(card.mode+'  ·  '+formattedDay(card.day),card.name?993:979,'28px system-ui','#edd39f');
    say(card.demo?'D E M O   ·   N O T   A   R E S U L T':card.eventAttempt?(card.practice?'U N R A N K E D   P R E V I E W':card.eventRehearsal?'E V E N T   R E H E A R S A L':'H O L E - I N - O N E   E V E N T'):card.kind&&card.practice?'P R A C T I C E':'D A I L Y   C H A L L E N G E',1048,'700 21px system-ui','#edd39f');
}

export function setupAceCard({dialog,canvas,preview,openButtons,share,save,close,status,nameInput,focusFallback,home,cardStorage=storageKey}){
    let current=null,file=null,blob=null,version=0;
    try{
        const saved=JSON.parse(localStorage.getItem(cardStorage));
        if(saved?.card&&!saved.card.demo&&Number.isInteger(saved.card.hole)&&(saved.card.kind?classifyScore(saved.card)?.card===saved.card.kind:Number.isFinite(saved.card.yards)&&typeof saved.card.club==='string')&&
            /^\d{4}-\d{2}-\d{2}$/.test(saved.card.day)){
            saved.card.name=cleanAceName(saved.card.name);
            current={card:saved.card,art:null,artData:saved.art};
            if(typeof saved.art==='string'&&saved.art.startsWith('data:image/jpeg;base64,')){
                const img=new Image();img.onload=()=>{if(current?.card===saved.card){current.art=img;if(dialog.open)render();}};
                img.src=saved.art;
            }
        }
    }catch{}
    const updateButtons=()=>{
        for(const button of openButtons){
            button.hidden=!current;
            if(current)button.textContent='Latest '+achievementName(current.card)+' Card';
        }
    };
    function render(){
        if(!current)return;
        const id=++version;
        const {card,art}=current;
        status.textContent='';
        const label=achievementName(card);
        dialog.setAttribute('aria-label',label+' Card');canvas.setAttribute('aria-label',label+' badge card');
        dialog.querySelector('.brand').textContent=label.toUpperCase()+' CARD';
        close.setAttribute('aria-label','Close '+label+' Card');share.textContent='Share '+label;
        preview.textContent=[card.courseLabel??'Springhaven','Hole '+card.hole,scoreText(card),finishText(card),
            card.wind?'Wind '+card.wind:'',card.name,card.mode,formattedDay(card.day),card.demo?'Demo only':''].filter(Boolean).join(' · ');
        drawAceCard(canvas,card,art);
        file=blob=null;share.disabled=save.disabled=true;
        canvas.toBlob(png=>{
            if(id!==version)return;
            if(!png){status.textContent='The image could not be created on this browser.';return;}
            blob=png;
            if(typeof File==='function')file=new File([png],(card.courseLabel?'tipmas':'springhaven')+'-'+(card.kind??'ace')+(card.demo?'-demo':'-hole-'+card.hole)+'.png',{type:'image/png'});
            share.disabled=save.disabled=false;
        },'image/png');
    }
    function show(){
        if(!current)return;
        if(!dialog.open){if(nameInput)nameInput.value=current.card.name;render();dialog.showModal();close.focus({preventScroll:true});}
    }
    function award(card,art){
        if(!card)return;
        current={card:{...card,name:cleanAceName(card.name)},art,artData:null};
        try{current.artData=art?.toDataURL?.('image/jpeg',.76)??null;}catch{}
        persist();
        updateButtons();
        if(dialog.open){if(nameInput)nameInput.value=current.card.name;render();}
        else show();
    }
    function persist(){
        if(current&&!current.card.demo)try{
            localStorage.setItem(cardStorage,JSON.stringify({card:current.card,art:current.artData??null}));
        }catch{}
    }
    if(nameInput)nameInput.oninput=()=>{
        if(!current)return;
        current.card.name=cleanAceName(nameInput.value);
        persist();render();
    };
    function download(){
        if(!blob)return;
        const url=URL.createObjectURL(blob),anchor=document.createElement('a');
        anchor.href=url;anchor.download=file?.name??'springhaven-ace.png';document.body.append(anchor);anchor.click();anchor.remove();
        setTimeout(()=>URL.revokeObjectURL(url),30_000);
        status.textContent='PNG ready. You can attach it to a message or post.';
    }
    share.onclick=async()=>{
        if(!blob)return;
        const {card}=current;
        const title=card.demo?'Springhaven '+achievementName(card)+' Card demo':(card.kind?achievementName(card):'Hole in one')+' at '+(card.courseLabel??'Springhaven')+'!';
        const text=[card.demo?'Demo only':'','Hole '+card.hole,scoreText(card),finishText(card),card.mode,card.name].filter(Boolean).join(' · ');
        try{
            if(file&&navigator.canShare?.({files:[file]})&&navigator.share){
                // Some share targets accept the file but strip separate text and URLs.
                await navigator.share({files:[file],title,text:text+'\n'+home});
                return;
            }
        }catch(error){if(error.name==='AbortError')return;}
        download();
    };
    save.onclick=download;close.onclick=()=>dialog.close();
    let opener=null;
    for(const button of openButtons)button.onclick=()=>{opener=button;show();};
    dialog.addEventListener('close',()=>{(opener?.offsetParent?opener:focusFallback())?.focus({preventScroll:true});opener=null;});
    updateButtons();
    return {award,hasAttempt:id=>current?.card.eventAttempt===id};
}
