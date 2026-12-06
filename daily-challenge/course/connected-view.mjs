import {createCourse} from '../core/course.mjs';
import {geometryPath,containsPoint,sampleGeometryPath,withinArea} from '../core/geometry.mjs';
import {clamp,ease,mix} from '../core/physics.mjs';
import {playableHoles} from './catalog.mjs';
import {createTerrainProfile} from './terrain-profile.mjs';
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
const pondSixteen=entries[15],pondOutline=pondSixteen.areas[0][0];
const pondCenter=extent(pondOutline.map(([x,z])=>({x:x*pondSixteen.unit,z:z*pondSixteen.unit})));
const overviewLandmarks=[
    {label:'1st tee',...toWorld(entries[0].transform,entries[0].course.tees[0].x,entries[0].course.tees[0].z)},
    {label:'9th green',...toWorld(entries[8].transform,entries[8].pin.x,entries[8].pin.z)},
    {label:'16th pond',...toWorld(pondSixteen.transform,(pondCenter.minX+pondCenter.maxX)/2,(pondCenter.minZ+pondCenter.maxZ)/2)}
];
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

function blendedGround(x,z,referenceBank=false){
    const nearby=candidates(x,z);
    let total=0,weight=0,coverage=0,featureHeight=0,featureWeight=0,featureCoverage=0;
    for(const p of nearby){
        // Soft weighting leaves a continuous slope between corridors.
        const inside=1-ease(p.edge/34);
        const influence=inside/(1+(p.route/19)**6);
        const terrain=referenceBank?(p.entry.referenceBank??p.entry):p.entry;
        const height=terrain.ground(p.x,p.z);
        weight+=influence;
        total+=height*influence;
        coverage=Math.max(coverage,inside);
        let protection=0;
        for(const footprint of terrain.protectedAreas){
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
    if(course.sharedBankReference){
        const {sand,elevation}=course.sharedBankReference;
        const reference=createCourse({...course,shapes:{...course.shapes,sand},
            terrain:{...course.terrain,elevation},scenery:undefined});
        const sandAreas=geometryPath(sand);
        entry.referenceBank={ground:reference.ground,
            protectedAreas:areas.flatMap((rings,index)=>(index===3?sandAreas:rings).map(outline=>
                footprint(outline,index===0?7:5,index<4?1:index===4?.9:.78)))};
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

// The 17th plays from a high shoulder down to the foot of its existing
// uphill fairway. Carry it through the shared rough from 16, with the
// putting complex and pond left on their own grade.
const seventeenthUnit=seventeenth.unit;
const startPads=seventeenth.areas[2].map(ring=>teeFootprint(seventeenth,ring));
const startPadLevels=[2.40,2.02,1.66]; // Back, shared Rawlins/Butler, forward.
const previousComplex=entries[15].areas.flatMap(rings=>rings.map(ring=>teeFootprint(entries[15],ring)));
const startShoulder=createTerrainProfile([
    // Plan x, shoulder center z, center height, left edge, right edge.
    [40,555,1.12,501,687],[100,562,1.50,496,723],[149,570,2.01,489,758],
    [175,563,2.24,476,774],[192,551,2.33,455,783],
    [242,568,2.19,412,814],[307,573,2.02,397,841],
    [370,544,1.95,383,820],[431,519,1.80,367,759],[486,498,1.63,343,716],
    [541,488,1.19,326,690],[593,462,.70,312,660],[650,450,.34,303,632],
    [715,439,.13,293,600],[775,435,.13,288,570]
]);
function seventeenthStart(original,x,z){
    const p=toLocal(seventeenth.transform,x,z),px=p.x/seventeenthUnit,pz=p.z/seventeenthUnit;
    if(px<=40||px>=775||pz<=288||pz>=841)return original;
    const [center,height,left,right]=startShoulder(px);
    if(pz<=left||pz>=right)return original;
    let clearance=1;
    for(const area of previousComplex){
        const fade=9;
        if(distanceFromBounds(area.bounds,x,z)>=fade)continue;
        clearance=Math.min(clearance,ease((distanceToPad(area,x,z,fade)-1.25)/(fade-1.25)));
    }
    if(!clearance)return original;
    const side=pz<center?center-left:right-center;
    const levelWidth=pz<center?mix(17,40,ease((px-155)/109)):40;
    const cross=1-ease((Math.abs(pz-center)-levelWidth)/(side-levelWidth));
    const along=ease((px-40)/112)*(1-ease((px-625)/150));
    let grade=mix(original,height,along*cross);
    for(let i=0;i<startPads.length;i++){
        const feather=i===0?6.5:9;
        const weight=1-ease(distanceToPad(startPads[i],x,z,feather)/feather);
        if(weight)grade=mix(grade,startPadLevels[i],weight);
    }
    return mix(original,grade,clearance);
}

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

// The 10th's longitudinal profile was ending in a raised shelf where
// it met the 9th's surround. Shape both sides of that transition together,
// holding the existing 9th complex and gently rejoining 10 at its fairway.
const [ninth,tenth]=[9,10].map(number=>entries[number-1]);
const turnUnit=tenth.unit;
const turnStations=[
    // Plan x, crest z, low-side edge toward 9, far-side edge, crest height.
    [-95,569,352,740,.04],[-45,569,351,744,.39],[30,579,348,746,1.65],
    [105,579,346,746,2.89],[185,574,345,744,3.34],[278,550,345,732,3.19],
    [395,533,347,707,3.08],[510,514,353,675,2.98],[620,495,356,631,2.94],
    [730,474,362,610,2.81],[815,461,365,597,2.65]
];
const turnShape=createTerrainProfile(turnStations);
const turnPadSpecs=[[185,574,3.41],[278,550,3.26],[515,514,3.04]];
const turnPads=tenth.areas[2].map(ring=>teeFootprint(tenth,ring));
const turnNeighbors=[ninth,eighteenth].flatMap(entry=>entry.areas.slice(0,6).flatMap(
    rings=>rings.map(ring=>teeFootprint(entry,ring))));
const turnBounds=extent([[-95,340],[-95,750],[815,340],[815,750]]
    .map(([x,z])=>toWorld(tenth.transform,x*turnUnit,z*turnUnit)));
const turnEdgeSections=Math.ceil(910/4);
const turnEdges=createTerrainProfile(Array.from({length:turnEdgeSections+1},(_,i)=>{
    const x=mix(-95,815,i/turnEdgeSections);
    const [,left,right]=turnShape(x);
    const at=z=>{const p=toWorld(tenth.transform,x*turnUnit,z*turnUnit);return blendedGround(p.x,p.z);};
    return [x,at(left),at(right)];
}));
function turnTransition(original,x,z){
    if(x<=turnBounds.minX||x>=turnBounds.maxX||z<=turnBounds.minZ||z>=turnBounds.maxZ)return original;
    const local=toLocal(tenth.transform,x,z);
    const px=local.x/turnUnit,pz=local.z/turnUnit;
    if(px<=-95||px>=815||pz<=345||pz>=746)return original;
    const [center,left,right,crest]=turnShape(px);
    if(pz<=left||pz>=right)return original;
    const along=ease((px+95)/52)*(1-ease((px-608)/207));
    const cross=ease((pz-left)/46)*ease((right-pz)/48);
    let clearance=1;
    for(const area of turnNeighbors){
        if(distanceFromBounds(area.bounds,x,z)>=5)continue;
        clearance=Math.min(clearance,ease((distanceToPad(area,x,z,5)-.85)/4.15));
    }
    if(!clearance)return original;
    const [lowSide,farSide]=turnEdges(px);
    const sideHeight=pz<center?lowSide:farSide;
    const sideWidth=pz<center?center-left:right-center;
    let grade=mix(crest,sideHeight,ease((Math.abs(pz-center)-12)/(sideWidth-12)));
    for(let i=0;i<turnPads.length;i++){
        const padWeight=1-ease(distanceToPad(turnPads[i],x,z,6)/6);
        if(!padWeight)continue;
        const [tx,tz,height]=turnPadSpecs[i];
        // A small drainage pitch on the pad, with the rest of the grade
        // carried in the surrounding rough instead of a sharp tee bank.
        const pad=height+turnUnit*(-.005*(px-tx)+.004*(pz-tz));
        grade=mix(grade,pad,padWeight);
    }
    return mix(original,grade,along*cross*clearance);
}

// Grade the entire shared right shoulder. Cross-sections run off 5's
// real mow line and meet the existing dry terrain on 6, with a wider
// transition through the approach than the old route-weighted blend.
const fifth=entries[4];
const fifthAnchor=fifth.course.greenAnchor;
const fifthAxis=fifth.course.survey.approachAxis;
const shoulderStart=-224,shoulderEnd=8;
function fifthCoordinates(x,z){
    const dx=(x-fifthAnchor.x)/.9144,dz=(z-fifthAnchor.z)/.9144;
    return {x:fifthAxis.x*dx+fifthAxis.z*dz,z:-fifthAxis.z*dx+fifthAxis.x*dz};
}
function shoulderPoint(forward,across){
    const dx=(forward*fifthAxis.x-across*fifthAxis.z)*.9144;
    const dz=(forward*fifthAxis.z+across*fifthAxis.x)*.9144;
    return toWorld(fifth.transform,fifthAnchor.x+dx,fifthAnchor.z+dz);
}
const fifthMow=fifth.areas[5].map(ring=>ring.map(([x,z])=>fifthCoordinates(x*fifth.unit,z*fifth.unit)));
const sixthMowOnFifth=pond.areas[5].map(ring=>ring.map(([x,z])=>{
    const world=toWorld(pond.transform,x*pond.unit,z*pond.unit);
    const p=toLocal(fifth.transform,world.x,world.z);
    return fifthCoordinates(p.x,p.z);
}));
const shoulderToe=createTerrainProfile([
    [-224,72],[-210,77],[-200,85],[-192,91],[-184,95],[-176,99],[-170,100],[-165,101],
    [-159,93],[-155,86],[-148,82],[-140,80.8],[-130,82],[-123,84],[-116,86],
    [-106,87],[-96,77],[-90,74],[-80,69],[-72,65],[-64,61],[-56,56],
    [-46,51],[-36,47],[-26,46],[8,49]
]);
const shoulderProfiles=Array.from({length:shoulderEnd-shoulderStart+1},(_,i)=>{
    const forward=shoulderStart+i,edge=fairwayEdge(fifthMow,Math.min(forward,-9),Math.max);
    if(!Number.isFinite(edge))return null;
    const start=edge-6.1,[nominalEnd]=shoulderToe(forward);
    const dryEdge=fairwayEdge(sixthMowOnFifth,forward,Math.min);
    const meetsLanding=Number.isFinite(dryEdge)?ease((forward+156)/4)*ease((-120-forward)/7):0;
    const end=meetsLanding?Math.max(nominalEnd,mix(nominalEnd,dryEdge-.34,meetsLanding)):nominalEnd;
    const at=across=>{const p=shoulderPoint(forward,across);return blendedGround(p.x,p.z);};
    const upper=at(start);
    // At the right approach bunker the nominal start can fall in sand.
    // Fit the surrounding grass to the mown approach rather than extending
    // the bunker floor out across the neighbor-facing rough.
    const bypass=ease((forward+66)/8)*ease((-34-forward)/6);
    const high=mix(upper,Math.max(upper,at(edge-16)),bypass);
    const toe=at(end);
    const low=meetsLanding?
        mix(toe,Math.max(toe,at(dryEdge+.45)-.035),meetsLanding):toe;
    const secant=(low-high)/(end-start);
    const bound=slope=>clamp(slope,Math.min(0,1.85*secant),Math.max(0,1.85*secant));
    const slope=a=>(at(a+.4)-at(a-.4))/.8;
    return [start,end,high,low,bound(slope(start)),bound(slope(end))];
});
function shoulderProtectedAreas(entry,rings,outerBanks=[]){
    return rings.map(outline=>{
        const points=outline.filter((_,i)=>i%8===0||i===outline.length-1)
            .map(([x,z])=>({x:x*entry.unit,z:z*entry.unit}));
        return {outline,points,bounds:extent(points),outerBank:outerBanks.includes(outline)};
    });
}
const shoulderProtection5=shoulderProtectedAreas(fifth,[...fifth.areas[1],...fifth.areas[3]],[fifth.areas[3][1],fifth.areas[3][4]]);
const shoulderProtection6=shoulderProtectedAreas(pond,pond.areas.slice(0,5).flat());
const dryLandingProtection=shoulderProtectedAreas(pond,pond.areas[5]);
function shoulderClearance(entry,areas,q,buffer,fade){
    let clearance=1;
    for(const {outline,points,bounds,outerBank} of areas){
        if(distanceFromBounds(bounds,q.x,q.z)>=buffer+fade)continue;
        if(containsPoint([outline],q.x/entry.unit,q.z/entry.unit))return 0;
        if(!outerBank){
            clearance=Math.min(clearance,ease((distanceToRoute(points,q.x,q.z)-buffer)/fade));
            continue;
        }
        let best=Infinity,across=0;
        for(let i=1;i<points.length;i++){
            const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z;
            const t=clamp(((q.x-a.x)*dx+(q.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);
            const x=q.x-a.x-dx*t,z=q.z-a.z-dz*t,d2=x*x+z*z;
            if(d2<best){best=d2;across=-fifthAxis.z*x+fifthAxis.x*z;}
        }
        // Keep the green-facing sand lips, but let the grass outside the
        // opposite edge follow the shared slope before an outer wall forms.
        const outside=ease((across-.05)/1.15);
        clearance=Math.min(clearance,ease((Math.sqrt(best)-mix(buffer,.19,outside))/mix(fade,1.6,outside)));
    }
    return clearance;
}
function fifthRightShoulder(original,x,z){
    const local=toLocal(fifth.transform,x,z),{x:forward,z:across}=fifthCoordinates(local.x,local.z);
    if(forward<=shoulderStart||forward>=shoulderEnd||across>112||across<-30)return original;
    const offset=forward-shoulderStart,i=Math.floor(offset);
    const a=shoulderProfiles[i],b=shoulderProfiles[i+1];
    if(!a||!b)return original;
    const [start,end,high,low,highSlope,lowSlope]=a.map((v,j)=>mix(v,b[j],offset-i));
    if(across<=start||across>=end)return original;
    const q6=toLocal(pond.transform,x,z);
    const alongFade=ease((forward-shoulderStart)/25)*ease((shoulderEnd-forward)/22);
    const clearance=shoulderClearance(fifth,shoulderProtection5,local,2.6,5.2)
        *shoulderClearance(pond,shoulderProtection6,q6,0,3.5)
        *shoulderClearance(pond,dryLandingProtection,q6,0,1.65);
    if(!clearance)return original;
    const t=(across-start)/(end-start);
    const takeoff=.023*ease((forward+191)/14)*ease((-153-forward)/12);
    const apron=ease((forward+66)/16)*ease((-30-forward)/13);
    const alongGrade=t+takeoff*4*t*(1-t)-.52*apron*t*(1-ease((t-.37)/.58));
    const u=clamp(alongGrade,0,1);
    const grade=mix(high,low,ease(u))+(end-start)*u*(1-u)*((1-u)*highSlope-u*lowSlope);
    // Match the original height and slope at the two sides, including
    // where the depression tapers into ordinary rough near the next tee.
    const edgeFade=ease(t/.065)*ease((1-t)/.14);
    return mix(original,grade,alongFade*edgeFade*clearance);
}

const eighth=entries[7];
const eighthGreen=eighth.areas[1];
const eighthGreenEdge=sampleGeometryPath(eighthGreen[0],120).map(p=>({x:p.x*eighth.unit,z:p.z*eighth.unit}));
const eighthGreenBounds=extent(eighthGreenEdge);
function approachGround(x,z){
    // Restore the eighth's surveyed surface and collar height before the
    // nearby shared sand starts blending into the ground. Sand lie and
    // geometry use the current shared footprint in both views.
    const p=toLocal(eighth.transform,x,z),fade=.92;
    if(distanceFromBounds(eighthGreenBounds,p.x,p.z)<fade){
        if(containsPoint(eighthGreen,p.x/eighth.unit,p.z/eighth.unit))return blendedGround(x,z,true);
        const distance=distanceToRoute(eighthGreenEdge,p.x,p.z);
        if(distance<fade)return mix(blendedGround(x,z,true),blendedGround(x,z),ease(distance/fade));
    }
    return blendedGround(x,z);
}
function worldGround(x,z){
    const original=seventeenthStart(turnTransition(fifthRightShoulder(finishingShelf(approachGround(x,z),x,z),x,z),x,z),x,z);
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
    [[37,332],[25,353],[37,373],[18,392],[24,416]],
    [[-12,1097],[1,1110],[12,1100],[-19,1084],[-2,1121]],
    [[-69,987],[-81,989],[-83,975],[-96,977]],
    [[-257,740],[-267,734],[-262,725],[-274,719]],
    [[495,747],[502,761],[481,763],[486,776]],
    [[411,-5],[399,6],[398,-31],[387,-27]]
];
const backdropProfiles=['oak','maple','tuliptree','maple','pine'];
// Read from the marked Drone View, then placed in north-up atlas coordinates.
// Keep the long band open between stands and layer the broader grove behind it.
const perimeterGroves=[
    {grove:'upper-band',stands:[
        [[-187,440],[-174,430],[-166,445],[-163,421],[-149,435],[-144,419]],
        [[-136,407],[-129,382],[-116,394],[-106,370],[-101,406],[-80,377]],
        [[-60,335],[-58,318],[-46,300],[-40,327],[-23,311],[-18,282]],
        [[-3,265],[9,232],[18,249],[33,234],[37,211],[46,194]],
        [[59,168],[57,146],[73,155],[72,122],[90,135],[100,113]]
    ],heights:[17,12,19,14,16,10]},
    {grove:'lower-grove',stands:[
        [[136,1016],[154,1028],[145,997],[162,1010],[150,981],[170,992]],
        [[139,943],[149,958],[151,920],[163,934],[166,965],[182,948],[180,924],[197,934]],
        [[209,933],[219,920],[229,954],[234,935],[248,954],[248,920],[260,940],[268,920],[283,931]],
        [[176,1017],[184,1001],[199,1015],[203,991],[218,998],[231,977]]
    ],heights:[20,14,18,11,21,15,12,17]}
];
const groveProfiles=['oak','maple','tuliptree','dogwood','oak','pine','sycamore'];
const perimeterCandidates=[
    ...entries.flatMap(entry=>entry.backdropTrees.map(tree=>({...tree,...toWorld(entry.transform,tree.x,tree.z)}))),
    ...perimeterGroups.flatMap((group,i)=>group.map((coordinate,j)=>({
        ...point(coordinate),height:[14,10,17,12,13][(i+2*j)%5],
        profile:backdropProfiles[(i+j)%backdropProfiles.length],backdrop:true
    }))),
    ...perimeterGroves.flatMap(({grove,stands,heights})=>stands.flatMap((stand,i)=>stand.map((coordinate,j)=>({
        ...point(coordinate),grove,height:heights[(j+i*3)%heights.length],
        profile:groveProfiles[(j+i*2)%groveProfiles.length],tint:[.96,1.08,1,.91,1.13][(j+2*i)%5],backdrop:true
    }))))
];
const sharedBackdrop=[];
for(const tree of perimeterCandidates){
    const {x,z}=tree;
    if(!outside(x,z)||materialAt(x,z).surface!=='rough')continue;
    if(tree.grove&&distanceToRoute(propertyPoints,x,z)<3+tree.height*.6)continue;
    if(sharedTrees.some(other=>Math.hypot(x-other.x,z-other.z)<6)||
        sharedBackdrop.some(other=>Math.hypot(x-other.x,z-other.z)<5))continue;
    sharedBackdrop.push(tree);
}

const views=new Map();
function makeWorldCourse(number){
    const current=entries.find(entry=>entry.course.number===number);
    if(!current)throw Error('This hole is not available yet.');
    const source=current.course;
    // The shared perimeter already follows 17 through the end of its creek.
    // Its standalone fence continues onto 10 and is not a boundary here.
    const localBoundary=[6,10,11,12,18].includes(number);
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
    const localStakes=localBoundary?source.boundaryStakes:[];
    const course={...source,bounds,playBounds:source.bounds,atlasBounds:bounds,scenery,
        withinGreenRange:({x,z},yards)=>withinArea(current.areas[1],x/current.unit,z/current.unit,yards*.9144/current.unit),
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
    const overview={bounds:mapBounds,outline:propertyPoints,local,scale:current.atlasScale,landmarks:overviewLandmarks.map(({label,x,z})=>{
        const p=local(x,z);
        return {label,...p,y:renderHeight(p.x,p.z)+2};
    })};
    return {course,view:{bounds,ground:renderHeight,layers,scenery,backdropTrees,flags,wall,waterLayers,world,overview}};
}

function getWorldCourse(number){
    if(!views.has(number))views.set(number,makeWorldCourse(number));
    return views.get(number);
}
export function createConnectedCourse(number){return {...getWorldCourse(number).course};}
export function makeConnectedView(course){return getWorldCourse(course.number).view;}
export {worldGround,mapBounds};
