import {ballRadius,cupRadius,clamp,ease} from './physics.mjs';
import {createVisuals,puttingTargetOpacity,terrainBlocksCue} from './visuals.mjs?v=35-springhaven-flag';
import {geometryPath} from './geometry.mjs';
import {skyAppearance,skyTexture,skyTextureSize} from './sky.mjs';
import {sampleTerrain,meshTerrain,terrainVisible,terrainWallSeam} from './terrain-tiles.mjs';

// Crown dimensions are relative to the existing tree height. These profiles
// affect the scenery mesh; the course retains its original obstacle shapes.
const treeProfiles={
    oak:{crown:[.39,.29,.37],center:.64,trunk:.55,bark:[.31,.24,.15],leaf:[.27,.41,.21],lobe:[-.22,.06,.10]},
    maple:{crown:[.27,.36,.25],center:.68,trunk:.50,bark:[.31,.24,.15],leaf:[.34,.48,.26]},
    tuliptree:{crown:[.17,.32,.16],center:.83,trunk:.73,bark:[.34,.28,.20],leaf:[.36,.48,.24]},
    sycamore:{crown:[.34,.31,.30],center:.67,trunk:.55,bark:[.47,.45,.38],leaf:[.36,.49,.25],lobe:[.14,.05,-.09]},
    pine:{trunk:.53,bark:[.31,.24,.15],leaf:[.21,.35,.22],conifer:true},
    cypress:{crown:[.52,.20,.32],center:.74,trunk:.69,bark:[.22,.19,.13],leaf:[.23,.35,.16],lobe:[-.29,.09,.13]},
    dogwood:{crown:[.37,.19,.34],center:.60,trunk:.49,bark:[.35,.27,.18],leaf:[.40,.53,.30]}
};

export const surfaceColors={rough:'#4e6c40',tee:'#78a66b',fairway:'#7da65c',
    bridge:'#a69677',water:'#356a7e',teeArea:'#577b46',surround:'#668a4f',green:'#92b864',rock:'#a89a7e',coastalScrub:'#666948',sand:'#d7be88',path:'#98998a',road:'#777875'};

export function makeAtlas(course,view){
    const map=document.createElement('canvas');
    map.width=2048;map.height=view?2048:512;
    const c=map.getContext('2d'),b=view?.bounds??course.atlasBounds??course.bounds;
    c.scale(map.width/(b.maxX-b.minX),map.height/(b.maxZ-b.minZ));
    c.translate(-b.minX,-b.minZ);
    c.fillStyle=course.palette?.rough??surfaceColors.rough;c.fillRect(b.minX,b.minZ,b.maxX-b.minX,b.maxZ-b.minZ);
    if(view){
        // Paint all corridors before the high-priority lies so a neighbouring
        // fairway never colors over a tee, putting surface or hazard.
        for(const pass of ['low','hazards','high','islands','water']){
            for(const layer of view.layers){
                const {a,b,x,z}=layer.transform;
                c.save();c.transform(a,b,-b,a,x,z);
                paintHole(c,layer.course,layer.foreground,pass);
                c.restore();
            }
        }
        paintTrees(c,view.scenery.trees);
    }else{
        paintHole(c,course,true);
        paintTrees(c,course.scenery?.trees??[]);
    }
    return map;
}

function paintHole(c,course,foreground,pass=null){
    const b=course.atlasBounds??course.bounds,unit=course.plan.metresPerUnit;
    c.save();c.scale(unit,unit);
    const kinds=pass==='low'?['rock','coastalScrub','teeArea','fairway','surround']:pass==='high'?['sand','tee','green']:
        pass==='water'?['water']:pass==='islands'?['sandIsland']:pass==='hazards'?[]:['rock','coastalScrub','road','teeArea','tee','fairway','surround','water','green','sand','sandIsland'];
    for(const kind of kinds){
        if(!course.shapes[kind])continue;
        const material=kind==='sandIsland'?'rough':kind;
        c.fillStyle=course.palette?.[material]??surfaceColors[material];
        c.fill(new Path2D(course.shapes[kind]),kind==='water'&&course.evenOddWater?'evenodd':'nonzero');
    }
    if(!pass||pass==='hazards')for(const feature of course.landforms??[]){
        const shape=new Path2D(feature.shape);
        c.fillStyle=feature.lies.profiles[0].color;
        c.fill(shape);
        if(!foreground&&!feature.sharedLieTexture)continue;
        c.save();c.clip(shape);
        // Use the owning hole's fixed lie grid from both sides of a shared
        // feature, with work bounded by the feature rather than the hole.
        const rings=geometryPath(feature.shape),step=feature.lies.cellSize/unit;
        const minX=Math.floor(Math.min(...rings.map(r=>r.minX))/step);
        const minZ=Math.floor(Math.min(...rings.map(r=>r.minZ))/step);
        const maxX=Math.ceil(Math.max(...rings.map(r=>r.maxX))/step);
        const maxZ=Math.ceil(Math.max(...rings.map(r=>r.maxZ))/step);
        for(let i=minX;i<maxX;i++)for(let j=minZ;j<maxZ;j++){
            const profile=course.lieAt((i+.5)*feature.lies.cellSize,(j+.5)*feature.lies.cellSize);
            if(profile?.feature===feature.id){c.fillStyle=profile.color;c.fillRect(i*step,j*step,step+.3,step+.3);}
        }
        c.restore();
    }
    if(!pass||pass==='low'){
        c.save();c.clip(new Path2D(course.shapes.fairway));
        c.fillStyle='#efffc016';
        for(let x=b.minX/unit;x<b.maxX/unit;x+=38)c.fillRect(x,b.minZ/unit,19,(b.maxZ-b.minZ)/unit);
        c.restore();
    }
    if(!pass||pass==='high'){
        c.save();c.clip(new Path2D(course.shapes.green));
        c.fillStyle='#ebffd314';
        for(let x=b.minX/unit;x<b.maxX/unit;x+=12)c.fillRect(x,b.minZ/unit,6,(b.maxZ-b.minZ)/unit);
        c.restore();
    }
    if(!pass){
        c.strokeStyle=surfaceColors.path;c.lineWidth=course.pathWidth/unit;
        for(const path of course.paths)c.stroke(new Path2D(path));
    }
    if((!pass||pass==='high')&&course.shapes.sand){
        const island=course.shapes.sandIsland;
        const sand=new Path2D(course.shapes.sand+(island?' '+island:''));
        c.save();c.clip(sand,island?'evenodd':'nonzero');c.lineJoin='round';
        c.save();
        // Offset the shaded face into the bunker along the fixed light axis.
        c.translate(1.65/unit,1.05/unit);
        c.strokeStyle='rgba(74,50,30,.065)';
        for(const width of [4.8,4.2,3.6,3,2.4,1.8,1.2]){
            c.lineWidth=width/unit;c.stroke(sand);
        }
        c.restore();
        c.translate(-.8/unit,-.5/unit);
        c.strokeStyle='rgba(255,233,174,.24)';
        c.lineWidth=.85/unit;c.stroke(sand);
        c.restore();
    }
    // Course-specific scenic shading on the texture, not a new lie or
    // collision surface. Do this after the tee, green and sand are painted.
    if(!pass||pass==='high')course.paintGroundDetails?.(c);
    c.restore();
}

function paintTrees(c,trees){
    for(const tree of trees){
        if(tree.shadowLength){
            c.save();
            c.translate(tree.x,tree.z);
            c.rotate(Math.PI*.24);
            c.scale(tree.height*tree.shadowLength,tree.height*.30);
            const shadow=c.createRadialGradient(.43,0,0,.43,0,.62);
            shadow.addColorStop(0,'rgba(24,37,25,.43)');
            shadow.addColorStop(.56,'rgba(24,37,25,.28)');
            shadow.addColorStop(1,'rgba(24,37,25,0)');
            c.fillStyle=shadow;c.fillRect(-.2,-.63,1.26,1.26);
            c.restore();
        }
        const x=tree.x+tree.height*.055,z=tree.z+tree.height*.04;
        const radius=tree.height*.24;
        const shadow=c.createRadialGradient(x,z,0,x,z,radius);
        shadow.addColorStop(0,'rgba(24,37,25,.29)');
        shadow.addColorStop(.5,'rgba(24,37,25,.15)');
        shadow.addColorStop(1,'rgba(24,37,25,0)');
        c.fillStyle=shadow;c.fillRect(x-radius,z-radius,2*radius,2*radius);
    }
}

// Seat the drawn ball on the rendered sand or scenic relief without altering physics.
export function bunkerBallPosition(ball,course,renderHeight,scenic=false){
    if(!renderHeight||!['rest','roll','air'].includes(ball.mode)||(!scenic&&course.surface(ball.x,ball.z)!=='sand'))return ball;
    const floor=course.ground(ball.x,ball.z),sand=renderHeight(ball.x,ball.z);
    const clearance=Math.max(0,ball.y-floor-ballRadius);
    const blend=ball.mode==='air'?1-ease(clearance/Math.max(.65,Math.abs(sand-floor)*2)):1;
    const y=Math.max(sand+ballRadius,ball.y+(sand-floor)*blend);
    return y===ball.y?ball:{...ball,y};
}

export function createRenderer(canvas,course,atlas,view,weather,{flagBrand='springhaven'}={}){
    const gl=canvas.getContext('webgl',{antialias:true,alpha:false});
    if(!gl)throw Error('This browser could not start 3D graphics. Enable graphics acceleration and reload.');
    const b=view?.bounds??course.atlasBounds??course.bounds;
    const vertex=`
        attribute vec3 a,c;uniform vec3 eye,right,up,forward;
        uniform float ratio,lens,depthScale,kind;varying vec3 world,color;varying float depth;
        void main(){
            if(kind>4.5){
                gl_Position=vec4(a.xy,0.,1.);
                world=a;color=c;depth=0.;
                return;
            }
            vec3 d=a-eye;float z=dot(d,forward);
            gl_Position=vec4(dot(d,right)*lens/ratio,dot(d,up)*lens,z*depthScale-.14,z);
            world=a;color=c;depth=z;
        }`;
    const fragment=`
        precision highp float;varying vec3 world,color;varying float depth;
        uniform sampler2D atlas,skyNoise;uniform float kind,opacity,droneView,courseOverview;
        uniform vec3 haze,hazeDepth,skyHorizon,skyZenith,cloudColor,eye,right,up,forward,overviewCircle;
        uniform vec2 skyHeading,skyOffset;uniform vec4 cloudShape;uniform float daylight,ratio,lens;
        float courseEdge(vec2 at){
            return 1.-smoothstep(1.,1.22,length(at-overviewCircle.xy)/overviewCircle.z);
        }
        vec3 overviewGround(vec2 at){
            vec3 rough=mix(vec3(.306,.424,.251)*.9775*daylight,haze,.072);
            return rough*mix(.89,1.,courseEdge(at));
        }
        void main(){
            if(kind>4.5){
                // Use the camera ray so the fade stays with the horizon as the camera tilts.
                vec3 ray=normalize(forward+(world.x*ratio*right+world.y*up)/lens);
                if(courseOverview>.5){
                    vec2 at=eye.xz+ray.xz*(eye.y/max(.01,-ray.y));
                    gl_FragColor=vec4(overviewGround(at),1.);
                    return;
                }
                float gradient=smoothstep(-.03,.48,ray.y);
                vec3 sky=mix(skyHorizon,skyZenith,gradient);
                if(cloudShape.z>0. && ray.y>.009){
                    // Project onto a distant cloud layer, with the same
                    // bearing in every hole frame. Turning moves the view,
                    // not the clouds, and lower clouds blend into haze.
                    vec2 direction=mat2(skyHeading.x,skyHeading.y,-skyHeading.y,skyHeading.x)*ray.xz;
                    vec2 air=skyOffset+.25*direction/(ray.y+.28);
                    vec4 field=texture2D(skyNoise,air);
                    float cover=smoothstep(cloudShape.x,cloudShape.y,field.r);
                    float shade=mix(field.r,field.a,.54)-.5;
                    vec3 cloud=cloudColor+vec3(cloudShape.w*shade);
                    sky=mix(sky,cloud,cover*cloudShape.z*smoothstep(.009,.153,ray.y));
                }
                // Sub-pixel dither softens visible color bands in clear skies.
                float dither=(fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))-.5)/255.;
                gl_FragColor=vec4(sky+dither,1.);
                return;
            }
            vec3 ink=color;float extentFade=1.;
            if(kind>.5){
                vec2 uv=(world.xz-vec2(${b.minX.toFixed(5)},${b.minZ.toFixed(5)}))/vec2(${(b.maxX-b.minX).toFixed(5)},${(b.maxZ-b.minZ).toFixed(5)});
                if(courseOverview>.5){
                    vec2 margin=min(uv,1.-uv);
                    extentFade=smoothstep(0.,.065,min(margin.x,margin.y));
                }
                float grain=fract(sin(dot(floor(world.xz*42.),vec2(12.9898,78.233)))*43758.5453)*.055;
                vec3 sampleColor=texture2D(atlas,uv).rgb;
                bool pond=sampleColor.b>sampleColor.g+.035&&sampleColor.b>sampleColor.r+.12;
                if(kind>1.5&&kind<3.5){if(kind<2.5&&!pond)discard;float ripple=sin(world.x*5.4+sin(world.z*3.6))*sin(world.z*5.4)*.035;ink=vec3(.22,.45,.53)+ripple;}
                else{if(${course.meshes||view?.waterLayers?.length?'true':'false'}&&kind<1.5&&pond)discard;if(pond)sampleColor=vec3(.36,.49,.30);ink=sampleColor*color*(.95+grain);}
            }
            vec3 lit=mix(ink*(kind>.5?daylight:1.),haze,clamp((depth-hazeDepth.x)/hazeDepth.y,0.,hazeDepth.z)*(1.-droneView*.85));
            if(courseOverview>.5)lit=mix(overviewGround(world.xz),lit,extentFade*courseEdge(world.xz));
            gl_FragColor=vec4(lit,opacity);
        }`;
    const program=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(kind);gl.shaderSource(shader,source);gl.compileShader(shader);
        if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);gl.enable(gl.DEPTH_TEST);
    const uniforms=Object.fromEntries(['eye','right','up','forward','ratio','lens','depthScale','droneView','courseOverview',
        'overviewCircle','kind','opacity','haze','hazeDepth','daylight','skyHorizon','skyZenith','cloudColor','cloudShape',
        'skyHeading','skyOffset','atlas','skyNoise'].map(name=>[name,gl.getUniformLocation(program,name)]));
    const bearing=(course.bearing??0)*Math.PI/180;
    gl.uniform2f(uniforms.skyHeading,Math.cos(bearing),Math.sin(bearing));
    function setWeather(weather){
        const sky=skyAppearance(weather);
        gl.uniform3fv(uniforms.skyHorizon,sky.horizon);
        gl.uniform3fv(uniforms.skyZenith,sky.zenith);
        gl.uniform3fv(uniforms.haze,sky.haze);
        gl.uniform3fv(uniforms.hazeDepth,sky.hazeDepth);
        gl.uniform3fv(uniforms.cloudColor,sky.cloudColor);
        gl.uniform4fv(uniforms.cloudShape,sky.cloudShape);
        gl.uniform2fv(uniforms.skyOffset,sky.offset);
        gl.uniform1f(uniforms.daylight,sky.daylight);
    }
    setWeather(weather);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1f(uniforms.opacity,1);
    const attributes=['a','c'].map(name=>gl.getAttribLocation(program,name));
    const skyLayer=gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,skyLayer);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE_ALPHA,skyTextureSize,skyTextureSize,0,gl.LUMINANCE_ALPHA,gl.UNSIGNED_BYTE,skyTexture());
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.uniform1i(uniforms.skyNoise,1);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(uniforms.atlas,0);
    const texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const unit=course.renderStep??1.15;
    const renderGround=view?.ground??course.renderGround??course.ground;
    const wall=view?.wall;
    const wallDetail=wall?.length>1?{
        minX:Math.min(...wall.map(p=>p.x))-3,maxX:Math.max(...wall.map(p=>p.x))+3,
        minZ:Math.min(...wall.map(p=>p.z))-3,maxZ:Math.max(...wall.map(p=>p.z))+3
    }:undefined;
    const terrainField=view&&sampleTerrain(b,course.playBounds,unit,renderGround,6,view.detailBounds,wallDetail);
    const wallSeam=wall?.length>1&&terrainWallSeam(terrainField,wall,course.waterHeight,unit);
    const scenicRelief=Boolean(view&&course.renderGround&&view.ground===course.renderGround);
    const ballPosition=ball=>bunkerBallPosition(ball,course,terrainField?.height,
        scenicRelief&&Math.abs(renderGround(ball.x,ball.z)-course.ground(ball.x,ball.z))>.005);
    const visuals=createVisuals({gl,uniform:uniforms,draw,buffer:upload,mobile:()=>mobile,
        ground:course.ground,surface:course.surface,greenBounds:course.greenBounds??course.bounds,
        gridGround:terrainField?.height,flagBrand,release:mesh=>gl.deleteBuffer(mesh.handle)});
    const {triangle,quad,disk,ellipsoid:sphere}=visuals;
    function box(mesh,x,y,z,w,h,d,color){
        const a=[x-w/2,y,z-d/2],b=[x+w/2,y,z-d/2],c=[x+w/2,y,z+d/2],e=[x-w/2,y,z+d/2];
        const top=p=>[p[0],p[1]+h,p[2]];
        quad(mesh,a,b,top(b),top(a),color);quad(mesh,b,c,top(c),top(b),color.map(v=>v*.88));
        quad(mesh,c,e,top(e),top(c),color.map(v=>v*.94));quad(mesh,e,a,top(a),top(e),color);
        quad(mesh,top(a),top(b),top(c),top(e),color.map(v=>v*1.08));
    }
    function upload(vertices){
        const handle=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,handle);
        gl.bufferData(gl.ARRAY_BUFFER,vertices instanceof Float32Array?vertices:new Float32Array(vertices),gl.STATIC_DRAW);
        return {handle,count:vertices.length/6};
    }
    const terrain=[],scenery=[];
    const custom=view?undefined:course.meshes?.(visuals);
    const sceneryLayout=view?.scenery??course.scenery;
    const sceneryGround=scenicRelief?renderGround:course.ground;
    if(!view&&!custom){
        // Sample each terrain vertex once, including the finer church-pew relief.
        const nx=Math.ceil((b.maxX-b.minX)/unit),nz=Math.ceil((b.maxZ-b.minZ)/unit);
        const xs=Array.from({length:nx+1},(_,i)=>Math.min(b.minX+i*unit,b.maxX));
        const zs=Array.from({length:nz+1},(_,i)=>Math.min(b.minZ+i*unit,b.maxZ));
        const heights=xs.map(x=>zs.map(z=>renderGround(x,z)));
        const point=(i,j)=>[xs[i],heights[i][j],zs[j]];
        for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
            quad(terrain,point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),[1,1,1]);
        }
    }
    const lightSamples=new Map();
    const sample=1.15, ground=course.terrainGround??renderGround;
    // Project one world-space light onto the local terrain axes of each hole.
    const origin=view?.world?.(0,0),east=view?.world?.(1,0);
    const eastX=east?east.x-origin.x:1,eastZ=east?east.z-origin.z:0;
    const lightX=.84*eastX+.54*eastZ,lightZ=.54*eastX-.84*eastZ;
    function lightTerrain(vertices){
        for(let i=0;i<vertices.length;i+=6){
            const x=vertices[i],z=vertices[i+2],key=x+':'+z;
            let shade=lightSamples.get(key);
            if(shade===undefined){
                const riseX=(ground(x+sample,z)-ground(x-sample,z))/(2*sample);
                const riseZ=(ground(x,z+sample)-ground(x,z-sample))/(2*sample);
                const facing=(riseX*lightX+riseZ*lightZ)/Math.hypot(1,riseX,riseZ);
                // Give shallow grades more contrast while keeping bunker faces soft.
                shade=1+.25*Math.tanh(facing*11);
                lightSamples.set(key,shade);
            }
            vertices[i+3]=shade;
            vertices[i+4]=shade;
            vertices[i+5]=shade;
        }
        return vertices;
    }
    function pineCrown(x,y,z,h,color){
        for(let tier=0;tier<4;tier++){
            const radius=h*(.235-tier*.045),base=y+h*(.29+tier*.15),tip=base+h*.34;
            for(let side=0;side<8;side++){
                const a=side*Math.PI/4,b=(side+1)*Math.PI/4;
                triangle(scenery,[x+radius*Math.cos(a),base,z+radius*Math.sin(a)],
                    [x+radius*Math.cos(b),base,z+radius*Math.sin(b)],
                    [x,tip,z],color.map(c=>c*(.89+.13*Math.cos(a))));
            }
        }
    }
    const sceneryTrees=sceneryLayout?.trees??[];
    for(const tree of view?.backdropTrees?.length?[...sceneryTrees,...view.backdropTrees]:sceneryTrees){
        const profile=treeProfiles[tree.profile];
        const y=(tree.backdrop?renderGround:sceneryGround)(tree.x,tree.z),h=tree.height;
        if(profile){
            const {x,z}=tree,scale=tree.visualScale??1,size=h*scale;
            const width=.38*(tree.profile==='oak'||tree.profile==='sycamore'?1.4:scale);
            const tint=tree.tint??1,leaf=profile.leaf.map(channel=>channel*tint);
            const slices=tree.backdrop?6:8,rings=tree.backdrop?4:5;
            box(scenery,x,y,z,width,size*profile.trunk,width,profile.bark);
            if(profile.conifer){
                pineCrown(x,y,z,size,leaf);
                continue;
            }
            const [rx,ry,rz]=profile.crown.map(value=>value*size);
            const center=y+profile.center*size;
            sphere(scenery,x,center,z,rx,ry,rz,leaf,slices,rings);
            if(profile.lobe){
                const [dx,dy,dz]=profile.lobe.map(value=>value*size);
                sphere(scenery,x+dx,center+dy,z+dz,rx*.72,ry*.74,rz*.72,
                    leaf.map(channel=>channel*1.06),slices,rings);
            }
            continue;
        }
        box(scenery,tree.x,y,tree.z,.38,h*.55,.38,[.31,.24,.15]);
        if(tree.conifer){
            pineCrown(tree.x,y,tree.z,h,tree.color??[.25,.39,.22]);
        }else if(tree.color){
            sphere(scenery,tree.x,y+h*.69,tree.z,h*.29,h*.39,h*.27,tree.color,8,5);
            sphere(scenery,tree.x-h*.12,y+h*.74,tree.z+h*.09,h*.22,h*.27,h*.21,
                tree.color.map(channel=>channel*1.06),7,4);
        }else sphere(scenery,tree.x,y+h*.69,tree.z,h*.28,h*.4,h*.26,[.31,.46,.25]);
    }
    for(const building of sceneryLayout?.buildings??[]){
        const y=sceneryGround(building.x,building.z),{x,z,width,height,depth}=building;
        box(scenery,x,y,z,width,height,depth,[.55,.51,.42]);
        const base=y+height;
        const corners=[[x-width/2,base,z-depth/2],[x+width/2,base,z-depth/2],
            [x+width/2,base,z+depth/2],[x-width/2,base,z+depth/2]];
        const left=[x-width/2,base+height*.36,z],right=[x+width/2,base+height*.36,z];
        quad(scenery,corners[0],corners[1],right,left,[.31,.32,.29]);
        quad(scenery,left,right,corners[2],corners[3],[.39,.39,.34]);
    }
    // Dry fescue blades are decorative. The underlying grass island still
    // plays as rough, with no obstruction or extra penalty.
    for(const [i,{x,z,height,radius,color=[.69,.59,.36]}] of (sceneryLayout?.fescue??[]).entries()){
        for(let blade=0;blade<6;blade++){
            const angle=i*2.399+blade*2.399,dx=Math.cos(angle),dz=Math.sin(angle);
            const spread=radius*(.21+.13*blade),px=x+dx*spread,pz=z+dz*spread;
            const py=sceneryGround(px,pz)-.025,bend=radius*(.5+.1*blade),width=.105*radius;
            const tip=height*(.68+.064*blade),tone=.88+.052*((i+blade)%5);
            triangle(scenery,[px-dz*width,py,pz+dx*width],[px+dz*width,py,pz-dx*width],
                [px+dx*bend,py+tip,pz+dz*bend],color.map(value=>value*tone));
        }
    }
    // Drain outlets are scenery only. Draw the mouth against the turf bank,
    // without adding a penalty area or an invisible collision surface.
    for(const {x,z,heading,radius:r} of sceneryLayout?.culverts??[]){
        const f=[Math.cos(heading),Math.sin(heading)],right=[-f[1],f[0]];
        const y=sceneryGround(x,z)+r+.035;
        const rimPoint=(angle,radius,face)=>{
            const across=Math.cos(angle)*radius;
            return [x+right[0]*across+f[0]*face,y+Math.sin(angle)*radius,z+right[1]*across+f[1]*face];
        };
        const center=[x-f[0]*.026,y,z-f[1]*.026],rim=[.46,.47,.43],shade=[.058,.066,.053];
        for(let i=0;i<12;i++){
            const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
            const frontA=rimPoint(a,r+.045,.04),frontB=rimPoint(b,r+.045,.04);
            const innerA=rimPoint(a,r,.025),innerB=rimPoint(b,r,.025);
            const backA=rimPoint(a,r*.96,-.025),backB=rimPoint(b,r*.96,-.025);
            quad(scenery,frontA,frontB,innerB,innerA,rim);
            quad(scenery,innerA,innerB,backB,backA,[.19,.21,.16]);
            triangle(scenery,backA,backB,center,shade);
        }
    }
    for(const stake of course.boundaryStakes??[])box(scenery,stake.x,course.ground(stake.x,stake.z),stake.z,.1,.7,.1,[.94,.94,.84]);
    const customBuffers=custom?.map(mesh=>({buffer:upload(mesh.kind===1?lightTerrain(mesh.vertices):mesh.vertices),kind:mesh.kind}));
    const decoration=course.decorate?.({box,quad,disk,ellipsoid:sphere});
    const features=decoration&&upload(decoration.solid), net=decoration&&upload(decoration.mesh);
    const highlights=decoration?.highlights&&new Map(
        [...decoration.highlights].map(([key,vertices])=>[key,upload(vertices)])
    );
    let water,wallBank,wallShore;
    if(view?.waterLayers?.length){
        const surface=[],shore=[];
        for(const {course:pond,transform:{a,b,x,z}} of view.waterLayers){
            const box=pond.waterBounds??pond.bounds;
            const plane=(mesh,y)=>{
                const point=(u,v)=>[a*u-b*v+x,y,b*u+a*v+z];
                quad(mesh,point(box.minX,box.minZ),point(box.maxX,box.minZ),
                    point(box.maxX,box.maxZ),point(box.minX,box.maxZ),[1,1,1]);
            };
            plane(surface,pond.waterHeight);
            // A fully raised shoreline can back the masked water with a
            // second plane. No sky slivers through its coarse terrain tiles.
            if(pond.waterBacking)plane(shore,pond.waterHeight-.035);
        }
        water=upload(surface);
        if(wallSeam){
            const bank=[];
            for(const corners of wallSeam.bank)quad(bank,...corners,[.97,.97,.97]);
            for(const corners of wallSeam.shore)quad(shore,...corners,[1,1,1]);
            wallBank=upload(bank);
        }
        if(shore.length)wallShore=upload(shore);
        const visibleShore=view.visibleShore??view.wall;
        for(let i=1;i<visibleShore.length;i++){
            const p=visibleShore[i-1],q=visibleShore[i];
            for(let layer=0;layer<5;layer++){
                const level=(pt,t)=>[pt.x,course.waterHeight+(pt.top-course.waterHeight)*t/5,pt.z];
                const tone=.30+.075*((i*7+layer*11)%5)/4;
                quad(scenery,level(p,layer),level(q,layer),level(q,layer+1),level(p,layer+1),[tone+.055,tone+.025,tone]);
            }
        }
    }
    const tiles=terrainField&&Array.from(meshTerrain(terrainField,wallSeam?.cuts),({vertices,indices,repaired,center,radius})=>{
        const handle=upload(vertices).handle,elements=gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
        return {handle,elements,count:indices.length,repair:repaired.length?upload(repaired):null,center,radius};
    });
    const flagBases=view?.flags.map(flag=>({...flag,y:course.ground(flag.x,flag.z)}));
    const groundBuffer=!tiles&&!customBuffers&&upload(lightTerrain(terrain));
    const sceneryBuffer=upload(scenery),mobile=gl.createBuffer();
    const skyBuffer=upload([-1,-1,0,0,0,0, 3,-1,0,0,0,0, -1,3,0,0,0,0]);
    lightSamples.clear();
    const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
    const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const normalize=a=>{const n=Math.hypot(...a);return a.map(v=>v/n);};
    let camera;
    function draw(buffer,kind){
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer.handle);
        for(let i=0;i<2;i++){
            gl.enableVertexAttribArray(attributes[i]);gl.vertexAttribPointer(attributes[i],3,gl.FLOAT,false,24,i*12);
        }
        gl.uniform1f(uniforms.kind,kind);
        if(buffer.elements){
            gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer.elements);
            gl.drawElements(gl.TRIANGLES,buffer.count,gl.UNSIGNED_SHORT,0);
        }else gl.drawArrays(gl.TRIANGLES,buffer.first??0,buffer.count);
    }
    function frame({eye,target,lens=1,ball,pin,aim,trail=[],orangeTrail=false,greenGrid=false,gridRegion,time=0,flying=false,readOpacity=null,selectedTarget=null,drone=false,overviewFar=0,overviewCenter,overviewRadius,puttingView=false}){
        const ratio=Math.min(devicePixelRatio||1,1.5);
        const width=Math.max(1,Math.round(canvas.clientWidth*ratio)),height=Math.max(1,Math.round(canvas.clientHeight*ratio));
        if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
        const forward=normalize(target.map((n,i)=>n-eye[i])),right=normalize(cross(forward,[0,1,0])),up=cross(right,forward);
        camera={eye,forward,right,up,lens:1.72*lens,ratio:width/height,far:overviewFar||(drone?1800:700)};
        gl.viewport(0,0,width,height);
        for(const name of ['eye','forward','right','up'])gl.uniform3fv(uniforms[name],camera[name]);
        gl.uniform1f(uniforms.ratio,camera.ratio);
        gl.uniform1f(uniforms.lens,camera.lens);
        gl.uniform1f(uniforms.droneView,Number(drone||Boolean(overviewFar)));
        gl.uniform1f(uniforms.courseOverview,Number(Boolean(overviewFar)));
        if(overviewFar)gl.uniform3f(uniforms.overviewCircle,...overviewCenter,overviewRadius);
        gl.uniform1f(uniforms.depthScale,overviewFar?1+.14/overviewFar:drone?1.00007:view?1.0002:1.0003);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        draw(skyBuffer,5);
        gl.enable(gl.DEPTH_TEST);
        if(tiles){for(const tile of tiles)if(terrainVisible(tile,camera)){
            draw(tile,1);
            if(tile.repair)draw(tile.repair,1);
        }}
        else if(customBuffers){for(const item of customBuffers)draw(item.buffer,item.kind);}
        else draw(groundBuffer,1);
        if(water)draw(water,2);
        if(wallShore)draw(wallShore,3);
        if(wallBank)draw(wallBank,4);
        draw(sceneryBuffer,0);
        if(overviewFar)return;
        if(flagBases?.length){
            const flags=[];
            for(const flag of flagBases){
                visuals.post(flags,flag.x,flag.z,flag.y,1.95,.026,[.91,.92,.82]);
                visuals.pennant(flags,flag.x,flag.z,flag.y,right,{width:.78,bottom:1.40});
            }
            gl.bindBuffer(gl.ARRAY_BUFFER,mobile);
            gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(flags),gl.DYNAMIC_DRAW);
            draw({handle:mobile,count:flags.length/6},0);
        }
        if(features)draw(features,0);
        const highlight=highlights?.get(selectedTarget);
        if(highlight)draw(highlight,0);
        if(net){
            gl.enable(gl.BLEND);gl.depthMask(false);gl.uniform1f(uniforms.opacity,.105);
            draw(net,0);
            gl.uniform1f(uniforms.opacity,1);gl.depthMask(true);gl.disable(gl.BLEND);
        }
        const visibleBall=ballPosition(ball);
        let aimOpacity=1;
        if(puttingView&&aim?.near&&pin){
            const cup={...pin,y:course.ground(pin.x,pin.z)+.013};
            const rim={...cup,x:cup.x+right[0]*cupRadius*1.18,z:cup.z+right[2]*cupRadius*1.18};
            aimOpacity=puttingTargetOpacity(project({...aim,y:aim.y+.06}),project(cup),project(rim),
                Math.hypot(aim.x-pin.x,aim.z-pin.z));
        }
        visuals.drawFrame({pin,ball:visibleBall,aim,trail,orangeTrail,flying,right,
            ballGround:visibleBall===ball?undefined:terrainField.height,
            gridTick:greenGrid?Math.floor(time/50):null,readOpacity,gridRegion,puttingView,aimOpacity});
        return aimOpacity;
    }
    function project(point){
        if(!camera)return null;
        const d=[point.x-camera.eye[0],point.y-camera.eye[1],point.z-camera.eye[2]];
        const depth=dot(d,camera.forward);if(depth<=.1)return null;
        return {x:(.5+camera.lens*.5*dot(d,camera.right)/depth/camera.ratio)*canvas.clientWidth,
            y:(.5-camera.lens*.5*dot(d,camera.up)/depth)*canvas.clientHeight};
    }
    function projectVisible(point){
        const projected=project(point);
        return projected&&!terrainBlocksCue(camera.eye,point,course.ground)?projected:null;
    }
    return {frame,project,projectVisible,ballPosition,setWeather};
}
