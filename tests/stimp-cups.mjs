import assert from 'node:assert/strict';
import {advance, groundGradient, strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse, makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const foot = .3048;
const headings = Array.from({length: 16}, (_, index) => index * Math.PI / 8);
const sample = (point, heading, distance) => ({
    x: point.x + distance * Math.cos(heading),
    z: point.z + distance * Math.sin(heading),
});
const power = ((1.83 - .16) / (5 - .16)) ** (1 / 1.12);
const presets = [.8, 1, 1.24];

// Each probe is directed at the cup at the same launch pace, with cup capture
// disabled so a miss measures the green rather than the cup collision.
for (const [hole, [aerialX, aerialZ], maxCupGrade, leaveLimits] of [
    [1, [252, 49], .021, [3.3, 4.1, 6.2]],
    [2, [238, 569], .017, [2.9, 2.7, 4.2]],
    [9, [114, 468], .023, [4.1, 4.3, 6.5]],
]) {
    const course = createConnectedCourse(hole);
    const pin = course.pins.find(({id}) => id === 'center');
    assert.equal(course.surface(pin.x, pin.z), 'green', `Hole ${hole} cup lie`);
    const {world} = makeConnectedView(course);
    const aerial = world(course.greenAnchor.x, course.greenAnchor.z);
    assert.ok(Math.hypot(aerial.x - aerialX * .955, aerial.z - aerialZ * .955) < 1e-8,
        `Hole ${hole} remains registered to the aerial`);

    const worst = presets.map(() => 0);
    for (const heading of headings) {
        for (const feet of [0, 1, 2, 3]) {
            const {x,z} = sample(pin, heading, feet * foot);
            assert.equal(course.surface(x, z), 'green');
            const gradient = groundGradient(course.ground, x, z);
            assert.ok(Math.hypot(gradient.x, gradient.z) <= maxCupGrade,
                `Hole ${hole} grade within ${feet} ft of the cup`);
        }
        const start = sample(pin, heading, -10 * foot);
        assert.equal(course.surface(start.x, start.z), 'green', `Hole ${hole} has green 10 ft around the cup`);
        for (const [index, greenSpeed] of presets.entries()) {
            const ball = strike(start, course.ground, 'Putter', power, heading, 'green');
            for (let step = 0; step < 240 * 20 && ball.mode === 'roll'; step++) {
                advance(ball, course, {pin: null, greenSpeed});
            }
            assert.equal(ball.mode, 'rest');
            assert.equal(course.surface(ball.x, ball.z), 'green');
            worst[index] = Math.max(worst[index], Math.hypot(ball.x - pin.x, ball.z - pin.z) / foot);
        }
    }
    for (const [index, distance] of worst.entries()) {
        assert.ok(distance <= leaveLimits[index], `Hole ${hole}, Stimp ${9 + index}, worst leave ${distance.toFixed(2)} ft`);
    }
    console.log(`Hole ${hole} worst leave at Stimp 9 / 10 / 11: ${worst.map(value => value.toFixed(2)).join(' / ')} ft`);
}
