export const highlightLabels=Object.freeze({ace:'Ace',eagle:'Eagle',albatross:'Albatross'});

// Saved strokes already include penalties. An ace additionally needs a clean one-stroke hole-out.
export function classifyScore({par,strokes,penalties}={}){
    if(!Number.isInteger(par)||par<3||par>5||!Number.isInteger(strokes)||strokes<1||
        (strokes===1&&penalties!==0))return null;
    const ace=strokes===1,eagle=strokes===par-2,albatross=strokes===par-3;
    return ace||eagle||albatross?{ace,eagle,albatross,card:ace?'ace':albatross?'albatross':'eagle'}:null;
}
