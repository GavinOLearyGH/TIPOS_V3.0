// Reverse only the audited Pages-only Phase 8 entry script for historical presentation comparisons.
export const phase8Tags={
  "daily-challenge/index.html": "<script src=\"./daily/tipdaily-preview-entry.js?v=1\"></script>",
  "daily-challenge/course/index.html": "<script src=\"../daily/tipdaily-preview-entry.js?v=1\"></script>",
  "daily-challenge/course/cross-country.html": "<script src=\"../daily/tipdaily-preview-entry.js?v=1\"></script>",
  "daily-challenge/course/play.html": "<script src=\"../daily/tipdaily-preview-entry.js?v=1\"></script>",
  "daily-challenge/course/range.html": "<script src=\"../daily/tipdaily-preview-entry.js?v=1\"></script>",
  "daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.html": "<script src=\"../../../../daily/tipdaily-preview-entry.js?v=1\"></script>",
  "daily-challenge/course/releases/0.3.0-8fab16d21f/course/range.html": "<script src=\"../../../../daily/tipdaily-preview-entry.js?v=1\"></script>"
};
const focusPaths = {"daily-challenge/index.html":"../","daily-challenge/course/index.html":"../../","daily-challenge/course/cross-country.html":"../../"};
// Reverse just the exact approved stylesheet opt-in, preserving every other byte.
export function stripFocus014(path,text){
 if(path==='daily-challenge/daily/tipdaily-journey-v1.1.js')return text.replace(`      const restore=()=>previous===null?target.removeAttribute('tabindex'):target.setAttribute('tabindex',previous);
      // Removing a temporary tabindex while focused can blur the heading.
      // The preview policy keeps the announcement target until focus naturally leaves.
      if(document.documentElement.dataset.tipFocus==='0.1.4'&&document.activeElement===target)target.addEventListener('blur',restore,{once:true});
      else restore();`,`      if(previous===null)target.removeAttribute('tabindex');else target.setAttribute('tabindex',previous);`);
 const rel=focusPaths[path];if(!rel)return text;
 if(path==='daily-challenge/course/index.html')text=text.replace('tipdaily-journey-v1.1.js?v=1-focus014','tipdaily-journey-v1.1.js?v=1');
 return text.replace('<html data-tip-focus="0.1.4"','<html').replace('\n<style>html[data-tip-focus="0.1.4"]{--tip-focus-color:var(--gold,#D9B975)}html[data-tip-focus="0.1.4"] .tipdaily-mobile-header{--tip-focus-color:var(--tip-focus,var(--gold,#D9B975))}html[data-tip-focus="0.1.4"] .tipdaily-section-nav .tipdaily-nav-link{--tip-focus-width:2px;--tip-focus-offset:-2px}</style>\n<link rel="stylesheet" href="'+rel+'vendor/tipcore-0.1.4/design/focus.css">\n','');
}
export function stripPhase8Entry(path,text){if(path==="daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.mjs"){
 text=text.replace(`// Preview-only resume guard: never call the existing start path to replace a missing saved round.
const activityPreview=officialDay&&!eventMode&&location.protocol==='https:'&&location.hostname==='gavinolearygh.github.io'?await import('../../../../daily/activity-resume.mjs?v=1.1.0').catch(()=>null):null;
`,'').replace(`        if(location.protocol==='https:'&&location.hostname==='gavinolearygh.github.io'&&requested.get('tipresume')==='1'){
            officialSession=activityPreview?.previewRoundResume(mode,officialDay,requested.get('source'));
            if(!officialSession){location.replace(links.home);throw Error('Saved round is no longer available. Return Home.');}
            const clean=new URL(location.href);clean.searchParams.delete('tipresume');clean.searchParams.delete('source');history.replaceState(null,'',clean);
        }else officialSession=await startOfficial(mode);
        activityPreview?.advertiseDaily(mode);
`,'        officialSession=await startOfficial(mode);\n').replace('        activityPreview?.advertiseDaily(mode);\n        const history=next.hole','        const history=next.hole');
}
if(path==="daily-challenge/daily/home.mjs")text=text.replace("// Activity awareness is exclusively the Pages preview; production keeps the existing path.\nconst activityPreview=location.protocol==='https:'&&location.hostname==='gavinolearygh.github.io'?await import('./activity-resume.mjs?v=1.1.0').catch(()=>null):null;\nactivityPreview?.previewHome();\n","").replace("try{const session=await startOfficial(kind);activityPreview?.advertiseDaily(kind);location.href=officialURL(session);}","try{location.href=officialURL(await startOfficial(kind));}");if(path==="daily-challenge/index.html")text=text.replace("home.mjs?v=77-preview-pins-activity110","home.mjs?v=77-preview-pins");if(path==="daily-challenge/course/releases/0.3.0-8fab16d21f/course/play.html")text=text.replace('src="./play.mjs?v=activity110"','src="./play.mjs"');if(path==='daily-challenge/index.html')text=text.replace('tipdaily-menu-phase5.mjs?v=brand015"','tipdaily-menu-phase5.mjs"');if(Object.hasOwn(focusPaths,path))text=text.replace("<h3>TIP Training · Build the Player</h3>","<h3>TIPOS · Build the Player</h3>").replace("<h3>TIP Training</h3>","<h3>TIPOS</h3>");text=stripFocus014(path,text);return phase8Tags[path]?text.replace(phase8Tags[path],''):text;}
import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
// Reverse only the separately approved exact Phase 5 product-menu fragment for historical comparisons.
const phase5Home="daily-challenge/index.html",prePhase5="a20643463924573aa36ece15574343db9b454931",approvedPhase5="1eb1808d3d27884e5a4d79fadcb30b95337d712a";
const navMatch=text=>text.match(/<nav class="tip-product-nav"[\s\S]*?<\/nav>/)?.[0];
const menuModule='<script type="module" src="./daily/tipdaily-menu-phase5.mjs"></script>';
const getHome=ref=>execFileSync("git",["show",ref+":"+phase5Home],{encoding:"utf8",maxBuffer:20*1024*1024});
let approvedMenus;
export function stripUniversalMenu(path,text){
 if(path!==phase5Home)return text;
 if(!approvedMenus)approvedMenus=[navMatch(getHome(prePhase5)),navMatch(getHome(approvedPhase5))];
 const [before,after]=approvedMenus;
 const actual=navMatch(text);
 if(actual===before&&!text.includes(menuModule))return text;
 assert.equal(actual,after,"Only the approved Phase 5 menu is exempted from historical header comparisons");
 assert.equal(text.split(menuModule).length,2,"Exactly one approved menu module");
 return text.replace(after,before).replace(menuModule,"");
}
// Only the three audited Phase 7 navigation edits and cache-bust for historical guards.
export const phase7Replacements={
  "daily-challenge/daily/tipdaily-home-v1.1.js": [
    [
      "    // A single destination per shortcut, in document order. The upper leaders\n    // summary retains its original card and View full standings link.\n    const destinations=[\n      ['events','Events','#tipdaily-events',()=>{eventsRequested=true;refreshDestinations();return events;}],\n      ['play','Play','#tipdaily-play',()=>playTitle],\n      ['practice','Practice','#practice-title',()=>$('practice-title')],\n      ['standings','Standings','#leaderboards-title',()=>$('leaderboards-title')],\n      ['tgn','TGN','#tipsn-title',()=>{tgnRequested=true;refreshDestinations();return tgn.hidden?tgnEmpty:$('tipsn-title');}]\n    ];\n    const links=new Map();let selected=null,clickedAt=null;\n    const select=key=>{\n      if(selected===key)return;\n      selected=key;\n      for(const [k,link] of links)k===key?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current');\n    };\n",
      "    const destinations=[\n      ['play','Play','#tipdaily-play',()=>playTitle],\n      ['standings','Standings','#tipdaily-standings-summary',()=>winners],\n      ['tgn','TGN','#tipsn-title',()=>{tgnRequested=true;refreshDestinations();return tgn.hidden?tgnEmpty:$('tipsn-title');}],\n      ['events','Events','#tipdaily-events',()=>{eventsRequested=true;refreshDestinations();return events;}],\n      ['practice','Practice','#practice-title',()=>$('practice-title')]\n    ];\n    const links=new Map();let selectedUntil=0;\n    const select=key=>{\n      for(const [k,link] of links)k===key?link.setAttribute('aria-current','location'):link.removeAttribute('aria-current');\n    };\n"
    ],
    [
      "        target.scrollIntoView({block:'start',behavior:'instant'});target.focus({preventScroll:true});\n        clickedAt=window.scrollY;select(key);",
      "        selectedUntil=performance.now()+600;select(key);target.scrollIntoView({block:'start',behavior:'auto'});target.focus({preventScroll:true});"
    ],
    [
      "    select(events.hidden?'play':'events');\n    // Preserve the original leaders-summary link and its date-filter behavior.\n    const fullStandings=$('jump-standings'),focusFullStandings=event=>{\n      if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;\n      requestAnimationFrame(()=>{\n        if(!active)return;\n        $('leaderboards-title').focus({preventScroll:true});\n        clickedAt=window.scrollY;select('standings');\n      });\n    };\n    fullStandings.addEventListener('click',focusFullStandings);\n    undo.push(()=>fullStandings.removeEventListener('click',focusFullStandings));\n    // Track each real destination once. A small directional dead band avoids\n    // flicker at boundaries as mobile browser chrome or content height changes.\n    // A clicked shortcut stays selected until the reader actually scrolls.\n    const monitor=()=>{\n      raf=0;\n      const y=window.scrollY;\n      if(clickedAt!==null&&Math.abs(y-clickedAt)<=3)return;\n      clickedAt=null;\n      const anchors=[['events',events],['play',playTitle],['practice',$('practice-title')],['standings',$('leaderboards-title')],['tgn',tgn.hidden?tgnEmpty:$('tipsn-title')]];\n      const visible=anchors.filter(([,el])=>el&&!el.hidden&&el.getClientRects().length);\n      if(!visible.length)return;\n      const end=document.documentElement.scrollHeight-window.innerHeight;\n      if(y<=16){select(visible[0][0]);return;}\n      if(end-y<=3){select(visible[visible.length-1][0]);return;}\n      const reached=visible.filter(([,el])=>el.getBoundingClientRect().top<=100);\n      const candidate=reached.length?reached[reached.length-1]:visible[0];\n      const currentIndex=visible.findIndex(([key])=>key===selected),nextIndex=visible.indexOf(candidate);\n      if(currentIndex>=0){\n        if(nextIndex>currentIndex&&candidate[1].getBoundingClientRect().top>84)return;\n        if(nextIndex<currentIndex&&visible[currentIndex][1].getBoundingClientRect().top<116)return;\n      }\n      select(candidate[0]);\n    };\n",
      "    select('play');\n    // Let the legacy link select its own board day and keep its existing #leaderboards URL.\n    // Native fragment navigation can reset the synchronous focus from home.mjs, so restore\n    // heading focus after the default action, on mobile only.\n    const fullStandings=$('jump-standings'),focusFullStandings=event=>{\n      if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;\n      requestAnimationFrame(()=>{\n        if(!active)return;\n        selectedUntil=performance.now()+600;select('standings');\n        $('leaderboards-title').focus({preventScroll:true});\n      });\n    };\n    fullStandings.addEventListener('click',focusFullStandings);\n    undo.push(()=>fullStandings.removeEventListener('click',focusFullStandings));\n    // Last actual visible section is highlighted as the user scrolls; never changes routes.\n    const monitor=()=>{\n      raf=0;\n      if(performance.now()<selectedUntil)return;\n      const anchors=[['standings',winners],['events',events],['play',playTitle],['standings',$('leaderboards-title')],['tgn',tgn.hidden?tgnEmpty:$('tipsn-title')],['practice',$('practice-title')]];\n      const visible=anchors.filter(([,el])=>el&&!el.hidden&&el.getClientRects().length).map(([key,el])=>[key,el.getBoundingClientRect().top]);\n      if(window.scrollY<16){select('play');return;}\n      const reached=visible.filter(([,top])=>top<=100).sort((a,b)=>b[1]-a[1]);\n      if(reached.length)select(reached[0][0]);\n    };\n"
    ]
  ],
  "daily-challenge/index.html": [
    [
      "tipdaily-home-v1.1.js?v=6\"",
      "tipdaily-home-v1.1.js?v=5\""
    ]
  ]
};
export const phase7HomeReplacements={
  "daily-challenge/daily/tipdaily-home-v1.1.js": [
    [
      "  const home=$('tipdaily-home');\n  const grid=main.querySelector",
      "  const grid=main.querySelector"
    ],
    [
      "  if(!home||!grid||!winners",
      "  if(!grid||!winners"
    ],
    [
      "active=false,tgnRequested=false",
      "active=false,eventsRequested=false,tgnRequested=false"
    ],
    [
      "    home:'<path d=\"M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z\"/>',",
      "    events:'<rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"2\"/><path d=\"M16 3v4M8 3v4M3 10h18m-13 4h2m4 0h2m-8 4h2\"/>',"
    ],
    [
      "    active=true;tgnRequested=false;\n    focusable(home);",
      "    active=true;eventsRequested=false;tgnRequested=false;"
    ],
    [
      "    move(slot,events);\n    const playTitle",
      "    move(slot,events);\n    const eventEmpty=insert(create('div','tipdaily-empty-state'),events);\n    eventEmpty.append(create('h2','','Events'),create('p','','No event card is currently displayed. Check back for published events.'));\n    const playTitle"
    ],
    [
      "      events.hidden=slot.hidden;",
      "      const eventVisible=!slot.hidden;\n      events.hidden=!eventVisible&&!eventsRequested;eventEmpty.hidden=eventVisible;"
    ],
    [
      "    // Home covers conditions, leaders and temporary notices; the next four\n    // shortcuts retain the existing document order and permanent destinations.",
      "    // A single destination per shortcut, in document order. The upper leaders\n    // summary retains its original card and View full standings link."
    ],
    [
      "      ['home','Home','#tipdaily-home',()=>home],",
      "      ['events','Events','#tipdaily-events',()=>{eventsRequested=true;refreshDestinations();return events;}],"
    ],
    [
      "        if(key==='home')window.scrollTo({top:0,behavior:'instant'});\n        else target.scrollIntoView({block:'start',behavior:'instant'});\n        target.focus({preventScroll:true});",
      "        target.scrollIntoView({block:'start',behavior:'instant'});target.focus({preventScroll:true});"
    ],
    [
      "    select('home');",
      "    select(events.hidden?'play':'events');"
    ],
    [
      "const anchors=[['home',home],",
      "const anchors=[['events',events],"
    ]
  ],
  "daily-challenge/index.html": [
    [
      "tipdaily-home-v1.1.js?v=7\"",
      "tipdaily-home-v1.1.js?v=6\""
    ]
  ]
};
export function stripPhase7Home(path,text){
 text=stripUniversalMenu(path,stripPhase8Entry(path,text));
 for(const [after,before] of phase7HomeReplacements[path]??[])text=text.replace(after,before);
 return text;
}
export function stripPhase7(path,text){
 text=stripPhase7Home(path,text);
 for(const [after,before] of phase7Replacements[path]??[])text=text.replace(after,before);
 return text;
}
