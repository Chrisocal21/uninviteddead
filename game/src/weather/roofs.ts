/** A small map of the roofs round you, for the graphics chip: how high the highest thing is over each quarter of a metre. A few rows of it a frame, so nobody notices it being made. Pure rules, no drawing. */
export const CELLS = 128, CELL = 0.25, WIDE = CELLS * CELL, ROWS = 8, /** Under the open sky. */ OPEN = -100;
export class Roofs {
  /** Heights over `base`, row by row, from the corner `x`, `z` on. */
  readonly map = new Float32Array(CELLS * CELLS).fill(OPEN); x = 0; z = 0; base = 0; /** Goes up each time there is a new one. */ made = 0;
  private next = new Float32Array(CELLS * CELLS); private row = -1; private nx = 0; private nz = 0; private nb = 0;
  constructor(private roofAt: (x: number, z: number) => number | null) {}
  /** `rows` more of the next map, round the place where it was begun. True when it is a new one. */
  update(x: number, y: number, z: number, rows = ROWS): boolean {
    if (this.row < 0) { this.row = 0; this.nx = Math.floor(x / CELL) * CELL - WIDE / 2; this.nz = Math.floor(z / CELL) * CELL - WIDE / 2; this.nb = y; }
    for (let n = 0; n < rows && this.row < CELLS; n++, this.row++) for (let i = 0; i < CELLS; i++) { const top = this.roofAt(this.nx + (i + 0.5) * CELL, this.nz + (this.row + 0.5) * CELL); this.next[this.row * CELLS + i] = top === null ? OPEN : Math.max(OPEN, top - this.nb); }
    if (this.row < CELLS) return false;
    this.map.set(this.next); this.x = this.nx; this.z = this.nz; this.base = this.nb; this.row = -1; this.made++; return true;
  }
}
