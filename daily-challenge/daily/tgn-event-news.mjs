const openingDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const formatDate=day=>openingDate.format(new Date(day+'T12:00Z'));

// Event-specific scoring supplies official highlights and certified winners.
export function eventNews({through,eventName,opens,closes,destination,announcement,openingText,highlights=[],finalResult}){
    const stories=[];
    function add({date,name=eventName,result,text,context='Event',summary,achievement,link=destination}){
        stories.push({kind:'event-news',date,name,event:eventName,result,text,context,summary,achievement,link});
    }
    if(announcement&&announcement.date<=through&&through<opens){
        add({date:announcement.date,result:'Coming Soon',summary:'Opens '+formatDate(opens),
            text:announcement.text,link:announcement.link??destination});
    }
    if(opens<=through){
        add({date:opens,result:'Now Open',text:openingText});
    }
    for(const shot of highlights){
        if(shot.official!==true||!shot.name?.trim()||!(shot.date>=opens&&shot.date<=closes&&shot.date<=through))continue;
        add({...shot,context:[eventName,shot.context].filter(Boolean).join(' · ')});
    }
    if(through>=closes&&finalResult?.final===true){
        const winners=finalResult.winners.filter(name=>name?.trim());
        if(winners.length){
            add({date:closes,result:'Final Results',summary:winners.join(' & '),
                text:winners.length===1?'Tournament winner':'Shared first place',link:finalResult.link});
        }
    }
    return stories;
}
