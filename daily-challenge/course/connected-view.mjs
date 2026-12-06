import {createCourse} from '../core/course.mjs';
import {geometryPath,containsPoint,sampleGeometryPath} from '../core/geometry.mjs';
import {clamp,ease,mix} from '../core/physics.mjs';
import {playableHoles} from './catalog.mjs';
import {coarseWorld} from './world-heights.mjs';

// Tee headings and green anchors registered against the course aerials.
// Each hole still plays in its own plan metres, including the book yardages.
const metresPerPixel=.955;
const aerial=[
    [[98,421],[252,49]], [[380,62],[238,569]], [[270,574],[229,700]],
    [[270,855],[556,587]], [[593,511],[305,725]], [[283,674],[322,503]],
    [[286,522],[412,104]], [[312,49],[198,564]], [[199,618],[114,468]],
    // The Hole 10 transform places the left bunker over Hole 3’s existing right sand.
    [[11.19,458.97],[225.29,806.15]],
    // Western back nine registered from the club's numbered layout and
    // aerial landmarks, using the visible 4 and 17 greens as shared anchors.
    [[178,730],[-206.32,528.20]], // 11
    [[-235.15,558.84],[126.28,743.73]], // 12
    [[98.67,786.26],[-10.09,915.24]],  // 13
    [[24,841],[-244.24,611.96]], // 14, tee tied to the inland side of the seam
    [[-236,676],[-47.29,969.79]], // 15, tee and pond on the road-side corridor
    [[-20,947],[11,1059.85]], // 16
    [[42,1058.44],[170.93,768.06]], // 17
    [[143,709],[-76.63,517.95]]  // 18
];
// Atlas sections outside the 16/17 seam. At the seam itself, the road
// and fence from the hole plans supply the shared exterior.
const perimeterHead='M27 451 L66 322 L186 6 L416 3 L474 162 L448 407 L433 473 L625 487 L625 570 L537 685 L392 804 L330 868 L282 885 L230 840 L181 799';
const perimeterTail='M-54 994 L-77 962 L-102 930 L-129 894 L-165 847 L-198 800 L-220 763 L-236 725 L-249 687 L-258 650 L-265 609 L-273 548 L-275 490 L-241 484 L-196 471 L-124 463 L-60 455 L27 451';
const heading=(from,to)=>Math.atan2(to.z-from.z,to.x-from.x);
const point=([x,z])=>({x:x*metresPerPixel,z:z*metresPerPixel});
const toWorld=({a,b,x:tx,z:tz},x,z)=>({x:a*x-b*z+tx,z:b*x+a*z+tz});
const toLocal=({a,b,x:tx,z:tz},x,z)=>{
    const determinant=a*a+b*b;
    return {x:(a*(x-tx)+b*(z-tz))/determinant,z:(-b*(x-tx)+a*(z-tz))/determinant};
};
const extent=points=>({minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),
    minZ:Math.min(...points.map(p=>p.z)),maxZ:Math.max(...points.map(p=>p.z))});
const corners=({minX,maxX,minZ,maxZ})=>[[minX,minZ],[minX,maxZ],[maxX,minZ],[maxX,maxZ]];
const distanceFromBounds=(b,x,z)=>Math.hypot(x-clamp(x,b.minX,b.maxX),z-clamp(z,b.minZ,b.maxZ));
const playingKinds=['water','green','tee','sand','surround','fairway'];

function distanceToRoute(route,x,z){
    let distance=Infinity;
    for(let index=1;index<route.length;index++){
        const a=route[index-1],b=route[index],dx=b.x-a.x,dz=b.z-a.z;
        const lengthSquared=dx*dx+dz*dz;
        const along=lengthSquared?clamp(((x-a.x)*dx+(z-a.z)*dz)/lengthSquared,0,1):0;
        distance=Math.min(distance,Math.hypot(x-a.x-dx*along,z-a.z-dz*along));
    }
    return distance;
}

const entries=playableHoles.map(definition=>{
    const {road,bridge,wall,...shapes}=definition.shapes;
    if(definition.mainFairway)shapes.fairway=definition.mainFairway;
    if(definition.connectedTee)shapes.tee=definition.connectedTee;
    const course=createCourse({...definition,shapes,paths:[],pathWidth:0,
        pews:definition.number===8?undefined:definition.pews,
        landforms:definition.number===8?[]:definition.landforms,
        scenery:{trees:definition.scenery?.trees??definition.connectedTrees??[],culverts:definition.scenery?.culverts??[],fescue:definition.scenery?.fescue??[],buildings:[]}});
    const pin=course.pins.find(p=>p.id==='center'||p.id==='middle')??course.pins[0];
    const tee=course.tees.reduce((back,marker)=>marker.yards>back.yards?marker:back);
    const [teeReference,greenReference]=aerial[course.number-1].map(point);
    // Keep course registration and terrain blending tied to the aerial reference.
    const greenAnchor=course.greenAnchor??pin;
    const angle=heading(teeReference,greenReference)-heading(tee,greenAnchor);
    // Fit the western anchors without shrinking the active hole's playing
    // yardages. Cross-hole view and geometry queries use the same transform.
    const atlasScale=course.number>=11
        ?Math.hypot(greenReference.x-teeReference.x,greenReference.z-teeReference.z)
            /Math.hypot(greenAnchor.x-tee.x,greenAnchor.z-tee.z)
        :1;
    const a=atlasScale*Math.cos(angle),b=atlasScale*Math.sin(angle);
    const transform={a,b,x:greenReference.x-a*greenAnchor.x+b*greenAnchor.z,z:greenReference.z-b*greenAnchor.x-a*greenAnchor.z};
    const route=[tee,...(course.flyoverPoints??course.aimPoints??[]),greenAnchor];
    const unit=course.plan.metresPerUnit;
    const sandIslands=shapes.sandIsland?geometryPath(shapes.sandIsland):[];
    const areas=playingKinds.map(kind=>shapes[kind]?geometryPath(shapes[kind]):[]);
    const ground=course.terrainGround??course.ground;
    const bounds=extent(corners(course.bounds).map(([x,z])=>toWorld(transform,x,z)));
    return {course,pin,transform,atlasScale,angle,route,unit,areas,ground,bounds,sandIslands,backdropTrees:definition.backdropTrees??[]};
});
function perimeterEdge(number,through=Infinity){
    const entry=entries[number-1];
    return geometryPath(entry.course.boundaryEdge)[0].filter(([x])=>x<=through)
        .map(([x,z])=>toWorld(entry.transform,x*entry.unit,z*entry.unit)).reverse();
}
// North of the ditch the atlas continues around 10. Use the 17th fence
// through the whole ditch, but join the atlas before it doubles back.
const fenceEnd=1585;
const fence=perimeterEdge(17,fenceEnd),road=perimeterEdge(16);
const head=geometryPath(perimeterHead)[0].map(point);
const tail=geometryPath(perimeterTail)[0].map(point);
const bend=point([32,1094]);
const propertyPoints=[...head,...fence,bend,...road,...tail];
const mapBounds=extent(propertyPoints);
const property=[Object.assign(propertyPoints.map(({x,z})=>[x,z]),mapBounds)];
const outside=(x,z)=>!containsPoint(property,x,z);
function perimeterStakes(points){
    return points.slice(1).flatMap((b,index)=>{
        const a=points[index],count=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/24);
        return Array.from({length:count},(_,i)=>({x:mix(a.x,b.x,i/count),z:mix(a.z,b.z,i/count)}));
    });
}
const sampleEdge=(edge,count)=>sampleGeometryPath(edge.map(({x,z})=>[x,z]),count).slice(0,-1);
const stakes=[
    ...perimeterStakes([...head,fence[0]]),...sampleEdge(fence,23),
    ...perimeterStakes([fence.at(-1),bend,road[0]]),...sampleEdge(road,22),
    ...perimeterStakes([road.at(-1),...tail])
];

// The reference aerial is north-up. The wind engine takes the direction air travels.
export function courseWindAngle(from){
    return ((from+90-entries[0].angle*180/Math.PI)%360+360)%360;
}
const pond=entries.find(entry=>entry.course.number===6);
const waterEntries=entries.filter(entry=>entry.areas[0].length);
const worldWall=pond.course.wall.map(p=>({...p,...toWorld(pond.transform,p.x,p.z)}));

function areaAt(entry,x,z,kinds=entry.areas.length){
    for(let index=0;index<kinds;index++){
        if(containsPoint(entry.areas[index],x/entry.unit,z/entry.unit))return index;
    }
    return Infinity;
}

function candidates(x,z){
    const local=[];
    for(const entry of entries){
        if(distanceFromBounds(entry.bounds,x,z)>34)continue;
        const p=toLocal(entry.transform,x,z);
        const edge=distanceFromBounds(entry.course.bounds,p.x,p.z);
        if(edge>=34)continue;
        const route=distanceToRoute(entry.route,p.x,p.z);
        local.push({...p,entry,edge,route});
    }
    return local;
}

function materialAt(x,z){
    let best=null,hazard=null,sandIsland=false;
    for(const p of candidates(x,z)){
        if(p.edge)continue;
        const area=areaAt(p.entry,p.x,p.z);
        sandIsland||=containsPoint(p.entry.sandIslands,p.x/p.entry.unit,p.z/p.entry.unit);
        if(area<Infinity&&(!best||area<best.area||area===best.area&&p.route<best.route))best={...p,area};
        const lie=p.entry.course.lieAt?.(p.x,p.z);
        if(lie&&(!hazard||p.route<hazard.route))hazard={...p,lie};
    }
    if(sandIsland&&best?.area>=3)return {surface:'rough',lie:null};
    if(best?.area<4)return {surface:playingKinds[best.area],lie:null};
    if(hazard)return {surface:hazard.lie.material,lie:hazard.lie};
    return {surface:best?playingKinds[best.area]:'rough',lie:null};
}

function blendedGround(x,z){
    const nearby=candidates(x,z);
    let total=0,weight=0,coverage=0,featureHeight=0,featureWeight=0,featureCoverage=0;
    for(const p of nearby){
        // Soft weighting leaves a continuous slope between corridors.
        const inside=1-ease(p.edge/34);
        const influence=inside/(1+(p.route/19)**6);
        const height=p.entry.ground(p.x,p.z);
        weight+=influence;
        total+=height*influence;
        coverage=Math.max(coverage,inside);
        let protection=0;
        for(const footprint of p.entry.protectedAreas){
            const distance=distanceFromBounds(footprint.bounds,p.x,p.z);
            if(distance>=footprint.fade)continue;
            const edge=footprint.edge?footprint.edge(p.x,p.z):distance;
            const strength=(1-ease(edge/footprint.fade))*footprint.strength;
            protection=Math.max(protection,strength);
        }
        if(protection){
            const localWeight=protection**4/(1+(p.route/14)**4);
            featureWeight+=localWeight;
            featureHeight+=height*localWeight;
            featureCoverage=Math.max(featureCoverage,protection);
        }
    }
    const blended=weight?total/weight*coverage:0;
    return featureWeight?blended+(featureHeight/featureWeight-blended)*featureCoverage:blended;
}

for(const entry of entries){
    const {course,unit,areas}=entry;
    const footprint=(outline,fade,strength)=>{
        // Short rings already describe each corner, including straight-sided tee pads.
        const sampled=outline.length<=10?outline:outline.filter((_,index)=>index%10===0||index===outline.length-1);
        const points=sampled.map(([x,z])=>({x:x*unit,z:z*unit}));
        return {bounds:extent(points),fade,strength,edge:(x,z)=>{
            if(containsPoint([outline],x/unit,z/unit))return 0;
            return distanceToRoute(points,x,z);
        }};
    };
    entry.protectedAreas=areas.flatMap((outlines,index)=>outlines.map(outline=>footprint(outline,index===0?7:5,
        index<4?1:index===4?.9:.78)));
    for(const feature of course.landforms??[]){
        for(const outline of geometryPath(feature.shape))entry.protectedAreas.push(footprint(outline,5,1));
    }
    if(course.pews){
        const {x,z,spacing,count,width,length}=course.pews;
        entry.protectedAreas.push({bounds:{minX:(x-width*3)*unit,maxX:(x+spacing*(count-1)+width*3)*unit,
            minZ:(z-length/2)*unit,maxZ:(z+length/2)*unit},fade:5,strength:1});
    }
}

// Spread the grade through the shared rough while matching the existing
// elevation and cross slope at both fairway edges.
const seventh=entries.find(entry=>entry.course.number===7);
const second=entries.find(entry=>entry.course.number===2);
const roughStart=800*seventh.unit,roughEnd=1400*seventh.unit;
const roughSections=Math.ceil((roughEnd-roughStart)/1.5);
const fairwayInSeven=entry=>entry.areas[5].map(ring=>ring.map(([x,z])=>{
    const p=toWorld(entry.transform,x*entry.unit,z*entry.unit);
    return toLocal(seventh.transform,p.x,p.z);
}));
function fairwayEdge(rings,x,pick){
    const crossings=[];
    for(const ring of rings)for(let i=1;i<ring.length;i++){
        const a=ring[i-1],b=ring[i];
        if((a.x<=x)===(b.x<=x))continue;
        crossings.push(mix(a.z,b.z,(x-a.x)/(b.x-a.x)));
    }
    return crossings.length?pick(...crossings):NaN;
}
const secondFairway=fairwayInSeven(second),seventhFairway=fairwayInSeven(seventh);
const roughProfiles=Array.from({length:roughSections+1},(_,i)=>{
    const x=mix(roughStart,roughEnd,i/roughSections);
    const left=fairwayEdge(secondFairway,x,Math.max),right=fairwayEdge(seventhFairway,x,Math.min);
    if(!(right-left>10))return null;
    const at=z=>{const p=toWorld(seventh.transform,x,z);return blendedGround(p.x,p.z);};
    return [left,right,at(left),at(right),(at(left)-at(left-.15))/.15,(at(right+.15)-at(right))/.15];
});

// Bridge the grade through the rough from 17's putting complex to 18's
// back tee. Bend the shelf clear of 11's tee pads and retain their own grade.
const [eleventh,seventeenth,eighteenth]=[11,17,18].map(number=>entries[number-1]);
const finishStart=toWorld(seventeenth.transform,seventeenth.pin.x,seventeenth.pin.z);
const finishTee=eighteenth.course.tees[0];
const finishEnd=toWorld(eighteenth.transform,finishTee.x,finishTee.z);
const finishSpan=Math.hypot(finishEnd.x-finishStart.x,finishEnd.z-finishStart.z);
const finishAxis={x:(finishEnd.x-finishStart.x)/finishSpan,z:(finishEnd.z-finishStart.z)/finishSpan};
const finishLevel=seventeenth.ground(seventeenth.pin.x,seventeenth.pin.z);
const teeFootprint=(entry,ring)=>{
    const points=ring.map(([x,z])=>toWorld(entry.transform,x*entry.unit,z*entry.unit));
    return {bounds:extent(points),points,rings:[points.map(({x,z})=>[x,z])]};
};
// Two forward markers on 11 and the back pads on 18 use overlapping ground.
// Level that shared teeing ground together, leaving 11's rear tee untouched.
const finishPads=[
    ...eighteenth.areas[2].map(ring=>teeFootprint(eighteenth,ring)),
    ...eleventh.areas[2].slice(1).map(ring=>teeFootprint(eleventh,ring))
];
const lowerPad=teeFootprint(eleventh,eleventh.areas[2][0]);
const distanceToPad=({bounds,points,rings},x,z,fade)=>{
    if(distanceFromBounds(bounds,x,z)>=fade)return fade;
    return containsPoint(rings,x,z)?0:distanceToRoute(points,x,z);
};
const finishBounds=extent([finishStart,finishEnd,...finishPads.flatMap(pad=>pad.points)]);
function finishingShelf(original,x,z){
    if(x<finishBounds.minX-26||x>finishBounds.maxX+26||z<finishBounds.minZ-26||z>finishBounds.maxZ+26)return original;
    let pads=0;
    for(const pad of finishPads)pads=Math.max(pads,1-ease(distanceToPad(pad,x,z,9)/9));
    const dx=x-finishStart.x,dz=z-finishStart.z;
    const along=dx*finishAxis.x+dz*finishAxis.z;
    const across=dx*finishAxis.z-dz*finishAxis.x;
    let shoulder=0;
    if(along>9&&along<finishSpan+15&&Math.abs(across)<26){
        const bend=8*ease((along-14)/14)*(1-ease((along-45)/14));
        const shelf=ease((along-9)/9)*(1-ease((along-finishSpan-1)/14))
            *(1-ease((Math.abs(across-bend)-2.5)/14));
        shoulder=shelf*ease(distanceToPad(lowerPad,x,z,6)/6);
    }
    const aboveRough=mix(original,Math.max(original,finishLevel-.08),shoulder);
    return mix(aboveRough,finishLevel,pads);
}

// Around the book's 155 (172) mark, the right edge of 5 grades into
// the dry low landing on 6. Fit the shared ground between the actual mow
// lines, rather than stacking a local dip on top of the old blend.
const fifth=entries[4];
const fifthAnchor=fifth.course.greenAnchor;
const fifthAxis=fifth.course.survey.approachAxis;
const fallawayStart=-198,fallawayEnd=-145,fallawayLean=.27;
function fallawayCoordinates(x,z){
    const dx=(x-fifthAnchor.x)/.9144,dz=(z-fifthAnchor.z)/.9144;
    const across=-fifthAxis.z*dx+fifthAxis.x*dz;
    return {x:fifthAxis.x*dx+fifthAxis.z*dz-fallawayLean*(across-38),z:across};
}
function fallawayWorld(station,across){
    const forward=station+fallawayLean*(across-38);
    const dx=(forward*fifthAxis.x-across*fifthAxis.z)*.9144;
    const dz=(forward*fifthAxis.z+across*fifthAxis.x)*.9144;
    return toWorld(fifth.transform,fifthAnchor.x+dx,fifthAnchor.z+dz);
}
function fallawayRings(entry,index){
    return entry.areas[index].map(ring=>ring.map(([x,z])=>{
        const p=toWorld(entry.transform,x*entry.unit,z*entry.unit);
        const q=toLocal(fifth.transform,p.x,p.z);
        return fallawayCoordinates(q.x,q.z);
    }));
}
const fifthMow=fallawayRings(fifth,5),sixthMow=fallawayRings(pond,5),sixthWater=fallawayRings(pond,0);
const fallawayProfiles=Array.from({length:fallawayEnd-fallawayStart+1},(_,i)=>{
    const station=fallawayStart+i;
    const highEdge=fairwayEdge(fifthMow,station,Math.max);
    const farEdge=fairwayEdge(sixthMow,station,Math.min);
    const waterEdge=fairwayEdge(sixthWater,station,Math.min);
    // Rejoin the existing terrain just before the dry mow line. A section
    // that would run into the pond instead doesn't get a connecting grade.
    if(!(farEdge-highEdge>27)||waterEdge<farEdge)return null;
    const start=highEdge-4.5,end=farEdge-1.35;
    const at=across=>{const p=fallawayWorld(station,across);return blendedGround(p.x,p.z);};
    const high=at(start),low=at(end);
    if(!(high-low>1.55))return null;
    const grade=(low-high)/(end-start);
    const bound=slope=>clamp(slope,1.8*grade,0);
    const slope=a=>(at(a+.3)-at(a-.3))/.6;
    return [start,end,high,low,bound(slope(start)),bound(slope(end))];
});
const fallawayRuns=fallawayProfiles.map((profile,i)=>{
    if(!profile)return null;
    let first=i,last=i;
    while(fallawayProfiles[first-1])first--;
    while(fallawayProfiles[last+1])last++;
    return [fallawayStart+first,fallawayStart+last];
});
function fifthFallaway(original,x,z){
    const q=toLocal(fifth.transform,x,z),{x:station,z:across}=fallawayCoordinates(q.x,q.z);
    if(station<=fallawayStart||station>=fallawayEnd||across<10||across>113)return original;
    const offset=station-fallawayStart,i=Math.floor(offset);
    const a=fallawayProfiles[i],b=fallawayProfiles[i+1];
    if(!a||!b)return original;
    const [start,end,high,low,highSlope,lowSlope]=a.map((v,j)=>mix(v,b[j],offset-i));
    if(across<=start||across>=end)return original;
    const q6=toLocal(pond.transform,x,z);
    if(containsPoint(pond.areas[5],q6.x/pond.unit,q6.z/pond.unit)
        ||containsPoint(pond.areas[0],q6.x/pond.unit,q6.z/pond.unit))return original;
    const t=(across-start)/(end-start);
    const grade=mix(high,low,ease(t))+(end-start)*t*(1-t)*((1-t)*highSlope-t*lowSlope);
    // Taper before the survey lines stop intersecting the dry fairway.
    // In particular, never switch the profile on at the first valid station.
    const [first,last]=fallawayRuns[i];
    const alongFade=ease((station-first)/5.5)*ease((last-station)/9);
    const edgeFade=ease(t/.10)*ease((1-t)/.12);
    return mix(original,grade,alongFade*edgeFade);
}

function worldGround(x,z){
    const original=fifthFallaway(finishingShelf(blendedGround(x,z),x,z),x,z);
    const p=toLocal(seventh.transform,x,z);
    if(p.x<=roughStart||p.x>=roughEnd)return original;
    const station=(p.x-roughStart)/(roughEnd-roughStart)*roughSections,i=Math.floor(station);
    const a=roughProfiles[i],b=roughProfiles[i+1];
    if(!a||!b)return original;
    const [left,right,high,low,leftSlope,rightSlope]=a.map((value,index)=>mix(value,b[index],station-i));
    if(p.z<=left||p.z>=right||materialAt(x,z).surface!=='rough')return original;
    const t=(p.z-left)/(right-left),grade=ease(t),width=right-left;
    const slope=(low-high)/width;
    const bound=m=>clamp(m,Math.min(0,2*slope),Math.max(0,2*slope));
    const smooth=mix(high,low,grade)+width*t*(1-t)*((1-t)*bound(leftSlope)-t*bound(rightSlope));
    const fade=ease((p.x-roughStart)/22)*ease((roughEnd-p.x)/22);
    return mix(original,smooth,fade);
}

// Only distant render vertices use the baked height grid. Shot physics keeps
// the exact same terrain sampler in the browser and in official replay.
const coarseData=coarseWorld&&Uint8Array.from(atob(coarseWorld.data),char=>char.charCodeAt(0));
function coarseGround(x,z){
    if(!coarseData)return worldGround(x,z);
    const {minX,minZ,step,width,depth}=coarseWorld;
    const dx=(x-minX)/step,dz=(z-minZ)/step,i=Math.floor(dx),j=Math.floor(dz);
    if(i<0||j<0||i>=width-1||j>=depth-1)return 0;
    const read=(col,row)=>{
        const at=(row*width+col)*2;
        return ((coarseData[at]+coarseData[at+1]*256)-32768)/100;
    };
    const a=read(i,j),b=read(i+1,j),c=read(i,j+1),d=read(i+1,j+1);
    const near=a+(b-a)*(dx-i),far=c+(d-c)*(dx-i);
    return near+(far-near)*(dz-j);
}

const tallTreeProfiles=['oak','tuliptree','maple','oak','sycamore','tuliptree','maple','pine'];
const middleTreeProfiles=['maple','oak','maple','tuliptree','maple','pine','oak','maple'];
const smallTreeProfiles=['dogwood','maple','dogwood','maple','dogwood','pine','maple','oak'];

function treeAppearance(tree,number){
    if(tree.profile)return tree;
    // Use the original survey point so the same tree keeps its appearance
    // from every hole, even if the connected course is registered again.
    const seed=(Math.imul(Math.round(tree.x*100),73856093)^
        Math.imul(Math.round(tree.z*100),19349663)^Math.imul(number,83492791))>>>0;
    const profiles=tree.height>=12?tallTreeProfiles:tree.height<=8?smallTreeProfiles:middleTreeProfiles;
    return {...tree,profile:profiles[seed%profiles.length],
        visualScale:[.88,.95,1,1.06,1.12][(seed>>>8)%5],
        tint:[.93,.97,1,1.04,1.08][(seed>>>16)%5]};
}

const sharedTrees=[];
for(const source of entries){
    for(const tree of source.course.scenery.trees){
        const p=toWorld(source.transform,tree.x,tree.z);
        const crossesPlay=candidates(p.x,p.z).some(other=>{
            const area=areaAt(other.entry,other.x,other.z);
            return area<=2||other.entry!==source&&area<=5;
        });
        if(crossesPlay||sharedTrees.some(other=>Math.hypot(p.x-other.x,p.z-other.z)<4))continue;
        sharedTrees.push({...treeAppearance(tree,source.course.number),...p,y:worldGround(p.x,p.z)});
    }
}

// Small groups in aerial-map coordinates along the outer woodland edges.
// Use gaps between groups so the perimeter does not read as a uniform hedge.
const perimeterGroups=[
    [[153,37],[143,57],[157,69],[132,83],[145,99]],
    [[204,-19],[225,-24],[241,-13],[260,-30],[278,-18]],
    [[397,-22],[424,-17],[445,-6],[458,10],[442,22]],
    [[481,122],[492,137],[505,158],[489,175],[503,195]],
    [[485,340],[477,361],[490,378],[478,396]],
    [[645,508],[656,527],[644,547],[667,559],[643,579]],
    [[603,640],[578,667],[564,681],[581,694]],
    [[443,806],[422,829],[402,842],[413,859],[382,874]],
    [[355,878],[337,903],[307,925],[284,927]],
    [[210,893],[191,869],[195,846],[171,830],[175,808]],
    [[105,716],[121,739],[112,763],[135,775]],
    [[85,609],[92,631],[76,646],[100,664]],
    [[9,463],[1,485],[19,511],[10,532]],
    [[37,332],[25,353],[37,373],[18,392],[24,416]]
];
const backdropProfiles=['oak','maple','tuliptree','maple','pine'];
const perimeterCandidates=[
    ...entries.flatMap(entry=>entry.backdropTrees.map(tree=>({...tree,...toWorld(entry.transform,tree.x,tree.z)}))),
    ...perimeterGroups.flatMap((group,i)=>group.map((coordinate,j)=>({
        ...point(coordinate),height:[14,10,17,12,13][(i+2*j)%5],
        profile:backdropProfiles[(i+j)%backdropProfiles.length],backdrop:true
    })))
];
const sharedBackdrop=[];
for(const tree of perimeterCandidates){
    const {x,z}=tree;
    if(!outside(x,z)||materialAt(x,z).surface!=='rough')continue;
    if(sharedTrees.some(other=>Math.hypot(x-other.x,z-other.z)<6)||
        sharedBackdrop.some(other=>Math.hypot(x-other.x,z-other.z)<5))continue;
    sharedBackdrop.push(tree);
}

const views=new Map();
function makeWorldCourse(number){
    const current=entries.find(entry=>entry.course.number===number);
    if(!current)throw Error('This hole is not available yet.');
    const source=current.course;
    const localBoundary=[6,10,11,12,17,18].includes(number);
    const local=(x,z)=>toLocal(current.transform,x,z);
    const world=(x,z)=>toWorld(current.transform,x,z);
    const ground=(x,z)=>{const p=world(x,z);return worldGround(p.x,p.z);};
    const material=(x,z)=>{const p=world(x,z);return materialAt(p.x,p.z);};
    const waterLevelAt=(x,z)=>{
        const p=world(x,z);
        for(const entry of waterEntries){
            const localPoint=toLocal(entry.transform,p.x,p.z);
            if(areaAt(entry,localPoint.x,localPoint.z,1)===0)return entry.course.waterHeight;
        }
        return -Infinity;
    };
    const bridgeHeight=(x,z)=>{
        const p=world(x,z),at=toLocal(pond.transform,p.x,p.z);
        return pond.course.bridgeHeight(at.x,at.z);
    };
    const propertyBounds=extent(propertyPoints.map(p=>local(p.x,p.z)));
    const bounds={minX:propertyBounds.minX-80,maxX:propertyBounds.maxX+80,minZ:propertyBounds.minZ-80,maxZ:propertyBounds.maxZ+80};
    const trees=sharedTrees.map(tree=>({...tree,...local(tree.x,tree.z)}));
    const culverts=entries.flatMap(entry=>entry.course.scenery.culverts.map(({x,z,radius,heading})=>{
        const p=toWorld(entry.transform,x,z);
        return {...local(p.x,p.z),radius:radius*entry.atlasScale/current.atlasScale,
            heading:heading+entry.angle-current.angle};
    }));
    const fescue=entries.flatMap(entry=>entry.course.scenery.fescue.map(({x,z,height,radius})=>{
        const p=toWorld(entry.transform,x,z),scale=entry.atlasScale/current.atlasScale;
        return {...local(p.x,p.z),height:height*scale,radius:radius*scale};
    }));
    const scenery={trees,culverts,fescue,buildings:[]};
    const obstacles=trees.flatMap(({x,z,y,height:h})=>[
        {kind:'tree trunk',center:{x,y:y+h*.275,z},radii:{x:.25,y:h*.275,z:.25},restitution:.35,retention:.65},
        {kind:'tree canopy',center:{x,y:y+h*.69,z},radii:{x:h*.28,y:h*.4,z:h*.26},restitution:.05,retention:.48}
    ]);
    const cells=new Map(),cellSize=16,cell=value=>Math.floor(value/cellSize);
    for(const obstacle of obstacles){
        const {center,radii}=obstacle;
        for(let i=cell(center.x-radii.x-.1);i<=cell(center.x+radii.x+.1);i++){
            for(let j=cell(center.z-radii.z-.1);j<=cell(center.z+radii.z+.1);j++){
                const key=i+':'+j;
                if(!cells.has(key))cells.set(key,[]);
                cells.get(key).push(obstacle);
            }
        }
    }
    const noObstacles=[];
    function obstaclesBetween(from,to){
        const x=cell(from.x),z=cell(from.z),endX=cell(to.x),endZ=cell(to.z);
        if(x===endX&&z===endZ)return cells.get(x+':'+z)??noObstacles;
        const nearby=new Set();
        for(let i=Math.min(x,endX);i<=Math.max(x,endX);i++){
            for(let j=Math.min(z,endZ);j<=Math.max(z,endZ);j++){
                for(const obstacle of cells.get(i+':'+j)??noObstacles)nearby.add(obstacle);
            }
        }
        return nearby;
    }
    const wall=worldWall.map(p=>({...p,...local(p.x,p.z)}));
    const layers=[...entries.filter(entry=>entry!==current),current].map(entry=>{
        const origin=local(entry.transform.x,entry.transform.z),angle=entry.angle-current.angle;
        const scale=entry.atlasScale/current.atlasScale;
        return {course:entry.course,foreground:entry===current,
            transform:{a:scale*Math.cos(angle),b:scale*Math.sin(angle),...origin}};
    });
    // The rest of 17's local fence is separate from the exterior where it
    // approaches the neighboring hole. Only add those non-shared posts.
    const localStakes=number===17?source.boundaryStakes.filter(stake=>{
        const p=world(stake.x,stake.z);
        return stake.x>fenceEnd*current.unit&&distanceToRoute(propertyPoints,p.x,p.z)>2;
    }):localBoundary?source.boundaryStakes:[];
    const course={...source,bounds,playBounds:source.bounds,atlasBounds:bounds,scenery,
        ground:(x,z)=>bridgeHeight(x,z)??ground(x,z),obstacles,obstaclesBetween,wall,
        wallBounds:{...extent(wall),top:Math.max(...wall.map(p=>p.top))},waterHeight:pond.course.waterHeight,waterLevelAt,
        bearing:(current.angle-entries[0].angle)*180/Math.PI,
        surface:(x,z)=>bridgeHeight(x,z)===undefined?material(x,z).surface:'bridge',lieAt:(x,z)=>material(x,z).lie,
        isOutOfBounds:(x,z)=>{const p=world(x,z);return outside(p.x,p.z)||(localBoundary&&source.isOutOfBounds(x,z));},
        meshes:undefined,terrainGround:ground,terrainSurface:(x,z)=>material(x,z).surface,bridgeHeight,mapFeatures:[],boundaryStakes:[...stakes.map(p=>local(p.x,p.z)),...localStakes]};
    const flags=entries.filter(entry=>entry!==current).map(entry=>{
        const p=toWorld(entry.transform,entry.pin.x,entry.pin.z);
        return local(p.x,p.z);
    });
    const waterLayers=layers.filter(layer=>layer.course.shapes.water);
    const renderHeight=(x,z)=>{
        const blend=ease(distanceFromBounds(source.bounds,x,z)/24);
        if(!blend)return ground(x,z);
        const p=world(x,z),coarse=coarseGround(p.x,p.z);
        return blend===1?coarse:ground(x,z)*(1-blend)+coarse*blend;
    };
    const backdropTrees=sharedBackdrop.map(tree=>({...tree,...local(tree.x,tree.z)}))
        .filter(tree=>distanceFromBounds(bounds,tree.x,tree.z)===0);
    return {course,view:{bounds,ground:renderHeight,layers,scenery,backdropTrees,flags,wall,waterLayers,world}};
}

function getWorldCourse(number){
    if(!views.has(number))views.set(number,makeWorldCourse(number));
    return views.get(number);
}
export function createConnectedCourse(number){return {...getWorldCourse(number).course};}
export function makeConnectedView(course){return getWorldCourse(course.number).view;}
export {worldGround,mapBounds};
