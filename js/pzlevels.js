'use strict';
/* The puzzle games level by level: 50 levels in each, one board per level, no clock.
   They begin smaller than Easy and end at Extra Hard. The boards were picked by tests/make_levels.js: it makes many boards,
   measures how hard each one is for a person (with the same thinking the hints use) and takes 50 that slowly get harder.
   A level is only two numbers: which kind of board and which seed. The seed gives the same board on every device. */
const BOARDS = new Set('sudoku lights cages path pixels pour crowns suns mines out connect pyramid target cross'.split(' '));

/* kinds of boards between and below the four difficulties; they stand behind them in the lists (number 4 and up) */
CROWN_CFG.push({ n: 4 });
SUDOKU_CFG.push({ n: 4, bw: 2, bh: 2, givens: 10 }, { n: 6, bw: 3, bh: 2, givens: 23 }, { n: 9, bw: 3, bh: 3, givens: 46 }, { n: 9, bw: 3, bh: 3, givens: 38 });
MINE_CFG.push({ n: 5, mines: 3, easy: true }, { n: 7, mines: 8 });
SUN_CFG.push({ n: 4, signs: 3, extra: 3, deep: false }, { n: 6, signs: 5, extra: 9, deep: false }, { n: 8, signs: 12, extra: 8, deep: false });
CAGE_CFG.push({ n: 3, ops: ['+', '−'], size: 3 }, { n: 4, ops: ['+'], size: 2 }, { n: 5, ops: ['+', '−'], size: 3 });
LINE1_CFG.push({ n: 3, k: 3 }, { n: 4, k: 6 }, { n: 5, k: 8 });
PIX_CFG.push({ n: 4, fill: 0.62, full: 2 }, { n: 6, fill: 0.58 });
POUR_CFG.push({ c: 2, free: 1 }, { c: 4, free: 2 }, { c: 6, free: 2 }, { c: 8, free: 2 });
LIGHTS_CFG.push({ n: 3, k: [1, 1] }, { n: 4, k: [2, 3] }, { n: 5, k: [2, 3] }, { n: 5, k: [7, 8] });
OUT_CFG.push({});
OUT_BOARDS.push('1a21d00 1a21d34c20 2a21d04c10 2a21c32c20c15 2a21c15c42c10 2a21c10d15a13c32 3a21c23c24a11c42 3a21c20d24c43b02d05'.split(' '));
CONNECT_CFG.push({ n: 4, k: [3, 4] });
PYR_CFG.push({ n: 3, hi: 5 }, { n: 4, hi: 5 }, { n: 5, hi: 9, think: true });
T24_CFG.push({ n: 3, hi: 6, lo: 5, top: 20 }, { n: 4, hi: 6, lo: 10, top: 30 });
CROSS_CFG.push({ hi: 6, top: 12, ops: ['+', '+', '−'], blanks: 2, step: true }, { hi: 9, top: 20, ops: ['+', '−'], blanks: 3, step: true }, { hi: 15, top: 40, ops: ['+', '−'], blanks: 4, step: true });

const PL = {
  N: 50, STEP: 10,                                                  // levels in a game, levels in one part of the map
  PARTS: ['First steps', 'Warming up', 'Getting serious', 'Hard work', 'Masters'],
  /* which kind of board, and how many levels in a row use it */
  STAGES: {
    crowns:  [[4, 5], [0, 12], [1, 13], [2, 12], [3, 8]],
    sudoku:  [[4, 4], [0, 6], [1, 6], [5, 8], [2, 9], [3, 8], [6, 4], [7, 5]],
    mines:   [[4, 4], [0, 9], [5, 10], [1, 10], [2, 10], [3, 7]],
    suns:    [[4, 4], [0, 7], [5, 9], [1, 10], [2, 11], [6, 4], [3, 5]],
    cages:   [[0, 8], [4, 7], [5, 6], [1, 9], [2, 9], [6, 5], [3, 6]],
    path:    [[4, 3], [5, 5], [0, 7], [6, 5], [1, 9], [2, 12], [3, 9]],
    pixels:  [[4, 4], [0, 10], [1, 9], [5, 9], [2, 10], [3, 8]],
    pour:    [[4, 3], [0, 6], [5, 7], [1, 8], [6, 8], [2, 7], [7, 6], [3, 5]],
    lights:  [[4, 2], [0, 8], [1, 8], [5, 6], [2, 10], [6, 5], [3, 8], [7, 3]],
    out:     [[4, 6], [0, 12], [1, 14], [2, 12], [3, 6]],
    connect: [[4, 5], [0, 12], [1, 12], [2, 12], [3, 9]],
    pyramid: [[4, 5], [0, 8], [5, 8], [1, 9], [2, 8], [3, 7], [6, 5]],
    target:  [[4, 6], [0, 10], [5, 8], [1, 10], [2, 8], [3, 8]],
    cross:   [[4, 5], [5, 6], [0, 7], [6, 6], [1, 8], [2, 9], [3, 9]],
  },
  SEEDS: {
    /* made by tests/make_levels.js */
    crowns: '7 62 321 135 343 254 8 74 149 228 292 367 96 354 123 332 141 249 13 92 174 246 310 396 99 242 373 118 39 366 141 260 379 77 242 362 237 210 74 265 85 53 3 324 290 16 369 254 79 393',
    sudoku: '0 276 241 389 54 358 229 21 90 197 257 221 183 318 90 394 18 108 64 69 356 214 94 48 231 395 226 241 128 15 224 95 254 142 244 384 123 83 282 22 103 12 89 115 372 22 148 40 202 117',
    mines: '10 281 370 307 220 352 340 257 108 347 261 112 251 108 85 250 77 209 203 170 204 60 323 13 189 233 72 27 224 236 340 135 249 287 46 96 247 205 221 195 284 134 86 243 179 269 264 343 50 221',
    suns: '8 94 44 120 136 362 2 160 346 244 356 201 307 331 244 141 97 61 117 268 261 356 312 179 396 200 113 2 63 171 330 318 231 69 371 215 78 298 123 172 220 218 181 228 345 8 133 235 151 314',
    cages: '9 12 390 381 10 202 387 399 366 197 71 202 326 125 244 144 195 165 51 322 350 8 132 345 226 97 183 375 151 321 132 15 111 231 248 197 378 227 262 385 295 373 127 108 72 387 350 247 285 368',
    path: '11 356 71 64 255 180 90 382 365 152 382 135 281 384 287 24 249 320 363 241 205 97 36 88 323 285 155 10 250 365 68 302 13 161 313 338 159 350 50 355 150 15 239 60 390 217 12 169 156 299',
    pixels: '133 137 367 171 1 373 116 389 143 212 377 337 21 313 126 161 221 28 257 159 244 156 83 367 356 330 20 252 363 216 365 117 192 60 329 147 180 287 294 153 168 235 19 77 351 95 201 308 250 47',
    pour: '3 44 2 384 69 390 282 258 100 239 394 350 339 305 382 304 130 149 395 124 53 251 68 246 52 25 150 111 255 157 220 45 164 220 103 162 307 33 152 32 293 303 100 278 203 59 142 372 156 323',
    lights: '2 14 8 90 48 36 236 40 14 89 47 6 211 146 131 17 254 177 67 98 70 46 297 346 347 19 1 129 339 194 249 36 349 299 217 219 130 290 396 201 369 380 322 85 26 96 220 343 192 199',
    out: '0 1 3 4 5 7 8 24 14 21 7 17 25 29 31 45 38 43 1 7 10 0 6 23 24 25 31 33 36 44 35 42 12 20 8 26 34 32 45 50 54 65 71 67 9 18 36 46 59 76',
    connect: '107 271 302 108 213 164 100 256 292 55 255 80 395 59 373 257 274 399 349 215 260 220 61 315 328 15 371 101 239 5 57 23 195 371 377 353 190 243 370 119 86 232 396 317 174 152 113 72 38 251',
    pyramid: '39 311 89 30 189 4 95 224 352 70 140 212 318 39 8 188 42 169 308 73 261 8 124 212 318 44 154 247 346 106 223 180 60 278 85 300 218 196 272 347 45 168 327 39 268 316 40 293 304 379',
    target: '34 308 97 368 375 55 151 26 274 273 157 229 391 180 70 328 231 298 339 321 222 167 63 200 215 198 11 319 84 235 384 114 294 248 78 207 211 124 322 38 90 378 395 189 42 359 327 97 387 12',
    cross: '72 242 319 232 113 34 163 393 13 158 84 362 32 229 338 184 279 322 140 6 100 240 222 351 388 145 324 382 72 334 121 27 140 327 229 29 88 30 319 125 293 154 182 289 55 51 210 393 149 150',
  },
  has(id) { return BOARDS.has(id); },
  /* level n (1 to 50) of a game: { d: the kind of board, seed } */
  of(id, n) {
    let left = n - 1;
    for (const [d, k] of this.STAGES[id]) { if (left < k) return { d, seed: this.seeds(id)[n - 1] }; left -= k; }
    return null;
  },
  seeds(id) { const s = this.SEEDS[id]; return typeof s === 'string' ? (this.SEEDS[id] = s.split(' ').map(Number)) : s; },
  /* runs the maker of a game with the luck of this level */
  roll(id, seed, make) { return withSeed('lv ' + id + ' ' + seed, make); },
  /* what kind of board it is, in a few words */
  note(id, n) {
    const { d, seed } = this.of(id, n), sq = v => `${v} × ${v}`;
    return {
      crowns: () => sq(CROWN_CFG[d].n), sudoku: () => sq(SUDOKU_CFG[d].n), mines: () => `${sq(MINE_CFG[d].n)}, ${MINE_CFG[d].mines} mines`, suns: () => sq(SUN_CFG[d].n),
      cages: () => `${sq(CAGE_CFG[d].n)}, ${CAGE_CFG[d].ops.join(' ')}`, path: () => sq(LINE1_CFG[d].n), pixels: () => sq(PIX_CFG[d].n), pour: () => `${POUR_CFG[d].c} colors`, lights: () => sq(LIGHTS_CFG[d].n),
      out: () => { const k = outRead(OUT_BOARDS[d][seed]).least; return `${k} move${k === 1 ? '' : 's'}`; }, connect: () => sq(CONNECT_CFG[d].n), pyramid: () => `${PYR_CFG[d].n} rows`,
      target: () => `${T24_CFG[d].n} numbers`, cross: () => `${CROSS_CFG[d].blanks} tiles`,
    }[id]();
  },
  /* the sizes in a part of the map: 4 × 4 to 5 × 5 */
  span(id, a, b) { const f = n => this.note(id, n).split(',')[0], x = f(a), y = f(b); return x === y ? x : /×/.test(x) ? `${x} to ${y}` : `${Math.min(parseInt(x, 10), parseInt(y, 10))} to ${parseInt(x, 10) > parseInt(y, 10) ? x : y}`; },

  /* ---------- how far the player is ---------- */
  /* stars of a level, 0 = not solved. A mark, so all devices know it: 3 = no help, 2 = one or two hints, 1 = more */
  stars(id, n) { return Store.markOf('pl:' + id + ':' + n); },
  starsFor(helps) { return helps === 0 ? 3 : helps < 3 ? 2 : 1; },
  top(id) { for (let n = this.N; n > 0; n--) if (this.stars(id, n)) return n; return 0; },
  solved(id) { return seqTo(this.N).filter(i => this.stars(id, i + 1)).length; },
  allStars(id) { return seqTo(this.N).reduce((a, i) => a + this.stars(id, i + 1), 0); },
  /* everything up to the level after the highest solved one is open */
  open(id, n) { return n <= this.top(id) + 1 || !!Store.data.settings.unlockAll; },
  /* the first level of a closed part can be tried at any time: solve it and all before it are open */
  jump(id, n) { return !this.open(id, n) && n % this.STEP === 1; },
  /* the level to play now; when the last one is solved, the first that was jumped over; null = all done */
  next(id) { const t = this.top(id); if (t < this.N) return t + 1; const i = seqTo(this.N).find(k => !this.stars(id, k + 1)); return i === undefined ? null : i + 1; },
  total() { return [...BOARDS].reduce((a, id) => a + this.solved(id), 0); },
  key(id, n) { return 'lv:' + id + ':' + n; },
  /* a board that was left before it was solved (this device only) */
  kept(id, n) { return Store.data.open[this.key(id, n)] || null; },
  finish(id, n, helps, secs) {
    const before = this.stars(id, n), first = !this.solved(id), stars = this.starsFor(helps), g = Store.game(id);
    Store.mark('pl:' + id + ':' + n, stars);
    g.plays += 1; Store.played(id);
    Store.round(1, 1, secs);
    if (!before) Store.note('p');
    Store.save();
    return { before, stars, first };
  },
};
