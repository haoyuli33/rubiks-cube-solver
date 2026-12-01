import { Cube } from './cube.mjs';
/** The inverse of a cubie cube. */
export function invertCube(c) {
  const inv = new Cube();
  for (let i = 0; i < 8; i++) {
    inv.cp[c.cp[i]] = i;
    inv.co[c.cp[i]] = (3 - c.co[i]) % 3;
  }
  for (let i = 0; i < 12; i++) {
    inv.ep[c.ep[i]] = i;
    inv.eo[c.ep[i]] = c.eo[i];
  }
  return inv;
}
const INV_POW = [2, 1, 0];
/** The inverse move sequence: reverse order, each move inverted. */
export function invertMoves(moves) {
  const out = [];
  for (let i = moves.length - 1; i >= 0; i--) out.push(((moves[i] / 3) | 0) * 3 + INV_POW[moves[i] % 3]);
  return out;
}
