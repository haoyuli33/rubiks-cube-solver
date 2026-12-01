// Rubik's Cube solver entry: Kociemba's two-phase algorithm (cubejs-derived tables and first-solution search,
// see solver.mjs and NOTICE) driven by a length-targeted optimizer: for each cube the solver views the cube
// under the three phase-2 axes and as its own inverse (six views), takes the best first solution, then spends
// a fixed budget of search nodes (never time: the search counts nodes, so two runs answer byte for byte the
// same) shortening it view by view, worst cubes first in the second round.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Cube, moveName } from './cube.mjs';
import { initTables, optimize, solve } from './solver.mjs';
import { AXES, applyRotation, mapMoveBack } from './rotate.mjs';
import { invertCube, invertMoves } from './invert.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Total improvement budget across the whole set, in search nodes (deterministic work, not time). */
const BUDGET = 300_000_000;
let spentTotal = 0;

initTables();
const ids = readdirSync(I).sort();

const states = ids.map((id) => {
  const facelets = readFileSync(join(I, id, 'cube.txt'), 'utf8').trim();
  const views = [];
  for (let a = 0; a < 3; a++) {
    const rc = Cube.fromFacelets(applyRotation(facelets, AXES[a]));
    views.push({ cube: rc, back: (ms) => ms.map((m) => mapMoveBack(m, AXES[a])) });
    views.push({ cube: invertCube(rc), back: (ms) => invertMoves(ms).map((m) => mapMoveBack(m, AXES[a])) });
  }
  let best = null;
  const firstLen = [];
  for (const v of views) {
    const { moves } = solve(v.cube, { maxLength: 22, first: true });
    firstLen.push(moves ? moves.length : 99);
    if (moves) {
      const mapped = v.back(moves);
      if (!best || mapped.length < best.length) best = mapped;
    }
  }
  const order = views.map((_, i) => i).sort((x, y) => firstLen[x] - firstLen[y] || x - y);
  return { id, facelets, views, order, best };
});

function improve(st, viewIdx, cap) {
  if (!st.best || st.best.length <= 14 || spentTotal >= BUDGET) return;
  const v = st.views[viewIdx];
  const r = optimize(v.cube, st.best.length, cap);
  spentTotal += r.nodes;
  if (r.moves) {
    const mapped = v.back(r.moves);
    if (mapped.length < st.best.length) st.best = mapped;
  }
}

// Round 1: each cube's three most promising views (by first-solution length).
for (const st of states) for (let k = 0; k < 3; k++) improve(st, st.order[k], 6_000_000);
// Round 2: every view, worst cubes first, while the budget lasts.
const byWorst = [...states].sort((a, b) => (b.best ? b.best.length : 99) - (a.best ? a.best.length : 99));
for (const st of byWorst) for (const vi of st.order) improve(st, vi, 10_000_000);

for (const st of states) {
  let best = st.best;
  if (!best) {
    // Should not happen (a first solution of at most 22 always exists for these cubes); last resort.
    const { moves } = solve(Cube.fromFacelets(st.facelets), { maxLength: 24, first: true });
    best = moves ?? [];
  }
  mkdirSync(join(O, st.id), { recursive: true });
  writeFileSync(join(O, st.id, 'solution.txt'), best.map(moveName).join(' ') + '\n');
}
