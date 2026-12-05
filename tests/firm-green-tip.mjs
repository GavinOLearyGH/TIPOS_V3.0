import assert from 'node:assert/strict';
import '../daily-challenge/core/round.mjs';
import {caddieMessage} from '../daily-challenge/course/caddie.mjs';

const course={number:6,surface:()=> 'tee'};
const shot={ball:{x:0,z:0},pin:{x:170*.9144,z:0},club:'4 Hybrid',firmness:1};
assert.equal(caddieMessage(course,shot),'Firm green · Expect more bounce');
assert.equal(caddieMessage(course,{...shot,club:'4 Iron'}),'Firm green · Leave room for roll');
assert.equal(caddieMessage(course,{...shot,firmness:0}),'');
assert.equal(caddieMessage(course,{...shot,pin:{x:225*.9144,z:0}}),'');
console.log('Short firm-green tips retain the bounce, roll and range distinctions.');
