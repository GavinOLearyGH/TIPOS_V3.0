import {ballRadius,cupRadius,clamp,mix} from './physics.mjs';

const FOOT_METRES=.3048;
const poleFadeOpacity=[.08,.24,.46,.70,.89];
const flagWhite=[1,1,.98], tipGreen=[.027,.34,.145], springhavenNavy=[27/255,58/255,105/255];
// Use the TIP shield on non-Springhaven venues, with seasonal trim for TIPmas.
const shield=[[.06,.06],[.20,.10],[.36,.11],[.50,.065],[.64,.11],[.80,.10],[.94,.06],
    [.94,.58],[.89,.73],[.76,.86],[.50,1],[.24,.86],[.11,.73],[.06,.58]];

// Flat vector bands traced from Springhaven’s S-and-club silhouette only.
// Each band gives its top and bottom y, then pairs of x edges at both heights.
const springhavenMark=[
    [0,11,119,119,101.9,144],
    [11,13,101.9,144,98.8,172],
    [13,18,98.8,172,91,169.1],
    [18,25,91,169.1,84,165],
    [25,28,84,165,81,157],
    [28,30,81,95,79,91,95,157,102.7,151.7],
    [30,32,79,91,77,91.4,102.7,151.7,110.4,146.3],
    [32,33,77,91.4,76,91.6,110.4,146.3,114.3,143.7,196,196,194.8,198.7],
    [33,34,76,91.6,75.9,91.8,114.3,143.7,118.1,141,194.8,198.7,193.7,201.3],
    [34,35,75.9,91.8,75.9,92,118.1,141,122,122,193.7,201.3,192.5,204],
    [35,36,75.9,92,75.8,92.2,192.5,204,191.3,204.2],
    [36,40,68,68,64.6,68,75.8,92.2,75.5,93,191.3,204.2,186.6,204.8],
    [40,41,64.6,68,63.8,68,75.5,93,75.5,93.9,186.6,204.8,185.4,205],
    [41,46,63.8,68,59.6,68,75.5,93.9,75.1,98.6,185.4,205,179.6,200],
    [46,48,59.6,68,57.9,68,75.1,98.6,75,100.4,179.6,200,177.2,197.5],
    [48,54,57.9,68,52.8,68,75,100.4,78.2,106,177.2,197.5,170.2,190.1],
    [54,55,52.8,68,52,68,78.2,106,78.8,107.5,170.2,190.1,169,188.9],
    [55,56,52,68,51.8,68,78.8,107.5,79.3,109,169,188.9,167.8,187.6],
    [56,74,51.8,68,48.6,75.9,79.3,109,89,136,167.8,187.6,146.7,165.4],
    [74,78,48.6,75.9,47.9,77.7,89,136,93,142,146.7,165.4,142,160.4],
    [78,81,47.9,77.7,47.4,79,93,160.4,96,156.7],
    [81,83,47.4,79,47,81,96,156.7,98,154.2],
    [83,84,47,81,47.3,82,98,154.2,99,153],
    [84,103,47.3,82,53.4,101,99,153,118,174.1],
    [103,107,53.4,101,54.7,105,118,174.1,112.3,178.6],
    [107,110,54.7,105,55.7,108,112.3,125,108,118.4,125,178.6,128.3,181.9],
    [110,111,55.7,118.4,56,116.2,128.3,181.9,129.4,183],
    [111,112,56,116.2,56.9,114,129.4,183,130.6,183.4],
    [112,115,56.9,114,59.7,114,130.6,183.4,133.9,184.8],
    [115,131,59.7,114,74.5,135,133.9,184.8,151.7,191.8],
    [131,134,74.5,135,77.2,137.7,151.7,191.8,155,193.1],
    [134,137,77.2,137.7,80,140.4,155,193.1,156.6,194.4],
    [137,140,80,140.4,76.6,143.1,156.6,194.4,158.2,195.7],
    [140,143,76.6,84,73.1,80.7,84,143.1,87.4,145.7,158.2,195.7,159.8,197],
    [143,150,73.1,80.7,65.1,72.8,87.4,145.7,95.4,152,159.8,197,163.6,197],
    [150,161,65.1,72.8,52.5,60.6,95.4,152,107.9,156.8,163.6,197,169.5,197],
    [161,162,5,5,4.5,7.2,52.5,60.6,51.3,59.5,107.9,156.8,109,157.2,169.5,197,170,197],
    [162,163,4.5,7.2,4.1,9.3,51.3,59.5,50.2,58.3,109,157.2,110.1,157.7,170,197,170,197],
    [163,166,4.1,8,2.7,6,8,9.3,7.3,15.8,50.2,58.3,46.7,55,110.1,157.7,113.5,159,170,197,169.9,197],
    [166,168,2.7,6,1.8,4.7,7.3,15.8,6.9,20.2,46.7,55,44.4,52.8,113.5,159,115.8,159.2,169.9,197,169.8,197],
    [168,171,1.8,4.7,0.5,2.7,6.9,20.2,6.2,26.7,44.4,52.8,41,49.4,115.8,159.2,119.2,159.4,169.8,197,169.7,196.2],
    [171,172,0.5,2.7,0,2,6.2,26.7,6,28.8,41,49.4,36,48.3,119.2,159.4,120.4,159.5,169.7,196.2,169.7,195.9],
    [172,173,0,2,0.2,2.2,6,28.8,5.8,31,36,48.3,31,47.2,120.4,159.5,121.5,159.6,169.7,195.9,169.6,195.6],
    [173,174,0.2,2.2,0.3,2.4,5.8,47.2,5.6,46.1,121.5,159.6,122.6,159.7,169.6,195.6,169.6,195.3],
    [174,181,0.3,2.4,1.4,4,5.6,41,4,31.7,41,46.1,35.4,38.3,122.6,159.7,130.6,160.2,169.6,195.3,169.4,193.4],
    [181,183,1.4,31.7,1.7,29,35.4,38.3,33.8,36,130.6,160.2,132.9,160.4,169.4,193.4,169.3,192.8],
    [183,184,1.7,29,1.8,33,33.8,36,33,34.9,132.9,160.4,134,160.5,169.3,192.8,169.3,192.6],
    [184,185,1.8,34.9,2,33.8,134,160.5,134.2,160.6,169.3,192.6,169.2,192.3],
    [185,186,2,33.8,5.4,32.7,134.2,160.6,134.5,160.7,169.2,192.3,169.2,192],
    [186,190,5.4,32.7,19.1,28.2,134.5,160.7,135.4,161,169.2,192,169.1,188.9],
    [190,192,19.1,28.2,26,26,135.4,161,135.9,160.1,169.1,188.9,169,187.3],
    [192,201,135.9,160.1,138,155.9,169,187.3,165.5,180.3],
    [201,203,91,91,62,96.2,138,155.9,137.3,155,165.5,180.3,164.8,178.8],
    [203,205,62,96.2,58,101.5,137.3,155,136.6,154.1,164.8,178.8,164,177.2],
    [205,209,58,101.5,50,112,136.6,154.1,135.2,152.2,164,177.2,160.9,174.1],
    [209,213,50,112,42,116.3,135.2,152.2,133.8,150.4,160.9,174.1,157.9,171],
    [213,214,42,116.3,40,117.4,133.8,150.4,133.4,149.9,157.9,171,157.1,168.8],
    [214,216,57,117.4,63,119.5,133.4,149.9,132.7,149,157.1,168.8,155.6,164.3],
    [216,218,63,119.5,69,121.7,132.7,149,132,146.4,155.6,164.3,154.1,159.9],
    [218,222,69,121.7,81,126,132,146.4,126,141.3,154.1,159.9,151,151],
    [222,234,81,141.3,93,125.9],
    [234,248,93,125.9,100,108],
    [248,250,100,108,101,101],
];

export function puttingTargetOpacity(aim,cup,rim,groundGap){
    if(groundGap<=cupRadius*1.18)return 0;
    if(!aim||!cup||!rim)return 1;
    const cupPixels=Math.hypot(rim.x-cup.x,rim.y-cup.y);
    const separation=Math.hypot(aim.x-cup.x,aim.y-cup.y);
    const clearAt=Math.max(3,cupPixels*.65);
    return clamp((separation-clearAt)/(cupPixels+14-clearAt),0,1);
}

export function terrainBlocksCue(eye,point,ground){
    const distance=Math.hypot(point.x-eye[0],point.z-eye[2]);
    const count=Math.min(160,Math.max(2,Math.ceil(distance/2)));
    for(let i=1;i<count;i++){
        const t=i/count;
        if(ground(mix(eye[0],point.x,t),mix(eye[2],point.z,t))>mix(eye[1],point.y,t)+.03)return true;
    }
    return false;
}

const goldTrailColor=[.98,.87,.52],orangeTrailColor=[1,.57,.20];

// Canonical Hole 6 ball, cup, flag, putting grid and flyover green read.
export function createVisuals({gl,uniform,draw,buffer,mobile,ground,surface,greenBounds,gridGround=ground,release,flagBrand='springhaven'}){
    function triangle(mesh,a,b,c,color){
        for(const p of [a,b,c])mesh.push(...p,...color);
    }
    function quad(mesh,a,b,c,d,color){
        triangle(mesh,a,b,c,color);triangle(mesh,a,c,d,color);
    }
    function disk(mesh,x,y,z,r,shade){
        for(let i=0;i<24;i++){
            const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
            triangle(mesh,[x,y,z],[x+Math.cos(a)*r,y,z+Math.sin(a)*r],[x+Math.cos(b)*r,y,z+Math.sin(b)*r],shade);
        }
    }
    function ellipsoid(mesh,x,y,z,rx,ry,rz,shade,slices=12,rings=7){
        const p=(i,j)=>{
            const a=i*2*Math.PI/slices,b=(j/rings-.5)*Math.PI;
            return [x+Math.cos(a)*Math.cos(b)*rx,y+Math.sin(b)*ry,z+Math.sin(a)*Math.cos(b)*rz];
        };
        for(let j=0;j<rings;j++)for(let i=0;i<slices;i++){
            const light=.78+.17*Math.cos(i*2*Math.PI/slices)+j/rings*.17;
            quad(mesh,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1),shade.map(x=>x*light));
        }
    }
    function post(mesh,x,z,bottom,height,width,shade){
        quad(mesh,[x-width,bottom,z],[x+width,bottom,z],[x+width,bottom+height,z],[x-width,bottom+height,z],shade);
        quad(mesh,[x,bottom,z-width],[x,bottom,z+width],[x,bottom+height,z+width],[x,bottom+height,z-width],shade);
    }
    function pennant(mesh,x,z,base,right,{width=.75,top=1.94,bottom=1.38,tip=1.68}={}){
        const point=(u,v)=>[x+right[0]*width*u,base+v,z+right[2]*width*u];
        triangle(mesh,point(0,top),point(0,bottom),point(1,tip),flagWhite);
        // Keep the artwork on the broad hoist, inside the original triangle.
        // Move the detail slightly toward the camera to avoid depth fighting.
        const badge=(u,v)=>{
            const [px,py,pz]=point(.14+.31*u,1.82-.29*v);
            return [px-.0015*right[2],py,pz+.0015*right[0]];
        };
        if(flagBrand==='springhaven'){
            const mark=(u,v)=>point(.09+.33*u/205,1.835-.335*v/250);
            const vertex=(u,v)=>{
                const [px,py,pz]=mark(u,v);
                return [px-.0015*right[2],py,pz+.0015*right[0]];
            };
            for(const band of springhavenMark){
                const [topY,bottomY]=band;
                for(let i=2;i<band.length;i+=4){
                    quad(mesh,vertex(band[i],topY),vertex(band[i+1],topY),
                        vertex(band[i+3],bottomY),vertex(band[i+2],bottomY),springhavenNavy);
                }
            }
            return;
        }
        for(let i=0;i<shield.length;i++){
            const [ax,ay]=shield[i],[bx,by]=shield[(i+1)%shield.length];
            const length=Math.hypot(bx-ax,by-ay),dx=(ay-by)*.042/length,dy=(bx-ax)*.042/length;
            quad(mesh,badge(ax-dx,ay-dy),badge(bx-dx,by-dy),badge(bx+dx,by+dy),badge(ax+dx,ay+dy),tipGreen);
        }
        // The tee inside the shield is a simple, solid green silhouette.
        quad(mesh,badge(.35,.66),badge(.65,.66),badge(.55,.79),badge(.45,.79),tipGreen);
        quad(mesh,badge(.455,.76),badge(.545,.76),badge(.532,.88),badge(.468,.88),tipGreen);
        if(flagBrand==='tipmas'){
            // The brim crosses the right shoulder of the shield. The cap
            // droops toward the fly, with its pom beyond the shield edge.
            const red=[.69,.10,.12],shade=[.48,.07,.09];
            const cream=[1,.95,.82],edge=[.51,.26,.19];
            const hat=(u,y,depth=.0035)=>{
                const [px,py,pz]=point(u,y);
                return [px-depth*right[2],py,pz+depth*right[0]];
            };
            const polygon=(coords,color,depth)=>{
                const corners=coords.map(([u,y])=>hat(u,y,depth));
                for(let i=1;i<corners.length-1;i++)triangle(mesh,corners[0],corners[i],corners[i+1],color);
            };
            polygon([[.207,1.802],[.244,1.828],[.291,1.854],[.332,1.852],
                [.374,1.832],[.402,1.797],[.418,1.744]],red,.0035);
            polygon([[.374,1.832],[.419,1.819],[.447,1.794],[.476,1.737],
                [.431,1.73],[.398,1.779]],shade,.0045);
            polygon([[.197,1.817],[.217,1.819],[.415,1.758],[.428,1.741],
                [.408,1.710],[.387,1.71],[.188,1.774],[.179,1.792]],edge,.0055);
            polygon([[.199,1.809],[.216,1.811],[.407,1.751],[.418,1.739],
                [.402,1.719],[.387,1.719],[.198,1.78],[.188,1.792]],cream,.0075);
            const pom=(scale)=>Array.from({length:8},(_,i)=>{
                const a=i*Math.PI/4;
                return [.473+scale*.038*Math.cos(a),1.726+scale*.029*Math.sin(a)];
            });
            polygon(pom(1),edge,.0055);
            polygon(pom(.76),cream,.0075);
        }
    }
    function greenLine(mesh,x,z,dx,dz,halfWidth,height,shade,elevation=ground){
        const size=Math.hypot(dx,dz),sideX=-dz/size*halfWidth,sideZ=dx/size*halfWidth;
        const point=(t,side)=>{
            const px=x+t*dx+side*sideX,pz=z+t*dz+side*sideZ;
            return [px,elevation(px,pz)+height,pz];
        };
        quad(mesh,point(0,-1),point(0,1),point(1,1),point(1,-1),shade);
    }
    function makePuttingGrid(region){
        const {minX,maxX,minZ,maxZ}=region?.bounds??greenBounds;
        const elevation=region?gridGround:ground,rise=region ? .04 : .018;
        const spacing=.5,cells=4,mesh=[],streams=[],sample=.07;
        const x0=Math.floor(minX/spacing);
        const x1=Math.ceil(maxX/spacing);
        const z0=Math.floor(minZ/spacing);
        const z1=Math.ceil(maxZ/spacing);
        const onGreen=region?.contains??((x,z)=>surface(x,z)==='green');
        const lineColor=[.50,.64,.35];
        for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){
            const row=i%cells===0,col=j%cells===0;
            if(!row&&!col)continue;
            const x=i*spacing,z=j*spacing;
            if(!onGreen(x,z))continue;
            if(col&&onGreen(x+spacing,z))greenLine(mesh,x,z,spacing,0,.018,rise,lineColor,elevation);
            if(row&&onGreen(x,z+spacing))greenLine(mesh,x,z,0,spacing,.018,rise,lineColor,elevation);
            if(!row||!col)continue;
            const gx=(ground(x+sample,z)-ground(x-sample,z))/(2*sample);
            const gz=(ground(x,z+sample)-ground(x,z-sample))/(2*sample);
            const grade=Math.hypot(gx,gz);
            if(grade<.0015)continue;
            const dx=-gx/grade,dz=-gz/grade;
            if(onGreen(x-dx*.6,z-dz*.6)&&onGreen(x+dx*.6,z+dz*.6)){
                const preview=i%(cells*2)===0&&j%(cells*2)===0&&
                    onGreen(x-dx*.9,z-dz*.9)&&onGreen(x+dx*.9,z+dz*.9);
                streams.push({x,z,dx,dz,preview,period:mix(54,19,clamp(grade/.06,0,1)),phase:(i*17+j*11)%37/37});
            }
        }
        return {mesh:buffer(mesh),streams};
    }
    function drawGreenRead(tick,opacity){
        const arrows=[];
        for(const {x,z,dx,dz,preview,period,phase} of getPuttingGrid().streams){
            if(!preview)continue;
            const t=(tick/period+phase)%1,span=(t-.5)*.9;
            const ax=x+span*dx,az=z+span*dz;
            const light=Math.sin(Math.PI*t);
            const shade=[mix(.65,1,light),mix(.71,.92,light),mix(.38,.65,light)];
            for(const side of [-1,1]){
                const wingX=-dx*.42-dz*.25*side,wingZ=-dz*.42+dx*.25*side;
                greenLine(arrows,ax,az,wingX,wingZ,.055,.08,shade);
            }
        }
        gl.enable(gl.BLEND);
        gl.uniform1f(uniform.opacity,opacity);
        gl.bindBuffer(gl.ARRAY_BUFFER,mobile());
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arrows),gl.DYNAMIC_DRAW);
        draw({handle:mobile(),count:arrows.length/6},0);
        gl.uniform1f(uniform.opacity,1);
        gl.disable(gl.BLEND);
    }
    let puttingGrid,puttingRegion;
    function getPuttingGrid(region){
        if(!puttingGrid||region!==puttingRegion){
            if(puttingGrid)release?.(puttingGrid.mesh);
            puttingGrid=makePuttingGrid(region);
            puttingRegion=region;
        }
        return puttingGrid;
    }
    function drawFrame({pin,ball,ballGround=ground,aim,trail=[],orangeTrail=false,flying=false,right=[0,0,1],gridTick=null,readOpacity=null,gridRegion,puttingView=false,aimOpacity=1}){
        const moving=[],fade=[],base=pin?ground(pin.x,pin.z):0;
        function flagstick(height,width,color){
            const bottom=puttingView?FOOT_METRES:0;
            post(moving,pin.x,pin.z,base+bottom,height-bottom,width,color);
            if(!puttingView)return;
            const band=FOOT_METRES/poleFadeOpacity.length;
            for(let i=0;i<poleFadeOpacity.length;i++)post(fade,pin.x,pin.z,base+i*band,band,width,color);
        }
        if(gridTick!==null&&readOpacity===null){
            const grid=getPuttingGrid(gridRegion);
            draw(grid.mesh,0);
            for(const {x,z,dx,dz,period,phase} of grid.streams){
                const t=(gridTick/period+phase)%1;
                const span=(t-.5)*.96-.1,light=Math.sin(Math.PI*t);
                const shade=[mix(.54,.98,light),mix(.67,1,light),mix(.37,.76,light)];
                greenLine(moving,x+span*dx,z+span*dz,dx*.20,dz*.20,.042,gridRegion ? .05 : .026,shade,gridRegion?gridGround:ground);
            }
        }
        const reading=readOpacity!==null;
        if(pin){
            const visibleCup=cupRadius*(reading?2.2:1);
            disk(moving,pin.x,base+.010,pin.z,visibleCup*1.18,[.79,.84,.65]);
            disk(moving,pin.x,base+.013,pin.z,visibleCup,[.025,.035,.023]);
            if(pin.marker==='wicker'){
                flagstick(1.85,reading?.029:.022,[.95,.94,.87]);
                ellipsoid(moving,pin.x,base+1.91,pin.z,.136,.187,.136,[1,.47,.095],12,6);
                // The shallow lower rim and alternating weave stay legible
                // close up without changing the size of the distant target.
                for(const h of [-.090,0,.090]){
                    const r=.137*Math.sqrt(1-(h/.187)**2)+.004;
                    for(let i=0;i<12;i++){
                        const a=i*Math.PI/6,b=(i+1)*Math.PI/6,y=base+1.91+h;
                        const pt=(ang,d)=>[pin.x+r*Math.cos(ang),y+d,pin.z+r*Math.sin(ang)];
                        const width=h<0?.011:.007,height=i%2?.003:0;
                        quad(moving,pt(a,-width+height),pt(b,-width),pt(b,width),pt(a,width+height),[.77,.23,.06]);
                    }
                }
            }else{
                flagstick(1.95,reading?.029:.021,[1,1,.91]);
                pennant(moving,pin.x,pin.z,base,right,{width:reading?.97:.75});
            }
        }
        if(aim&&aimOpacity===1)disk(moving,aim.x,aim.y+.035,aim.z,aim.near?.095:.20,[.95,.79,.41]);
        if(ball.mode!=='holed'){
            const size=flying?.076:ball.mode==='drop'?ballRadius:reading?.085:.052;
            const y=ball.y+(ball.mode==='rest'?.023:0);
            ellipsoid(moving,ball.x,y,ball.z,size,size,size,[1,1,.98],10,5);
            if(ball.mode==='rest'||ball.mode==='roll'||ball.mode==='air'){
                const flat=ballGround(ball.x,ball.z);
                if(surface(ball.x,ball.z)!=='water')disk(moving,ball.x,flat+.012,ball.z,size*1.28,[.24,.34,.19]);
            }
        }
        const trailColor=orangeTrail?orangeTrailColor:goldTrailColor;
        for(let i=1;i<trail.length;i++){
            const a=trail[i-1],b=trail[i],w=.023;
            quad(moving,[a.x,a.y-w,a.z],[a.x,a.y+w,a.z],[b.x,b.y+w,b.z],[b.x,b.y-w,b.z],trailColor);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER,mobile());
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(moving),gl.DYNAMIC_DRAW);
        draw({handle:mobile(),count:moving.length/6},0);
        if(fade.length){
            // Blend the lower foot after opaque geometry, without covering the cup's depth.
            const count=fade.length/6/poleFadeOpacity.length;
            gl.bindBuffer(gl.ARRAY_BUFFER,mobile());
            gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(fade),gl.DYNAMIC_DRAW);
            gl.enable(gl.BLEND);
            gl.depthMask(false);
            for(const [index,opacity] of poleFadeOpacity.entries()){
                gl.uniform1f(uniform.opacity,opacity);
                draw({handle:mobile(),first:index*count,count},0);
            }
            gl.uniform1f(uniform.opacity,1);
            gl.depthMask(true);
            gl.disable(gl.BLEND);
        }
        if(aim&&aimOpacity>0&&aimOpacity<1){
            const cue=[];
            disk(cue,aim.x,aim.y+.035,aim.z,.095,[.95,.79,.41]);
            gl.bindBuffer(gl.ARRAY_BUFFER,mobile());
            gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(cue),gl.DYNAMIC_DRAW);
            gl.enable(gl.BLEND);gl.depthMask(false);
            gl.uniform1f(uniform.opacity,aimOpacity);
            draw({handle:mobile(),count:cue.length/6},0);
            gl.uniform1f(uniform.opacity,1);gl.depthMask(true);gl.disable(gl.BLEND);
        }
        if(gridTick!==null&&readOpacity>0)drawGreenRead(gridTick,readOpacity);
    }
    return {triangle,quad,disk,ellipsoid,post,pennant,drawFrame};
}
