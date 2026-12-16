import {createCourse} from '../core/course.mjs';
import {sawgrass17} from './holes/sawgrass-17.mjs?v=2';
import {cypressPoint16} from './holes/cypress-point-16.mjs?v=3';

import {royalPortrush16} from './holes/royal-portrush-16.mjs?v=2';

import {northBerwick15} from './holes/north-berwick-15.mjs?v=3';

import {lahinch5} from './holes/lahinch-5.mjs?v=2';

import {augustaNational12} from './holes/augusta-national-12.mjs?v=3';

import {tpcScottsdale16} from './holes/tpc-scottsdale-16.mjs?v=2';

import {royalTroon8} from './holes/royal-troon-8.mjs?v=2';

import {royalMelbourneWest5} from './holes/royal-melbourne-west-5.mjs?v=2';

import {merionEast13} from './holes/merion-east-13.mjs?v=2';

import {riviera6} from './holes/riviera-6.mjs?v=3';

import {pebbleBeach7} from './holes/pebble-beach-7.mjs?v=30-riviera';

const entries=new Map([sawgrass17,cypressPoint16,royalPortrush16,northBerwick15,lahinch5,augustaNational12,tpcScottsdale16,royalTroon8,royalMelbourneWest5,merionEast13,riviera6,pebbleBeach7].map(hole=>[hole.id,hole]));
export function standaloneHole(id){return entries.get(id);}
export function standaloneCourse(id){
    const definition=standaloneHole(id);
    if(!definition)throw Error('This catalog hole is not available.');
    return createCourse(definition);
}
export function standaloneView(course){
    const {bounds,ground,scenery}=course,layers=[{course,foreground:true,transform:{a:1,b:0,x:0,z:0}}];
    return {bounds,detailBounds:course.renderDetailBounds,ground:course.renderGround??ground,layers,scenery,flags:[],wall:[],visibleShore:course.wallSegments,waterLayers:layers,
        overview:{bounds,landmarks:[]}};
}
