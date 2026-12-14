import {ballRadius,cupRadius,clamp,mix} from './physics.mjs';

const FOOT_METRES=.3048;
const poleFadeOpacity=[.08,.24,.46,.70,.89];
const flagWhite=[1,1,.98], tipGreen=[.027,.34,.145];
// The supplied TIP shield reduced to flat polygons for the flag mesh.
const shield=[[.06,.06],[.20,.10],[.36,.11],[.50,.065],[.64,.11],[.80,.10],[.94,.06],
    [.94,.58],[.89,.73],[.76,.86],[.50,1],[.24,.86],[.11,.73],[.06,.58]];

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
export function createVisuals({gl,uniform,draw,buffer,mobile,ground,surface,greenBounds,gridGround=ground,release}){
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
        // Keep the shield on the broad hoist, inside the original triangle.
        // Move the detail slightly toward the camera to avoid depth fighting.
        const badge=(u,v)=>{
            const [px,py,pz]=point(.14+.31*u,1.82-.29*v);
            return [px-.0015*right[2],py,pz+.0015*right[0]];
        };
        for(let i=0;i<shield.length;i++){
            const [ax,ay]=shield[i],[bx,by]=shield[(i+1)%shield.length];
            const length=Math.hypot(bx-ax,by-ay),dx=(ay-by)*.042/length,dy=(bx-ax)*.042/length;
            quad(mesh,badge(ax-dx,ay-dy),badge(bx-dx,by-dy),badge(bx+dx,by+dy),badge(ax+dx,ay+dy),tipGreen);
        }
        // The tee inside the shield is a simple, solid green silhouette.
        quad(mesh,badge(.35,.66),badge(.65,.66),badge(.55,.79),badge(.45,.79),tipGreen);
        quad(mesh,badge(.455,.76),badge(.545,.76),badge(.532,.88),badge(.468,.88),tipGreen);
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
