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
    assert.ok(!openPlayTarget({...hole, surface: () => 'sand'}, holeView, number).canRead(fringe));

    const openPlay = openPlayTarget(course, view, number);
    assert.ok(openPlay.canRead(openPlay.pin));
    assert.ok(!openPlay.onGreen(findSurround(course, openPlay)));
    if (number !== 1) assert.ok(!openPlay.canRead(course.pins[0]));
}

const selection = crossCountrySelection(1, '1896', 2);
const crossCountry = createCrossCountryGame(selection);
const destination = openPlayTarget(crossCountry.course, crossCountry.view, 2);
assert.ok(destination.canRead(findSurround(crossCountry.course, destination)));
assert.ok(!destination.canRead(selection.tee));

const ball = {x: -3, z: 0};
const pin = {x: 0, z: 0};
const ground = (x, z) => x * .02 + z * .01;
const putt = puttingRead(ball, pin, ground);
const chip = puttingRead(ball, pin, ground, false);
assert.equal(putt.slopes.length, 3);
assert.equal(chip.slopes.length, 0);
assert.equal(chip.summary, putt.summary);
for (const aspect of [.5, 1.5]) {
    const close = puttingGreenCamera(ball, pin, ground, aspect, 0);
    const wide = puttingGreenCamera(ball, pin, ground, aspect, 0, true);
    assert.deepEqual(wide.target, close.target);
    assert.ok(wide.eye[1] > close.eye[1], 'Wedges get a wider view of the landing area');
}
const player = await readFile(new URL('../daily-challenge/course/play.html', import.meta.url), 'utf8');
assert.doesNotMatch(player, /ball-to-cup|putt-reference/i);
console.log('Green View supports target collars across all nine holes and Cross Country; shot views contain no reference line.');
