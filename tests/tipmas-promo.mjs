import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tipmasPromoState} from '../daily-challenge/daily/tipmas-promo.mjs';

const html=await readFile(new URL('../daily-challenge/index.html',import.meta.url),'utf8');
const [,openDate,closeDate]=html.match(/data-opens="([^"]+)" data-closes="([^"]+)"/);
const opens=Date.parse(openDate),closes=Date.parse(closeDate);
const at=now=>tipmasPromoState(now,opens,closes);
const hour=3_600_000,day=24*hour,minute=60_000;

assert.equal(opens,Date.UTC(2026,11,25,5));
assert.equal(closes,Date.UTC(2027,0,6,5));
assert.deepEqual(at(opens-2*day-25),{eyebrow:'Coming Soon',caption:'Opens in 3 days',button:'View TIPmas',wait:25});
assert.equal(at(opens-day).caption,'Opens in 24h');
assert.equal(at(opens-3*hour-7*minute).caption,'Opens in 3h 7m');
assert.equal(at(opens-2*minute).caption,'Opens in 2m');
assert.equal(at(opens-minute).caption,'Opens in under a minute');
assert.equal(at(opens-1).wait,1);
assert.deepEqual(at(opens),{eyebrow:'Special Event',caption:'Now open',button:'Play TIPmas',wait:day});
assert.equal(at(closes-1).wait,1);
assert.deepEqual(at(closes),{eyebrow:'TIPmas',caption:'Event ended',button:'View TIPmas',wait:null});
assert.equal(tipmasPromoState(0,NaN,closes),null);
console.log('TIPmas countdown follows the Eastern opening and closing times.');
