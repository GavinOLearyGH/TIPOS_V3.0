import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {tipmasSchedule,buildNotice,noticeDefaults,noticeState,safeNoticeURL} from '../daily-challenge/daily/home-notice-model.mjs';
import {tipmasPromoState} from '../daily-challenge/daily/tipmas-promo.mjs';

const html=await readFile(new URL('../daily-challenge/index.html',import.meta.url),'utf8');
assert.match(html,/<div id="homepage-notice-slot" hidden>/);
assert.doesNotMatch(html,/<section class="tipmas-promo"/);
const {opens,closes}=tipmasSchedule;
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

const base='https://gavinolearygh.github.io/TIPOS_V3.0/daily-challenge/';
const notice=buildNotice({...noticeDefaults(),showFrom:'2026-12-24T15:00'}, {base});
assert.equal(notice.start,Date.UTC(2026,11,24,20));
assert.equal(notice.schedule.opens,opens);
assert.equal(noticeState(notice,notice.start-1),'Scheduled');
assert.equal(noticeState(notice,notice.start),'Showing');
assert.equal(noticeState(notice,notice.end),'Expired');
assert.equal(safeNoticeURL('javascript:alert(1)',base),'');
assert.throws(()=>buildNotice({...noticeDefaults(),showFrom:'2027-01-06T00:00'}, {base}),/Hide at/);
