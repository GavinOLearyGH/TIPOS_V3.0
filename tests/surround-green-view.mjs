import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createConnectedCourse, makeConnectedView} from '../daily-challenge/course/connected-view.mjs';
import {createCrossCountryGame, crossCountrySelection, openPlayTarget} from '../daily-challenge/course/cross-country.mjs';
import {puttingGreenCamera} from '../daily-challenge/course/flyover.mjs';
import {puttingRead} from '../daily-challenge/course/putting-read.mjs';

function findSurround(course, target) {
    const bounds = target.gridRegion.bounds;
    for (let x = bounds.minX - 4; x <= bounds.maxX + 4; x += 1) {
        for (let z = bounds.minZ - 4; z <= bounds.maxZ + 4; z += 1) {
            if (course.surface(x, z) === 'surround' && target.canRead({x, z})) return {x, z};
        }
    }
    assert.fail(`No readable surround for hole ${target.number}`);
}

const course = createConnectedCourse(1);
const view = makeConnectedView(course);
for (let number = 1; number <= 9; number++) {
    const hole = createConnectedCourse(number);
    const holeView = makeConnectedView(hole);
    const regularTarget = openPlayTarget(hole, holeView, number);
    assert.ok(regularTarget.canRead(regularTarget.pin));
    assert.ok(!regularTarget.canRead(hole.tees[0]));
    const fringe = findSurround(hole, regularTarget);
    assert.ok(!regularTarget.onGreen(fringe));
    for (const lie of ['fairway', 'rough', 'sand']) {
        assert.ok(openPlayTarget({...hole, surface: () => lie}, holeView, number).canRead(fringe));
    }

    const openPlay = openPlayTarget(course, view, number);
    assert.ok(openPlay.canRead(openPlay.pin));
    assert.ok(!openPlay.onGreen(findSurround(course, openPlay)));

}

const selection = crossCountrySelection(1, '1896', 2);
const crossCountry = createCrossCountryGame(selection);
const destination = openPlayTarget(crossCountry.course, crossCountry.view, 2);
assert.ok(destination.canRead(findSurround(crossCountry.course, destination)));
assert.ok(!destination.canRead(selection.tee));

// Use a square with known edges to check the exact radius and diagonal distance.
const square = {...course, shapes: {...course.shapes, green: 'M 0 0 L 10 0 L 10 10 L 0 10 Z'},
    plan: {...course.plan, metresPerUnit: 1}};
const target = openPlayTarget(square, {layers: [{course: square, transform: {a: 1, b: 0, x: 0, z: 0}}]}, 1);
assert.ok(target.canRead({x: -10 * .9144, z: 5}, 10));
assert.ok(!target.canRead({x: -10.01 * .9144, z: 5}, 10));
assert.ok(target.canRead({x: -10.01 * .9144, z: 5}));
assert.ok(!target.canRead({x: -7, z: -7}, 10));
assert.ok(target.canRead({x: -20 * .9144, z: 5}));
assert.ok(!target.canRead({x: -20.01 * .9144, z: 5}));
assert.ok(target.canRead({x: 5, z: 10 + 19.99 * .9144}));
assert.ok(!target.canRead({x: 5, z: 10 + 20.01 * .9144}));
assert.ok(!target.canRead({x: -14, z: -14}));

const ball = {x: -3, z: 0};
const pin = {x: 0, z: 0};
const ground = (x, z) => x * .02 + z * .01;
const putt = puttingRead(ball, pin, ground);
const onGreen = ({x}) => x >= -2;
const chip = puttingRead(ball, pin, ground, onGreen);
assert.equal(putt.slopes.length, 3);
assert.equal(chip.slopes.length, 3);
assert.equal(chip.slopes[0].label, 'Green entry');
assert.ok(chip.slopes.every(({at, degrees, downhill}) => onGreen(at) && degrees === '1.3' && downhill));
assert.equal(chip.summary, putt.summary);
for (const aspect of [.5, 1.5]) {
    const close = puttingGreenCamera(ball, pin, ground, aspect, 0);
    const wide = puttingGreenCamera({x: -23, z: 0}, pin, ground, aspect, 0);
    assert.ok(wide.eye[1] > close.eye[1], 'The camera widens as the shot gets longer');
}
const player = await readFile(new URL('../daily-challenge/course/play.html', import.meta.url), 'utf8');
assert.doesNotMatch(player, /ball-to-cup|putt-reference|id="green-grid"/i);
console.log('Green View supports lies within 20 yards of the target green edge across all nine holes and Cross Country; shot views contain no reference line.');
