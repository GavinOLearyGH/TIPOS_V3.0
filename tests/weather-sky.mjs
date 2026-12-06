import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {skyAppearance,skyTexture,skyTextureSize} from '../daily-challenge/core/sky.mjs';

const sky=kind=>skyAppearance({sky:kind});
const [clear,partly,overcast,rain,snow,fog]=['clear','partly cloudy','overcast','rain','snow','fog'].map(sky);
assert.equal(clear.cloudShape[2],0);
assert.equal(fog.cloudShape[2],0,'Fog obscures distant features without putting distinct clouds overhead');
assert(fog.hazeDepth[0]<clear.hazeDepth[0]&&fog.hazeDepth[2]>clear.hazeDepth[2]);
assert.deepEqual(partly.hazeDepth,clear.hazeDepth,'Other weather preserves the existing depth treatment');
assert(partly.cloudShape[0]>overcast.cloudShape[0]);
assert(partly.cloudShape[1]>overcast.cloudShape[1]);
assert(partly.cloudColor[0]>overcast.cloudColor[0]&&rain.cloudColor[0]<overcast.cloudColor[0]);
assert(snow.cloudColor[0]>overcast.cloudColor[0]&&rain.daylight<overcast.daylight);
assert.deepEqual(skyAppearance(),skyAppearance({sky:'unknown'}));
assert.deepEqual(skyAppearance({sky:'partly cloudy',day:'2026-12-06',mph:0}).offset,
    skyAppearance({sky:'partly cloudy',day:'2026-12-06',mph:15}).offset);
assert.notDeepEqual(skyAppearance({day:'2026-12-06'}).offset,skyAppearance({day:'2026-12-07'}).offset);

const texture=skyTexture(),size=skyTextureSize;
assert(texture instanceof Uint8Array);
assert.equal(texture.length,size*size*2);
assert.equal(texture,skyTexture(),'One cached texture for all weather profiles');
assert(texture.filter((value,i)=>i%2===0&&value<110).length>size*size*.15,'Blue gaps in a broken cloud layer');
assert(texture.filter((value,i)=>i%2===0&&value>153).length>size*size*.15,'Bright patches in a broken cloud layer');
for(let i=0;i<size;i++){
    for(const channel of [0,1]){
        const at=(x,y)=>texture[(y*size+x)*2+channel];
        assert(Math.abs(at(0,i)-at(size-1,i))<14,'A tileable X seam matches neighboring texels');
        assert(Math.abs(at(i,0)-at(i,size-1))<14,'A tileable Y seam matches neighboring texels');
    }
}

const renderer=await readFile(new URL('../daily-challenge/core/renderer.mjs',import.meta.url),'utf8');
assert.match(renderer,/mat2\(skyHeading\.x,skyHeading\.y,-skyHeading\.y,skyHeading\.x\)\*ray\.xz/);
assert.match(renderer,/if\(courseOverview>\.5\)\{\s*vec2 at=[^;]+;\s*gl_FragColor=vec4\(overviewGround\(at\),1\.\);\s*return;/);
assert.match(renderer,/gl\.uniform1i\(uniforms\.skyNoise,1\);\s*gl\.activeTexture\(gl\.TEXTURE0\);/);
console.log('Six weather profiles, stable dated clouds, tile seams, world-space projection, and drone fallback passed.');
