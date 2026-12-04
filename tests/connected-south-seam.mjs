import assert from 'node:assert/strict';
import {createConnectedCourse, makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
import {flyoverPath} from '../daily-challenge/course/flyover.mjs';
import {containsPoint, geometryPath} from '../daily-challenge/core/geometry.mjs';

const course = n => createConnectedCourse(n);
const view = n => makeConnectedView(course(n));
const toLayer = ({a,b,x,z}, p) => ({x:x+a*p.x-b*p.z,z:z+b*p.x+a*p.z});
const fromLayer = ({a,b,x,z}, p) => {
    const det = a*a+b*b;
    return {x:(a*(p.x-x)+b*(p.z-z))/det,z:(-b*(p.x-x)+a*(p.z-z))/det};
};
function footprint(context, number, kind) {
    const layer = view(context).layers.find(row => row.course.number === number);
    const {transform,course: source} = layer;
    const unit = source.plan.metresPerUnit;
    const rings = geometryPath(source.shapes[kind]);
    return {
        points:rings.flat().map(([x,z]) => toLayer(transform,{x:x*unit,z:z*unit})),
        contains(p) {
            const q = fromLayer(transform, p);
            return containsPoint(rings, q.x/unit, q.z/unit);
        }
    };
}

for (const kind of ['green','surround','sand']) for (const target of ['tee','fairway']) {
    const neighbor = footprint(4,17,kind), corridor = footprint(4,4,target);
    assert(!neighbor.points.some(p => corridor.contains(p)) &&
        !corridor.points.some(p => neighbor.contains(p)), `17 ${kind} stays outside 4 ${target}`);
}
for (const tee of course(4).tees) {
    const path = flyoverPath(course(4),tee), green = footprint(4,17,'green');
    for (let at=0; at<=path.length; at+=1) assert(!green.contains(path.at(at)), 'Hole 4 flyover bypasses 17');
}

for (const context of [4,17,18]) for (const n of [4,11,16,17,18]) {
    const layer = view(context).layers.find(row => row.course.number === n);
    for (const p of [course(n).tees[0],course(n).pins[0]]) {
        const rendered = toLayer(layer.transform,p);
        const actual = view(n).world(p.x,p.z), mapped = view(context).world(rendered.x,rendered.z);
        assert(Math.hypot(actual.x-mapped.x,actual.z-mapped.z) < 1e-8, 'Drawn and playable placement agree');
    }
}
for (let n=1; n<=18; n++) {
    const c = course(n), pin = c.pins[0];
    for (const tee of c.tees) {
        assert.equal(c.surface(tee.x,tee.z),'tee',`Hole ${n} ${tee.id} is on its tee`);
        assert(!c.isOutOfBounds(tee.x,tee.z),`Hole ${n} ${tee.id} is in bounds`);
    }
    assert.equal(c.surface(pin.x,pin.z),'green',`Hole ${n} cup is on the green`);
    assert(!c.isOutOfBounds(pin.x,pin.z),`Hole ${n} cup is in bounds`);
}
for (const n of [16,17]) {
    const pin = course(n).pins[0], tee = course(n+1).tees[0];
    const a = view(n).world(pin.x,pin.z), b = view(n+1).world(tee.x,tee.z);
    assert(Math.hypot(b.x-a.x,b.z-a.z)<75*.9144,`Hole ${n} transitions to the next tee`);
}
const c17 = course(17), tee = c17.tees[0], pin = c17.pins[0];
assert(Math.abs(Math.hypot(tee.x-pin.x,tee.z-pin.z)/.9144-395)<1e-6);
console.log('South seam: independent corridors, correct flyover, coherent visual/physics transforms, and in-bounds tees.');
