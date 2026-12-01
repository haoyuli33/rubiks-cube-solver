// Whole-cube rotations via a 3D facelet model. A rotation R maps each sticker (position p, normal n) to
// (R p, R n). After rotating, colours are renamed so the centres are standard again: the renamed cube is the
// conjugate rho C rho^-1, so a solution of the renamed cube maps back by renaming each move's face inversely.
import { FACES } from './cube.mjs';

// facelet index -> [position, normal]; faces in FACES order U R F D L B, index = 9*face + 3*r + c.
function faceletPN() {
  const out = [];
  const put = (face, r, c, position, normal) => { out[9 * face + 3 * r + c] = [position, normal]; };
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    put(0, r, c, [c - 1, 1, r - 1], [0, 1, 0]);        // U: rows B->F, cols L->R
    put(1, r, c, [1, 1 - r, 1 - c], [1, 0, 0]);        // R: rows U->D, cols F->B
    put(2, r, c, [c - 1, 1 - r, 1], [0, 0, 1]);        // F: rows U->D, cols L->R
    put(3, r, c, [c - 1, -1, 1 - r], [0, -1, 0]);      // D: rows F->B, cols L->R
    put(4, r, c, [-1, 1 - r, c - 1], [-1, 0, 0]);      // L: rows U->D, cols B->F
    put(5, r, c, [1 - c, 1 - r, -1], [0, 0, -1]);      // B: rows U->D, cols R->L
  }
  return out;
}
const PN = faceletPN();
const KEY = new Map();
for (let i = 0; i < 54; i++) KEY.set(PN[i][0].join(',') + '|' + PN[i][1].join(','), i);

/** Build the rotation descriptor for a 3x3 rotation matrix R (array of 3 rows). */
export function makeRotation(R) {
  const rot = new Int8Array(54); // rot[i] = where sticker i goes
  for (let i = 0; i < 54; i++) {
    const [p, n] = PN[i];
    const rp = [0, 1, 2].map((a) => R[a][0] * p[0] + R[a][1] * p[1] + R[a][2] * p[2]);
    const rn = [0, 1, 2].map((a) => R[a][0] * n[0] + R[a][1] * n[1] + R[a][2] * n[2]);
    rot[i] = KEY.get(rp.join(',') + '|' + rn.join(','));
  }
  // rename[g] = face index that colour g takes after rotation (where g's centre lands)
  const rename = new Int8Array(6);
  for (let g = 0; g < 6; g++) rename[g] = (rot[9 * g + 4] / 9) | 0;
  const invRename = new Int8Array(6);
  for (let g = 0; g < 6; g++) invRename[rename[g]] = g;
  return { rot, rename, invRename };
}

/** Rotate a facelet string and rename colours back to standard centres. */
export function applyRotation(facelets, R) {
  const tmp = new Array(54);
  for (let i = 0; i < 54; i++) tmp[R.rot[i]] = facelets[i];
  let out = '';
  for (let i = 0; i < 54; i++) out += FACES[R.rename[FACES.indexOf(tmp[i])]];
  return out;
}

/** Map a solution move (in rotated/renamed frame) back to the original frame. */
export function mapMoveBack(m, R) {
  const face = (m / 3) | 0;
  return R.invRename[face] * 3 + (m % 3);
}

// The three phase-2 axes: identity (UD), U->R (about F axis), U->F (about R axis).
export const AXES = [
  makeRotation([[1, 0, 0], [0, 1, 0], [0, 0, 1]]),
  makeRotation([[0, 1, 0], [-1, 0, 0], [0, 0, 1]]), // (x,y,z)->(y,-x,z): U normal -> +x (R)
  makeRotation([[1, 0, 0], [0, 0, -1], [0, 1, 0]]), // (x,y,z)->(x,-z,y): U normal -> +z (F)
];
