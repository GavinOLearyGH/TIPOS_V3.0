import assert from 'node:assert/strict';
import {advance, estimatePutt, greenSpeedLabel, greenStimp, groundGradient, strike} from '../daily-challenge/core/physics.mjs';
import {createConnectedCourse, makeConnectedView} from '../daily-challenge/course/connected-view.mjs';

const foot = .3048;
const headings = Array.from({length: 16}, (_, index) => index * Math.PI / 8);
const sample = (point, heading, distance) => ({
    x: point.x + distance * Math.cos(heading),
    z: point.z + distance * Math.sin(heading),
});
const powerFor = speed => ((speed - .16) / (5 - .16)) ** (1 / 1.12);
const power = powerFor(1.83);
const presets = [[.8, 9, 'Slow'], [1, 11, 'Medium'], [1.24, 13, 'Fast']];
const flat = {
    ground: () => 0, surface: () => 'green',
    bounds: {minX: -20, maxX: 20, minZ: -20, maxZ: 20}
};

function settle(course, ball, greenSpeed) {
    for (let step = 0; step < 240 * 20 && ball.mode === 'roll'; step++) {
        advance(ball, course, {pin: null, greenSpeed});
    }
    assert.equal(ball.mode, 'rest');
}

for (const [speed, stimp, label] of [...presets, [.9, 10, 'Slow'], [1.1, 12, 'Medium'], [1.34, 14, 'Fast']]) {
    assert.equal(greenSpeedLabel(String(speed)), `Stimp ${stimp} · ${label}`);
    const ball = strike({x: 0, z: 0}, flat.ground, 'Putter', power, 0, 'green');
    settle(flat, ball, speed);
    assert.ok(Math.abs(ball.x / foot - stimp) < .04);
    assert.ok(Math.abs(estimatePutt(power, speed) - ball.x) < .012);
}

// Each probe is directed at the cup at the same launch pace, with cup capture
// disabled so a miss measures the green rather than the cup collision.
for (const [hole, [aerialX, aerialZ], maxCupGrade, leaveLimits] of [
    [1, [252, 49], .021, [3.3, 6.2]],
    [2, [238, 569], .017, [2.9, 4.2, 8]],
    [9, [114, 468], .023, [4.1, 6.5]],
]) {
    const course = createConnectedCourse(hole);
    const pin = course.pins.find(({id}) => id === 'center');
    assert.equal(course.surface(pin.x, pin.z), 'green', `Hole ${hole} cup lie`);
    const {world} = makeConnectedView(course);
    const aerial = world(course.greenAnchor.x, course.greenAnchor.z);
    assert.ok(Math.hypot(aerial.x - aerialX * .955, aerial.z - aerialZ * .955) < 1e-8,
        `Hole ${hole} remains registered to the aerial`);

    const worst = leaveLimits.map(() => 0);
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
        for (const [index, [greenSpeed]] of presets.slice(0, leaveLimits.length).entries()) {
            const ball = strike(start, course.ground, 'Putter', power, heading, 'green');
            settle(course, ball, greenSpeed);
            assert.equal(course.surface(ball.x, ball.z), 'green');
            worst[index] = Math.max(worst[index], Math.hypot(ball.x - pin.x, ball.z - pin.z) / foot);
        }
    }
    for (const [index, distance] of worst.entries()) {
        assert.ok(distance <= leaveLimits[index], `Hole ${hole}, Stimp ${presets[index][1]}, worst leave ${distance.toFixed(2)} ft`);
    }
    console.log(`Hole ${hole} worst leave at Stimp ${presets.slice(0, worst.length).map(([, stimp]) => stimp).join(' / ')}: ${worst.map(value => value.toFixed(2)).join(' / ')} ft`);
}

// At each default cup, aim down the local fall line from three feet and
// choose pace using the height change to a point one foot beyond the hole.
for (let hole = 1; hole <= 9; hole++) {
    const course = createConnectedCourse(hole);
    const pin = course.pins.find(({id}) => id === 'center' || id === 'middle') ?? course.pins[0];
    const gradient = groundGradient(course.ground, pin.x, pin.z);
    const downhill = Math.atan2(-gradient.z, -gradient.x);
    const start = sample(pin, downhill, -3 * foot);
    const target = sample(pin, downhill, foot);
    const rise = course.ground(target.x, target.z) - course.ground(start.x, start.z);
    const speed = 1.24;
    const brake = 1.83 ** 2 / (2 * foot * greenStimp(speed));
    const launch = Math.sqrt(2 * (brake * 4 * foot + 7 * rise));
    assert.ok(launch >= .16, `Hole ${hole} can be paced at Stimp 13`);
    const ball = strike(start, course.ground, 'Putter', powerFor(launch), downhill, 'green');
    settle(course, ball, speed);
    assert.equal(course.surface(ball.x, ball.z), 'green');
    assert.ok(Math.hypot(ball.x - pin.x, ball.z - pin.z) <= 1.25 * foot,
        `Hole ${hole} three-foot downhill leave at Stimp 13`);
}
console.log('Stimp 9–14 flat calibration and Stimp 13 short downhill checks passed.');
