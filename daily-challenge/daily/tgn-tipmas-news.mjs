// Dates are Eastern reporting dates. The event pages still own the standings.
export function tipmasNews({through,opens,closes,series,announcement,officialShots=[],finalResult}){
    const stories=[];
    const story=(date,name,text,destination={series})=>{
        stories.push({kind:'tipmas-news',date,name,text,destination});
    };
    if(announcement&&announcement.date<=through&&through<opens){
        const opening=new Intl.DateTimeFormat('en-US',{month:'long',day:'numeric',timeZone:'UTC'})
            .format(new Date(opens+'T12:00Z'));
        story(announcement.date,'TIPmas opens '+opening,'Twelve par 3s. One new hole unlocks each day.',
            {series:announcement.series??series});
    }
    if(opens<=through)story(opens,'The 12 Days of TIPmas are open','Day 1 starts the tournament. Your first tee shot counts.');
    const aces=officialShots.filter(shot=>shot.official===true&&shot.ace===true&&shot.name?.trim()&&
        Number.isFinite(shot.acceptedAt)&&Number.isInteger(shot.day)&&shot.day>=1&&shot.day<=12&&
        shot.date>=opens&&shot.date<closes&&shot.date<=through).sort((a,b)=>a.acceptedAt-b.acceptedAt);
    for(const [index,shot] of aces.entries()){
        const label=index===0?'First tournament ace':'Tournament ace';
        story(shot.date,label+' on Day '+shot.day,shot.name+' holed the official tee shot.',{series,view:'board',day:shot.day});
    }
    if(through>=closes&&finalResult?.final===true){
        const winners=finalResult.overall.filter(row=>row.rank===1&&row.scored===12&&row.name?.trim());
        if(winners.length)story(closes,'TIPmas final results',
            winners.map(row=>row.name).join(' & ')+(winners.length===1?' wins the tournament.':' share first place.'),
            {series,view:'tournament'});
    }
    return stories;
}
