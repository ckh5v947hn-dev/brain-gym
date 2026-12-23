'use strict';
/* See why it works: a small moving picture for every math trick, and for a sum the player asked about.
   A picture is a list of stages. A stage is { say, it: [pieces] }. A piece is { id, x, y, w, h, t, c, k } on a field 100 wide and 60 high.
   Pieces with the same id in two stages move and change, so the eye can follow them.
   k: '' a filled piece · 'txt' words only · 'ghost' an outline · 'out' taken away · 'hot' the one to look at · 'dim' pale · 'hop' a jump on the number line
      'axis' the line itself · 'tick' a point on the line · 'sm' small letters */
const See = {
  W: 100, H: 60,
  box: (id, x, y, w, h, t = '', c = 0, k = '') => ({ id, x, y, w, h, t: String(t), c, k }),
  txt: (id, x, y, w, h, t, k = '') => ({ id, x, y, w, h, t: String(t), c: 0, k: ('txt ' + k).trim() }),
  /* lengths for the parts of a side: in the right order of size, but none too thin to read */
  share(parts, len, min = 0.2) { const sum = parts.reduce((a, b) => a + b, 0), s = parts.map(p => Math.max(p / sum, min)), k = s.reduce((a, b) => a + b, 0); return s.map(v => v / k * len); },
  /* where a field of a rows and b in each row is drawn */
  field(a, b, min = 0) { const r = clamp(a / b, 0.36, 1.25), flat = r <= 40 / 70, w = Math.max(min, flat ? 70 : 40 / r), h = flat ? 70 * r : 40; return { x: 16 + (70 - w) / 2, y: 10.5 + (40 - h) / 2, w, h }; },
  sides(F, a, b) { return [this.txt('ra', F.x - 15, F.y, 14, F.h, a, 'side'), this.txt('cb', F.x, F.y - 8.5, F.w, 7.5, b, 'side')]; },
  sum: l => l.join(' + '),

  /* a rows of b, cut into easy pieces: as = the parts of the rows, bs = the parts of a row */
  cut(a, b, as, bs, o = {}) {
    const F = this.field(a, b, bs.length > 1 ? 54 : 0), hs = this.share(as, F.h, 0.3), ws = this.share(bs, F.w, 0.32), cells = [], side = this.sides(F, a, b), g = 0.7;
    let y = F.y; as.forEach((p, i) => { let x = F.x; bs.forEach((q, j) => { cells.push({ id: 'c' + i + j, x, y, w: ws[j] - g, h: hs[i] - g, p, q, n: cells.length }); x += ws[j]; }); y += hs[i]; });
    const small = c => (c.w < 24 || c.h < 9 ? 'sm' : ''), prods = cells.map(c => c.p * c.q), tot = a * b;
    const labs = [...(as.length > 1 ? as.map((p, i) => this.txt('ra' + i, F.x - 15, cells[i * bs.length].y, 14, hs[i], p, 'side')) : [side[0]]), ...(bs.length > 1 ? bs.map((q, j) => this.txt('cb' + j, cells[j].x, F.y - 8.5, ws[j], 7.5, q, 'side')) : [side[1]])];
    const pieces = f => cells.map(c => this.box(c.id, c.x, c.y, c.w, c.h, f(c), c.n, small(c)));
    return [
      { say: o.s0 || `${a} × ${b} is a field: ${a} rows, with ${b} in each row.`, it: [...side, this.box('c00', F.x, F.y, F.w - g, F.h - g, `${a} × ${b}`, 0)] },
      { say: o.s1 || 'Cut the field into pieces that are easy.', it: [...labs, ...pieces(c => `${c.p} × ${c.q}`)] },
      { say: o.s2 || 'Now work out each piece.', it: [...labs, ...pieces(c => c.p * c.q)] },
      { say: o.s3 || `Add the pieces: ${this.sum(prods)} = ${tot}.`, it: [...labs, ...pieces(c => c.p * c.q), this.txt('tot', 4, F.y + F.h + 0.5, 92, 6, `${this.sum(prods)} = ${tot}`, 'res')] },
    ];
  },
  /* r rows of a are easy. We want d rows less */
  minus(a, r, d, o = {}) {
    const F = this.field(r, a), hs = this.share([r - d, d], F.h, 0.26), g = 0.7, n = r - d, rows = d === 1 ? 'one row' : `${d} rows`;
    const main = (t, k) => this.box('m', F.x, F.y, F.w, hs[0] - g, t, 0, k), strip = (t, k) => this.box('s', F.x, F.y + hs[0], F.w, hs[1], t, 3, k);
    const top = this.txt('cb', F.x, F.y - 8.5, F.w, 7.5, a, 'side'), l1 = this.txt('ra', F.x - 15, F.y, 14, hs[0], n, 'side'), l2 = this.txt('ra2', F.x - 15, F.y, 14, F.h, r, 'side');
    return [
      { say: o.s0 || `${n} × ${a} is a field: ${n} rows of ${a}.`, it: [top, l1, main(`${n} × ${a}`)] },
      { say: o.s1 || `Add ${rows}. Now there are ${r} rows, and ${r} × ${a} is easy: ${r * a}.`, it: [top, l2, main(''), strip('', 'ghost'), this.txt('tot', 4, F.y + F.h + 0.5, 92, 6, `${r} × ${a} = ${r * a}`, 'res')] },
      { say: o.s2 || `But that is ${rows} too many. Take ${d === 1 ? 'it' : 'them'} away again: ${d * a}.`, it: [top, l1, main(''), strip(`− ${d * a}`, 'out'), this.txt('tot', 4, F.y + F.h + 0.5, 92, 6, `${r * a} − ${d * a}`, 'res')] },
      { say: o.s3 || `${r * a} − ${d * a} = ${n * a}.`, it: [top, l1, main(n * a, 'hot'), this.txt('tot', 4, F.y + F.h + 0.5, 92, 6, `${r * a} − ${d * a} = ${n * a}`, 'res')] },
    ];
  },
  /* a bar of n equal parts. f(i) gives { t, c, k } for part i, or null for none */
  row(n, f, o = {}) {
    const x0 = o.x === undefined ? 8 : o.x, w = o.w || 84, y = o.y === undefined ? 20 : o.y, h = o.h || 17, g = n > 6 ? 0.6 : 0.9, out = [];
    for (let i = 0; i < n; i++) { const p = f(i); if (p) out.push(this.box((o.id || 'b') + i, x0 + i * w / n, y, w / n - g, h, p.t === undefined ? '' : p.t, p.c || 0, [p.k || '', n > 6 ? 'sm' : ''].join(' ').trim())); }
    return out;
  },
  /* a × big is easy, and we want one of n equal parts of it (times 5, times 25) */
  part(a, big, n, o = {}) {
    const each = a * big / n, word = n === 2 ? 'half' : 'a quarter';
    return [
      { say: `${a} × ${big} is easy: ${a * big}.`, it: [this.box('b0', 8, 20, 84, 17, `${a} × ${big} = ${a * big}`, 0)] },
      { say: `${big / n} is ${word} of ${big}. So cut it into ${n} equal parts.`, it: this.row(n, () => ({ t: `${a} × ${big / n}` })) },
      { say: `One part is ${a * big} ÷ ${n} = ${each}.`, it: this.row(n, i => ({ t: i ? '' : each, k: i ? 'dim' : 'hot' })) },
      { say: o.s3, it: [...this.row(n, i => ({ t: i ? '' : each, k: i ? 'dim' : 'hot' })), this.txt('tot', 8, 40, 84, 7, o.res, 'res')] },
    ];
  },
  /* (r + p) rows of (r + q): the bottom rows are cut off, turned and put on the side */
  move(a, b, r, o = {}) {
    const p = a - r, q = b - r, R = 28, P = 10.5, Q = clamp(10.5 * q / p, 9.5, 14), x = 16, y = 10.5, g = 0.7, big = r * (b + p), small = p * q;
    const la = (t, h) => this.txt('ra', x - 15, y, 14, h, t, 'side'), lb = (t, w) => this.txt('cb', x, y - 8.5, w, 7.5, t, 'side');
    return [
      { say: `${a} × ${b} is a field: ${a} rows of ${b}.`, it: [la(a, R + P), lb(b, R + Q), this.box('m', x, y, R + Q - g, R + P - g, `${a} × ${b}`, 0)] },
      { say: `Cut off the bottom ${p} rows. That is one long piece and one small corner.`, it: [la(a, R + P), lb(b, R + Q), this.box('m', x, y, R + Q - g, R - g, `${r} × ${b}`, 0), this.box('s', x, y + R, R - g, P - g, `${p} × ${r}`, 1, 'sm'), this.box('c', x + R, y + R, Q - g, P - g, `${p} × ${q}`, 3, 'sm')] },
      { say: `Turn the long piece and put it on the side. Now the big field has ${r} rows of ${b} + ${p} = ${b + p}.`, it: [la(r, R), lb(`${b} + ${p} = ${b + p}`, R + Q + P), this.box('m', x, y, R + Q - g, R - g, '', 0), this.box('s', x + R + Q, y, P - g, R - g, '', 1, 'sm'), this.box('c', x + R, y + R, Q - g, P - g, `${p} × ${q}`, 3, 'sm')] },
      { say: `The big field is ${r} × ${b + p} = ${big}.`, it: [la(r, R), lb(b + p, R + Q + P), this.box('m', x, y, R + Q - g, R - g, big, 0, 'hot'), this.box('s', x + R + Q, y, P - g, R - g, '', 0, 'hot'), this.box('c', x + R, y + R, Q - g, P - g, `${p} × ${q}`, 3, 'sm')] },
      { say: o.s4 || `Plus the small corner, ${p} × ${q} = ${small}. Together: ${big} + ${small} = ${a * b}.`, it: [la(r, R), lb(b + p, R + Q + P), this.box('m', x, y, R + Q - g, R - g, big, 0), this.box('s', x + R + Q, y, P - g, R - g, '', 0), this.box('c', x + R, y + R, Q - g, P - g, small, 3, 'hot sm'), this.txt('tot', x, y + R + P + 0.5, 70, 6, `${big} + ${small} = ${a * b}`, 'res')] },
    ];
  },
  /* (r − d) rows of (r + d): cut the extra off the side and put it below. A small corner stays empty */
  twin(r, d) {
    const a = r - d, b = r + d, A = 28, D = 8.5, x = 20, y = 9, g = 0.7;
    const la = (t, h) => this.txt('ra', x - 15, y, 14, h, t, 'side'), lb = (t, w) => this.txt('cb', x, y - 8, w, 7, t, 'side');
    return [
      { say: `${a} × ${b} is a field: ${a} rows of ${b}.`, it: [la(a, A), lb(b, A + 2 * D), this.box('m', x, y, A + D - g, A - g, `${a} × ${b}`, 0), this.box('s', x + A + D - g, y, D, A - g, '', 0)] },
      { say: `Cut ${d} off the right side. That piece is ${a} × ${d}.`, it: [la(a, A), lb(b, A + 2 * D), this.box('m', x, y, A + D - g, A - g, `${a} × ${r}`, 0), this.box('s', x + A + D, y, D, A - g, '', 1)] },
      { say: `Turn it and put it below. Now it is almost a square of ${r} × ${r}. Only a small corner is empty.`, it: [la(r, A + D), lb(r, A + D), this.box('m', x, y, A + D - g, A - g, '', 0), this.box('s', x, y + A, A - g, D, '', 1), this.box('c', x + A, y + A, D - g, D, `${d}×${d}`, 3, 'ghost sm')] },
      { say: `The full square is ${r} × ${r} = ${r * r}. The empty corner is ${d} × ${d} = ${d * d}.`, it: [la(r, A + D), lb(r, A + D), this.box('m', x, y, A + D - g, A - g, r * r, 0), this.box('s', x, y + A, A - g, D, '', 0), this.box('c', x + A, y + A, D - g, D, `−${d * d}`, 3, 'out sm')] },
      { say: `So ${a} × ${b} = ${r * r} − ${d * d} = ${a * b}.`, it: [la(r, A + D), lb(r, A + D), this.box('m', x, y, A + D - g, A - g, a * b, 0, 'hot'), this.box('s', x, y + A, A - g, D, '', 0, 'hot'), this.box('c', x + A, y + A, D - g, D, '', 3, 'out sm'), this.txt('tot', x + A + D + 2, y + 10, 40, 8, `${r * r} − ${d * d} = ${a * b}`, 'res')] },
    ];
  },
  /* a × b, both just under the round number r: start from the square r × r and take two strips away */
  under(r, a, b, o = {}) {
    const p = r - a, q = r - b, L = 38, P = 8, Q = clamp(8 * q / p, 8.5, 11), x = 33, y = 9.5, g = 0.6;
    const la = this.txt('ra', x - 15, y, 14, L, r, 'side'), lb = this.txt('cb', x, y - 8.5, L, 7.5, r, 'side'), res = t => this.txt('tot', 4, y + L + 1.5, 92, 7, t, 'res');
    const m = (t, k) => this.box('m', x, y, L - Q - g, L - P - g, t, 0, k), R = (t, k) => this.box('r', x + L - Q, y, Q, L - P - g, t, 1, k), B = (t, k) => this.box('b', x, y + L - P, L - Q - g, P, t, 2, k), C = (t, k) => this.box('c', x + L - Q, y + L - P, Q, P, t, 3, k);
    return [
      { say: `${a} × ${b} lies inside a square of ${r} × ${r}. The square is ${r * r}.`, it: [la, lb, m(`${a} × ${b}`), R('', 'ghost'), B('', 'ghost'), C('', 'ghost'), res(r * r)] },
      { say: `${b} is ${q} short of ${r}. Take ${q} off the side: ${q} × ${r} = ${q * r}.`, it: [la, lb, m(`${a} × ${b}`), R(`−${q * r}`, 'out sm'), B('', 'ghost'), C('', 'out'), res(`${r * r} − ${q * r}`)] },
      { say: `${a} is ${p} short of ${r}. Take ${p} off the bottom: ${p} × ${r} = ${p * r}.`, it: [la, lb, m(`${a} × ${b}`), R(`−${q * r}`, 'out sm'), B(`−${p * r}`, 'out sm'), C('', 'out'), res(`${r * r} − ${q * r} − ${p * r}`)] },
      { say: `The corner went away twice. Give it back once: ${p} × ${q} = ${p * q}.`, it: [la, lb, m(`${a} × ${b}`), R('', 'out'), B('', 'out'), C(`+${p * q}`, 'hot sm'), res(`${r * r} − ${q * r} − ${p * r} + ${p * q}`)] },
      { say: o.s4, it: [la, lb, m(a * b, 'hot'), R('', 'ghost'), B('', 'ghost'), C('', 'ghost'), res(`= ${a * b}`)] },
    ];
  },
  /* the number line from lo to hi */
  line(lo, hi) {
    const X = v => 8 + (v - lo) / (hi - lo) * 84, Y = 40;
    return {
      X, axis: this.box('ax', 5, Y, 90, 0.6, '', 0, 'axis'),
      tick: (id, v, t, k = '') => this.box(id, X(v) - 7, Y - 2.2, 14, 12, t === undefined ? v : t, 0, ('tick ' + k).trim()),
      hop: (id, a, b, t, down) => { const w = Math.abs(X(b) - X(a)), h = clamp(w * 0.8, 6, 16); return this.box(id, X(Math.min(a, b)), down ? Y + 0.3 : Y - h, w, h, t, a > b ? 3 : 2, 'hop' + (down ? ' down' : '') + (a > b ? ' back' : '')); },
    };
  },
  /* answers to choose from: who is still in the race */
  cards(list, out, hot) { return list.map((v, i) => this.box('k' + i, 12 + i * 27, 34, 22, 13, v, i, out.includes(v) ? 'out' : v === hot ? 'hot' : '')); },

  /* ---------- the picture of each trick, with the numbers of its example ---------- */
  PICS: {
    x5: S => S.part(46, 10, 2, { s3: 'Halve first or halve last, it is the same. Half of 46 is 23, and 23 × 10 = 230.', res: 'half of 46 = 23 → 230' }),
    x25: S => S.part(36, 100, 4, { s3: 'Divide by 4 first or last, it is the same. 36 ÷ 4 = 9, and 9 × 100 = 900.', res: '36 ÷ 4 = 9 → 900' }),
    x9: S => S.minus(37, 10, 1),
    x99: S => S.minus(34, 100, 1),
    x19: S => S.minus(14, 20, 1),
    x12: S => S.cut(12, 34, [10, 2], [34], { s1: '12 rows are 10 rows and 2 rows.', s2: '10 rows are 340. 2 rows are double 34: 68.' }),
    x15: S => S.cut(15, 28, [10, 5], [28], { s1: '15 rows are 10 rows and 5 rows.', s2: '10 rows are 280. 5 rows are half of that: 140.' }),
    x11: S => S.cut(11, 43, [10, 1], [43], { s1: '11 rows are 10 rows and 1 more row.', s2: '10 rows are 430. One row is 43.', s3: '430 + 43 = 473. Look at the digits: a 4, then 3 + 4, then a 3.' }),
    part: S => S.cut(27, 34, [20, 7], [34], { s1: '27 rows are 20 rows and 7 rows.' }),
    over: S => S.cut(103, 104, [100, 3], [100, 4], { s3: '10000 + 400 + 300 is 107 hundreds. Plus the small corner: 10712.' }),
    teen: S => S.move(13, 14, 10),
    sqk: S => S.move(23, 23, 20),
    sq5: S => S.move(65, 65, 60, { s4: 'Plus the small corner, 5 × 5 = 25. Together 4225. The corner is always 25: that is why it ends in 25.' }),
    pal: S => S.move(43, 47, 40),
    twin: S => S.twin(50, 2),
    near: S => S.under(100, 97, 96, { s4: '10000 − 400 − 300 is 93 hundreds. Plus 12: that is 9312.' }),
    sq50: S => S.under(50, 47, 47, { s4: '2500 − 150 − 150 is 22 hundreds. Plus 9: that is 2209.' }),
    dbl: S => {
      const r = n => S.row(4, i => i < n ? { t: 37, c: i } : null, { x: 14, w: 72 }), res = t => S.txt('tot', 8, 41, 84, 7, t, 'res');
      return [{ say: 'Start with one 37.', it: r(1) }, { say: 'Double it. Two of them are 74.', it: [...r(2), res('37 + 37 = 74')] }, { say: 'Double again. Four of them are 148.', it: [...r(4), res('74 + 74 = 148')] }, { say: 'So 4 × 37 is double, then double again. For times 8, double once more.', it: [...r(4), res('4 × 37 = 148')] }];
    },
    zero: S => {
      const pk = f => Array.from({ length: 10 }, (_, i) => S.box('b' + i, 10 + (i % 5) * 16.4, 13 + Math.floor(i / 5) * 15, 15.4, 13.6, f(i), i < 5 ? 0 : 1, 'sm'));
      return [
        { say: '30 × 14 is 30 rows of 14.', it: [S.box('b0', 10, 13, 81.4, 28.6, '30 × 14', 0)] },
        { say: 'Make 10 packs. Each pack has 3 rows of 14.', it: pk(() => '3 × 14') },
        { say: 'One pack is 3 × 14 = 42.', it: pk(i => i ? '' : 42).map((b, i) => Object.assign(b, { k: i ? 'dim sm' : 'hot sm' })) },
        { say: 'There are 10 packs: 42 × 10 = 420. That is the zero you put back.', it: [...pk(() => 42), S.txt('tot', 10, 43.5, 82, 7, '42 × 10 = 420', 'res')] },
      ];
    },
    dh: S => {
      const u = 1.05, x = 12, y = 15, w = 35 * u, h = 13, g = 0.7, la = (t, hh) => S.txt('ra', x - 11, y, 10, hh, t, 'side'), lb = (t, ww) => S.txt('cb', x, y - 8, ww, 7, t, 'side');
      return [
        { say: '16 × 35 is a field: 16 rows of 35.', it: [la(16, 2 * h), lb(35, w), S.box('a', x, y, w - g, h, '16 × 35', 0), S.box('b', x, y + h, w - g, h - g, '', 0)] },
        { say: 'Cut it into a top half and a bottom half. Each has 8 rows.', it: [la(16, 2 * h), lb(35, w), S.box('a', x, y, w - g, h - g, '8 × 35', 0), S.box('b', x, y + h, w - g, h - g, '8 × 35', 1)] },
        { say: 'Put the bottom half next to the top half. Half as many rows, but each row is twice as long.', it: [la(8, h), lb('35 + 35 = 70', 2 * w), S.box('a', x, y, w - g, h - g, '', 0), S.box('b', x + w, y, w - g, h - g, '', 1)] },
        { say: 'Nothing was lost. And 8 × 70 is easy: 560.', it: [la(8, h), lb(70, 2 * w), S.box('a', x, y, w - g, h - g, '8 × 70', 0, 'hot'), S.box('b', x + w, y, w - g, h - g, '= 560', 0, 'hot'), S.txt('tot', x, y + h + 4, 2 * w, 7, '16 × 35 = 8 × 70 = 560', 'res')] },
      ];
    },
    div4: S => [
      { say: 'This is 132. We want 4 equal parts.', it: S.row(1, () => ({ t: 132 })) },
      { say: 'Cut it in half: two parts of 66.', it: S.row(2, i => ({ t: 66, c: i })) },
      { say: 'Cut each half in half again: 33. Now there are 4 equal parts.', it: S.row(4, i => ({ t: 33, c: i >> 1 })) },
      { say: '132 ÷ 4 is one of the 4 parts: 33.', it: [...S.row(4, i => ({ t: 33, k: i ? 'dim' : 'hot' })), S.txt('tot', 8, 40, 84, 7, '132 → 66 → 33', 'res')] },
    ],
    divp: S => {
      const ws = S.share([140, 28], 84, 0.26), two = (a, b, k) => [S.box('b0', 8, 20, ws[0] - 0.9, 17, a, 0, k), S.box('b1', 8 + ws[0], 20, ws[1], 17, b, 1, k)];
      return [
        { say: 'Share 168 among 7.', it: [S.box('b0', 8, 20, 84, 17, 168, 0)] },
        { say: 'Cut off a piece that 7 goes into easily: 140. What is left is 28.', it: two(140, 28) },
        { say: 'Share each piece among 7: 140 ÷ 7 = 20 and 28 ÷ 7 = 4.', it: two('140 ÷ 7 = 20', '28 ÷ 7 = 4', 'sm') },
        { say: 'Everyone gets 20 and then 4 more: 24.', it: [...two(20, 4, 'hot'), S.txt('tot', 8, 40, 84, 7, '20 + 4 = 24', 'res')] },
      ];
    },
    frpct: S => [
      { say: 'This is 48. The whole bar is 100%.', it: S.row(1, () => ({ t: 48 })) },
      { say: 'Cut it into 4 equal parts. Each part is 25%, and 48 ÷ 4 = 12.', it: S.row(4, () => ({ t: 12 })) },
      { say: '75% is three of the four parts.', it: S.row(4, i => ({ t: 12, k: i < 3 ? 'hot' : 'dim' })) },
      { say: 'Three parts of 12: 12 × 3 = 36.', it: [...S.row(4, i => ({ t: 12, k: i < 3 ? 'hot' : 'dim' })), S.txt('tot', 8, 40, 84, 7, '12 × 3 = 36', 'res')] },
    ],
    pct10: S => S.tenth(80, ''),
    tip: S => S.tenth(60, '$'),
    off: S => [
      { say: 'The price is $80. The whole bar is 100%.', it: S.row(1, () => ({ t: '$80' })) },
      { say: 'Cut it into 10 equal parts. Each part is 10%, and that is $8.', it: S.row(10, () => ({ t: 8 })) },
      { say: '30% off: three parts go away.', it: S.row(10, i => ({ t: 8, k: i > 6 ? 'out' : '' })) },
      { say: '70% is left. That is 7 parts of 8: $56.', it: [...S.row(10, i => ({ t: 8, k: i > 6 ? 'out' : 'hot' })), S.txt('tot', 8, 40, 84, 7, '8 × 7 = 56', 'res')] },
    ],
    pct1: S => {
      const x = 30, y = 8, u = 4, cells = f => Array.from({ length: 100 }, (_, i) => S.box('g' + i, x + (i % 10) * u, y + Math.floor(i / 10) * u, u - 0.5, u - 0.5, '', 0, f(i))), note = t => S.txt('n', x + 42, y + 10, 26, 18, t, 'res');
      return [
        { say: 'This is 300. The whole square is 100%.', it: [S.box('w', x, y, 39.5, 39.5, 300, 0)] },
        { say: 'Cut it into 100 small parts. Each part is 1%, and 300 ÷ 100 = 3.', it: [...cells(() => 'cell'), note('1 part = 3')] },
        { say: '7% is 7 of the small parts.', it: [...cells(i => i < 7 ? 'cell hot' : 'cell dim'), note('7 parts')] },
        { say: '7 parts of 3: 3 × 7 = 21.', it: [...cells(i => i < 7 ? 'cell hot' : 'cell dim'), note('3 × 7 = 21')] },
      ];
    },
    div5: S => S.holds(135, 5, 10, 2),
    div25: S => S.holds(650, 25, 100, 4),
    swap: S => {
      const res = t => S.txt('tot', 8, 46, 84, 7, t, 'res');
      return [
        { say: '16% of 25 means 16 × 25, divided by 100. Here is 16 × 25 as a field.', it: [S.txt('ra', 17, 12, 12, 20, 16, 'side'), S.txt('cb', 30, 4, 40, 7, 25, 'side'), S.box('m', 30, 12, 40, 20, '16 × 25', 0)] },
        { say: 'Turn the field. Now it is 25 × 16. It is still just as big.', it: [S.txt('ra', 27, 8, 12, 36, 25, 'side'), S.txt('cb', 40, 0.5, 20, 7, 16, 'side'), S.box('m', 40, 8, 20, 36, '25 × 16', 1)] },
        { say: 'So 16% of 25 is the same as 25% of 16.', it: [S.txt('ra', 27, 8, 12, 36, 25, 'side'), S.txt('cb', 40, 0.5, 20, 7, 16, 'side'), S.box('m', 40, 8, 20, 36, '25 × 16', 1), res('16% of 25 = 25% of 16')] },
        { say: 'And 25% of 16 is easy: a quarter of 16 is 4.', it: [S.txt('ra', 27, 8, 12, 36, 25, 'side'), S.txt('cb', 40, 0.5, 20, 7, 16, 'side'), S.box('m', 40, 8, 20, 36, '25 × 16', 1, 'hot'), res('a quarter of 16 = 4')] },
      ];
    },
    updown: S => {
      const u = 0.3, a = S.box('a', 8, 5, 200 * u, 10, '$200', 0), b = S.box('b', 8, 20, 200 * u, 10, '$200', 0), up = S.box('u', 8 + 200 * u, 20, 40 * u, 10, '+40', 2, 'hot sm');
      const c = S.box('c', 8, 35, 192 * u, 10, '$192', 0), dn = S.box('d', 8 + 192 * u, 35, 48 * u, 10, '−48', 3, 'out sm');
      return [
        { say: 'The price is $200.', it: [a] },
        { say: 'Up 20%. 20% of 200 is 40, so now it is $240.', it: [a, b, up] },
        { say: 'Down 20%. But now 20% is taken from 240. That is 48, not 40.', it: [a, b, Object.assign({}, up, { k: 'sm' }), c, dn] },
        { say: '48 off, but only 40 on: 8 are missing. 200 − 8 = 192.', it: [a, b, Object.assign({}, up, { k: 'sm' }), Object.assign({}, c, { k: 'hot' }), dn, S.txt('tot', 8, 47, 84, 7, '200 + 40 − 48 = 192', 'res')] },
        { say: 'The trick finds the 8 fast: 20% of 20% is 4%, and 4% of 200 is 8.', it: [a, b, Object.assign({}, up, { k: 'sm' }), Object.assign({}, c, { k: 'hot' }), dn, S.txt('tot', 8, 47, 84, 7, '4% of 200 = 8 → 192', 'res')] },
      ];
    },
    avg: S => {
      const vs = [48, 53, 52], base = 50, H = v => (v - 40) * 3, col = (i, v, t, k) => S.box('v' + i, 22 + i * 22, base - H(v), 14, H(v), t, i, k), gl = [S.box('gl', 12, base - H(50), 76, 0.5, '', 0, 'axis'), S.txt('gt', 0, base - H(50) - 3.5, 12, 7, 50, 'side')];
      const gap = (i, t) => S.txt('d' + i, 22 + i * 22, base - H(vs[i]) - 7.5, 14, 7, t, 'res');
      return [
        { say: 'Three numbers: 48, 53 and 52.', it: vs.map((v, i) => col(i, v, v)) },
        { say: 'Guess 50. One number is 2 under. The others are 3 over and 2 over.', it: [...gl, ...vs.map((v, i) => col(i, v, v)), gap(0, '−2'), gap(1, '+3'), gap(2, '+2')] },
        { say: 'Add the gaps: −2 + 3 + 2 = 3. So together they are 3 over the guess.', it: [...gl, ...vs.map((v, i) => col(i, v, v)), gap(0, '−2'), gap(1, '+3'), gap(2, '+2'), S.txt('tot', 8, 52, 84, 7, '−2 + 3 + 2 = 3', 'res')] },
        { say: 'Share the 3 among the 3 numbers: 1 each. The average is 50 + 1 = 51.', it: [...gl, ...vs.map((v, i) => col(i, 51, 51, 'hot')), S.txt('tot', 8, 52, 84, 7, '50 + 1 = 51', 'res')] },
      ];
    },
    tens: S => {
      const u = 84 / 55, b = (id, x, w, t, c, k) => S.box(id, 8 + x * u, 20, w * u - 0.9, 17, t, c, k);
      return [
        { say: 'Three numbers to add: 17, 25 and 13.', it: [b('p', 0, 17, 17, 0), b('q', 17, 25, 25, 1), b('r', 42, 13, 13, 2)] },
        { say: 'You may add in any order. Look: 7 and 3 make a ten. So bring 17 and 13 together.', it: [b('p', 0, 17, 17, 0), b('r', 17, 13, 13, 2), b('q', 30, 25, 25, 1)] },
        { say: '17 + 13 = 30. A round number.', it: [b('p', 0, 30, 30, 0, 'hot'), b('q', 30, 25, 25, 1)] },
        { say: 'Now it is easy: 30 + 25 = 55.', it: [b('p', 0, 30, 30, 0), b('q', 30, 25, 25, 1), S.txt('tot', 8, 40, 84, 7, '30 + 25 = 55', 'res')] },
      ];
    },
    ltr: S => {
      const b = (id, x, y, w, t, c, k) => S.box(id, x, y, w - 0.9, 13, t, c, k), res = (y, t) => S.txt('r' + y, 70, y, 24, 13, t, 'res');
      return [
        { say: '56 is 50 and 6. 35 is 30 and 5.', it: [b('a', 10, 10, 36, 50, 0), b('b', 46, 10, 12, 6, 2), b('c', 10, 27, 26, 30, 0), b('d', 36, 27, 11, 5, 2)] },
        { say: 'Put the big parts together first: 50 + 30 = 80. Now you are already close.', it: [b('a', 10, 10, 34, 50, 0), b('c', 44, 10, 24, 30, 0), b('b', 10, 27, 12, 6, 2), b('d', 22, 27, 11, 5, 2), res(10, '= 80')] },
        { say: 'Then the small parts: 6 + 5 = 11.', it: [b('a', 10, 10, 34, 50, 0), b('c', 44, 10, 24, 30, 0), b('b', 10, 27, 12, 6, 2, 'hot'), b('d', 22, 27, 11, 5, 2, 'hot'), res(10, '= 80'), res(27, '= 11')] },
        { say: 'Together: 80 + 11 = 91.', it: [b('a', 10, 10, 34, 50, 0), b('c', 44, 10, 24, 30, 0), b('b', 10, 27, 12, 6, 2), b('d', 22, 27, 11, 5, 2), res(10, '= 80'), res(27, '= 11'), S.txt('tot', 8, 44, 84, 7, '80 + 11 = 91', 'res')] },
      ];
    },
    round: S => S.plus(47, 38),
    gap: S => S.upTo(37, 100),
    shift: S => {
      const N = S.line(40, 92);
      return [
        { say: '83 − 47 asks: how far is it from 47 to 83?', it: [N.axis, N.tick('p', 47), N.tick('q', 83), N.hop('h', 47, 83, '?')] },
        { say: 'Push both numbers 3 to the right. The way between them stays just as long.', it: [N.axis, N.tick('p', 50, 50, 'hot'), N.tick('q', 86, 86, 'hot'), N.hop('h', 50, 86, '?')] },
        { say: 'From 50 to 86 is easy: 36.', it: [N.axis, N.tick('p', 50), N.tick('q', 86), N.hop('h', 50, 86, '36'), S.txt('tot', 8, 52, 84, 7, '86 − 50 = 36', 'res')] },
      ];
    },
    root: S => {
      const N = S.line(2400, 3700);
      return [
        { say: 'Which number times itself is 2809?', it: [N.axis, N.tick('x', 2809, 2809, 'hot')] },
        { say: '50 × 50 = 2500 and 60 × 60 = 3600. 2809 lies between them: it is fifty-something.', it: [N.axis, N.tick('a', 2500, '50²'), N.tick('b', 3600, '60²'), N.tick('x', 2809, 2809, 'hot')] },
        { say: 'It ends in 9. Only 3 × 3 and 7 × 7 end in 9. So it is 53 or 57.', it: [N.axis, N.tick('a', 2500, '50²'), N.tick('b', 3600, '60²'), N.tick('x', 2809, 2809, 'hot'), S.txt('tot', 8, 8, 84, 8, '53 or 57?', 'res')] },
        { say: '55 × 55 = 3025 is the middle. 2809 is below it, closer to 2500. So it is 53.', it: [N.axis, N.tick('a', 2500, '50²'), N.tick('b', 3600, '60²'), N.tick('m', 3025, '55²'), N.tick('x', 2809, 2809, 'hot'), S.txt('tot', 8, 8, 84, 8, '√2809 = 53', 'res')] },
      ];
    },
    check: S => {
      const L = [608, 918, 921], top = t => S.txt('tot', 8, 10, 84, 12, t, 'res big');
      return [
        { say: 'Three answers for 34 × 27. Only one can be right.', it: [top('34 × 27'), ...S.cards(L, [], 0)] },
        { say: 'Look at the last digits: 4 × 7 = 28. So the answer must end in 8.', it: [top('4 × 7 = 28'), ...S.cards(L, [921], 0)] },
        { say: 'Now the size. It is about 30 × 30 = 900. So 608 is far too small.', it: [top('30 × 30 = 900'), ...S.cards(L, [921, 608], 0)] },
        { say: 'Only 918 is left. You did not have to work it out.', it: [top('34 × 27 = 918'), ...S.cards(L, [921, 608], 918)] },
      ];
    },
    nines: S => {
      const L = [1686, 1786, 1886], ten = (i, t, k) => S.box('t' + i, 10 + i * 20, 9, 18, 12, t, 0, k), one = (t, k) => S.box('o', 70, 9, 18, 12, t, 2, k), top = t => S.txt('tot', 8, 24, 84, 8, t, 'res');
      return [
        { say: '38 is 3 tens and 8.', it: [ten(0, 10), ten(1, 10), ten(2, 10), one(8)] },
        { say: 'Every ten is a nine and 1 left over.', it: [ten(0, '9 + 1'), ten(1, '9 + 1'), ten(2, '9 + 1'), one(8)] },
        { say: 'Throw the nines out. Left over: 1 + 1 + 1 + 8, that is 3 + 8 = 11. And 11 is one more nine and 2.', it: [ten(0, 1, 'hot'), ten(1, 1, 'hot'), ten(2, 1, 'hot'), one(8, 'hot'), top('3 + 8 = 11 → 1 + 1 = 2')] },
        { say: 'So 38 leaves 2. In the same way 47 leaves 2. Then 38 × 47 must leave 2 × 2 = 4.', it: [ten(0, 1, 'dim'), ten(1, 1, 'dim'), ten(2, 1, 'dim'), one(8, 'dim'), top('2 × 2 = 4'), ...S.cards(L, [], 0)] },
        { say: 'Check the answers. Only 1786 leaves 4: 1 + 7 + 8 + 6 = 22, and 2 + 2 = 4.', it: [top('1 + 7 + 8 + 6 = 22 → 4'), ...S.cards(L, [1686, 1886], 1786)] },
      ];
    },
    /* 3.1: fractions */
    fof: S => [
      { say: 'This is 36, the whole bar.', it: S.row(1, () => ({ t: 36 })) },
      { say: 'The bottom number is 3. Cut the bar into 3 equal parts: 36 ÷ 3 = 12.', it: S.row(3, () => ({ t: 12 })) },
      { say: 'The top number is 2. Take two of the parts.', it: S.row(3, i => ({ t: 12, k: i < 2 ? 'hot' : 'dim' })) },
      { say: 'Two parts of 12: 12 × 2 = 24.', it: [...S.row(3, i => ({ t: 12, k: i < 2 ? 'hot' : 'dim' })), S.txt('tot', 8, 40, 84, 7, '12 × 2 = 24', 'res')] },
    ],
    fhalf: S => {
      const half = k => S.box('b0', 8, 20, 41.1, 17, 46, 0, k), q1 = k => S.box('b1', 50, 20, 20.1, 17, 23, 1, k), q2 = k => S.box('b2', 71, 20, 21, 17, 23, 2, k);
      return [
        { say: 'This is 92, the whole bar.', it: [S.box('b0', 8, 20, 84, 17, 92, 0)] },
        { say: 'Cut it in half: 46 and 46.', it: [half(''), S.box('b1', 50, 20, 42, 17, 46, 1)] },
        { say: 'Cut one half in half again: 23 and 23. Each of them is a quarter.', it: [half(''), q1(''), q2('')] },
        { say: 'Three quarters is the half and one quarter: 46 + 23 = 69.', it: [half('hot'), q1('hot'), q2('dim'), S.txt('tot', 8, 40, 84, 7, '46 + 23 = 69', 'res')] },
      ];
    },
    fpct: S => [
      { say: 'The whole bar is 100%.', it: S.row(1, () => ({ t: '100%' })) },
      { say: 'Cut it into 5 equal parts. Each fifth is 100 ÷ 5 = 20%.', it: S.row(5, () => ({ t: '20%' })) },
      { say: '3/5 is three of the five parts.', it: S.row(5, i => ({ t: '20%', k: i < 3 ? 'hot' : 'dim' })) },
      { say: 'Three parts of 20%: 20 × 3 = 60%.', it: [...S.row(5, i => ({ t: '20%', k: i < 3 ? 'hot' : 'dim' })), S.txt('tot', 8, 40, 84, 7, '20 × 3 = 60', 'res')] },
    ],
    fwhole: S => [
      { say: 'The number is hidden. Cut it into 4 quarters.', it: S.row(4, () => ({ t: '?' })) },
      { say: 'Three of the quarters are 36 together.', it: [...S.row(4, i => ({ t: '?', k: i < 3 ? 'hot' : 'dim' })), S.txt('tot', 8, 40, 63, 7, 'these three are 36', 'res')] },
      { say: 'So one quarter is 36 ÷ 3 = 12.', it: [...S.row(4, i => ({ t: i < 3 ? 12 : '?', k: i < 3 ? 'hot' : 'dim' })), S.txt('tot', 8, 40, 63, 7, '36 ÷ 3 = 12', 'res')] },
      { say: 'The last quarter is 12 too. Four quarters: 12 × 4 = 48.', it: [...S.row(4, () => ({ t: 12 })), S.txt('tot', 8, 40, 84, 7, '12 × 4 = 48', 'res')] },
    ],
    /* 3.1: everyday numbers */
    miles: S => {
      const a = S.box('a', 8, 20, 48, 17, 50, 0), h = S.box('h', 57, 20, 24, 17, 25, 1, 'hot'), t = S.box('t', 82, 20, 9, 17, 5, 2, 'hot sm');
      return [
        { say: 'This bar is 50. One mile is about 1.6 km, so we need 1.6 times the bar.', it: [a] },
        { say: 'Add half of it: 25. Now we have 1.5 times.', it: [a, h] },
        { say: 'Add a tenth of it: 5. Now we have 1.6 times.', it: [a, h, t] },
        { say: 'Together: 50 + 25 + 5 = 80 km.', it: [a, h, t, S.txt('tot', 8, 40, 84, 7, '50 + 25 + 5 = 80', 'res')] },
      ];
    },
    temp: S => {
      const a = S.box('a', 8, 20, 22, 17, 20, 0), b = w => S.box('b', 31, 20, w, 17, 20, 1), c = S.box('c', 48, 20, 6, 17, '−4', 3, 'out sm'), d = S.box('d', 56, 20, 34, 17, '+ 32', 2, 'hot');
      return [
        { say: 'This bar is 20°C. One degree Celsius is 1.8 degrees Fahrenheit.', it: [a] },
        { say: 'Double it: 40. That is 2 for each degree, a little too much.', it: [a, b(22)] },
        { say: 'Take a tenth of the 40 off: 40 − 4 = 36. Now it is 1.8 for each degree.', it: [a, b(16), c] },
        { say: 'Fahrenheit shows 32 where Celsius shows 0. Add it: 36 + 32 = 68°F.', it: [a, b(16), c, d, S.txt('tot', 8, 40, 84, 7, '40 − 4 + 32 = 68', 'res')] },
      ];
    },
    lbs: S => {
      const a = S.box('a', 8, 20, 36, 17, 70, 0), b = S.box('b', 45, 20, 36, 17, 70, 1), t = S.box('t', 82, 20, 9, 17, 14, 2, 'hot sm');
      return [
        { say: 'This bar is 70 kg. One kilo is about 2.2 pounds.', it: [a] },
        { say: 'Double it: 140. That is 2 pounds for each kilo.', it: [a, b] },
        { say: 'A tenth of 140 is 14. That is the 0.2 that was still missing.', it: [a, b, t] },
        { say: 'Together: 140 + 14 = 154 pounds.', it: [a, b, t, S.txt('tot', 8, 40, 84, 7, '140 + 14 = 154', 'res')] },
      ];
    },
    h24: S => {
      const am = k => S.box('b0', 8, 20, 41.1, 17, 'first 12 hours', 0, k), pm = (t, k) => S.box('b1', 50, 20, 42, 17, t, 1, k);
      return [
        { say: 'A day has 24 hours. A 12-hour clock starts counting again after the first 12.', it: [am(''), pm('next 12 hours', '')] },
        { say: '19:00 is in the second half. So the first 12 hours have to go.', it: [am('out'), pm('19:00', 'hot')] },
        { say: 'Taking 12 off is easy in two steps: 19 − 2 = 17, then 17 − 10 = 7.', it: [am('out'), pm('19:00', 'hot'), S.txt('tot', 8, 40, 84, 7, '19 − 2 − 10 = 7', 'res')] },
        { say: 'So 19:00 is 7 in the evening.', it: [am('out'), pm('7 pm', 'hot'), S.txt('tot', 8, 40, 84, 7, '19:00 = 7 pm', 'res')] },
      ];
    },
  },
  /* 15% of v, built from 10% and half of it */
  tenth(v, m) {
    const p = v / 10, r = f => this.row(10, f), half = this.box('hf', 8 + 8.4, 20, 3.9, 17, '', 2, 'hot');
    return [
      { say: `This is ${m}${v}. The whole bar is 100%.`, it: this.row(1, () => ({ t: m + v })) },
      { say: `Cut it into 10 equal parts. Each part is 10%, and that is ${m}${p}.`, it: r(() => ({ t: p })) },
      { say: `10% is one part: ${m}${p}.`, it: r(i => ({ t: p, k: i ? 'dim' : 'hot' })) },
      { say: `5% is half a part: ${m}${p / 2}.`, it: [...r(i => ({ t: i === 1 ? '' : p, k: i ? 'dim' : 'hot' })), half] },
      { say: `15% is both together: ${p} + ${p / 2} = ${m}${p + p / 2}.`, it: [...r(i => ({ t: i === 1 ? '' : p, k: i ? 'dim' : 'hot' })), half, this.txt('tot', 8, 40, 84, 7, `${p} + ${p / 2} = ${p + p / 2}`, 'res')] },
    ];
  },
  /* v ÷ small: every "big" holds k of the small ones (5 in 10, 25 in 100) */
  holds(v, small, big, k) {
    const ans = v / small, n = v / big, top = t => this.txt('tot', 8, 6, 84, 8, t, 'res'), bot = t => this.txt('bt', 8, 42, 84, 8, t, 'res');
    return [
      { say: `${v} ÷ ${small} asks: how many ${small}s fit into ${v}?`, it: [top(`${v} ÷ ${small}`), this.box('b0', 30, 19, 40, 17, big, 0)] },
      { say: `Look at one ${big} first. It holds ${k === 2 ? 'two' : 'four'} ${small}s.`, it: [top(`one ${big} = ${k} × ${small}`), ...this.row(k, i => ({ t: small, c: i }), { x: 30, w: 40, y: 19 })] },
      { say: `So there are ${k === 2 ? 'twice' : 'four times'} as many ${small}s as ${big}s. ${v} has ${n} ${big === 10 ? 'tens' : 'hundreds'}.`, it: [top(`${v} = ${n} ${big === 10 ? 'tens' : 'hundreds'}`), ...this.row(k, i => ({ t: small, c: i }), { x: 30, w: 40, y: 19 })] },
      { say: `${n} × ${k} = ${ans}. So ${small} fits ${ans} times.`, it: [top(`${v} = ${n} ${big === 10 ? 'tens' : 'hundreds'}`), ...this.row(k, i => ({ t: small, c: i, k: 'hot' }), { x: 30, w: 40, y: 19 }), bot(`${n} × ${k} = ${ans}`)] },
      { say: `The trick does the same in another order: ${v} × ${k} = ${v * k}, then ÷ ${big} = ${ans}.`, it: [top(`${v} × ${k} = ${v * k}`), ...this.row(k, i => ({ t: small, c: i }), { x: 30, w: 40, y: 19 }), bot(`${v * k} ÷ ${big} = ${ans}`)] },
    ];
  },
  /* a + b on the number line: jump the next round number, then fix it. Or the tens, then the ones */
  plus(a, b) {
    const up = Math.ceil(b / 10) * 10, over = up - b, fix = over > 0 && over <= 3, tens = Math.floor(b / 10) * 10, ones = b - tens, sum = a + b, far = fix ? a + up : sum;
    const lo = Math.floor((a - 6) / 10) * 10, hi = Math.max(far, sum) + 6, N = this.line(lo, hi), res = t => this.txt('tot', 8, 8, 84, 8, t, 'res');
    if (fix) return [
      { say: `Start at ${a}. We want ${b} more.`, it: [N.axis, N.tick('p', a, a, 'hot')] },
      { say: `${b} is almost ${up}. Jump ${up}: that is easy. You land on ${a + up}.`, it: [N.axis, N.tick('p', a), N.tick('q', a + up, a + up, 'hot'), N.hop('h', a, a + up, '+' + up)] },
      { say: `That was ${over} too many. Go ${over} back: ${sum}.`, it: [N.axis, N.tick('p', a), N.tick('q', a + up), N.tick('r', sum, sum, 'hot under'), N.hop('h', a, a + up, '+' + up), N.hop('f', a + up, sum, '−' + over)] },
      { say: `${a} + ${b} = ${sum}.`, it: [N.axis, N.tick('p', a), N.tick('q', a + up), N.tick('r', sum, sum, 'hot under'), N.hop('h', a, a + up, '+' + up), N.hop('f', a + up, sum, '−' + over), res(`${a} + ${up} − ${over} = ${sum}`)] },
    ];
    if (!tens || !ones) return [
      { say: `Start at ${a}. We want ${b} more.`, it: [N.axis, N.tick('p', a, a, 'hot')] },
      { say: `One jump of ${b}: you land on ${sum}.`, it: [N.axis, N.tick('p', a), N.tick('r', sum, sum, 'hot'), N.hop('h', a, sum, '+' + b), res(`${a} + ${b} = ${sum}`)] },
    ];
    return [
      { say: `Start at ${a}. We want ${b} more.`, it: [N.axis, N.tick('p', a, a, 'hot')] },
      { say: `First the tens: jump ${tens}. You land on ${a + tens}.`, it: [N.axis, N.tick('p', a), N.tick('q', a + tens, a + tens, 'hot'), N.hop('h', a, a + tens, '+' + tens)] },
      { say: `Then the ones: ${ones} more. You land on ${sum}.`, it: [N.axis, N.tick('p', a), N.tick('q', a + tens, a + tens, 'under'), N.tick('r', sum, sum, 'hot'), N.hop('h', a, a + tens, '+' + tens), N.hop('f', a + tens, sum, '+' + ones)] },
      { say: `${a} + ${b} = ${sum}.`, it: [N.axis, N.tick('p', a), N.tick('q', a + tens, a + tens, 'under'), N.tick('r', sum, sum, 'hot'), N.hop('h', a, a + tens, '+' + tens), N.hop('f', a + tens, sum, '+' + ones), res(`${a} + ${tens} + ${ones} = ${sum}`)] },
    ];
  },
  /* b − a as the way from a up to b: first to a round number, then the rest */
  upTo(a, b) {
    const size = b - a >= 100 && a % 100 ? 100 : 10, mid = Math.ceil(a / size) * size, one = mid === a || mid >= b, N = this.line(a - (b - a) * 0.08, b + (b - a) * 0.06), res = t => this.txt('tot', 8, 8, 84, 8, t, 'res');
    if (one) return [
      { say: `${b} − ${a} asks: how far is it from ${a} up to ${b}?`, it: [N.axis, N.tick('p', a), N.tick('r', b)] },
      { say: `It is one jump of ${b - a}.`, it: [N.axis, N.tick('p', a), N.tick('r', b), N.hop('h', a, b, '+' + (b - a)), res(`${b} − ${a} = ${b - a}`)] },
    ];
    const near = N.X(mid) - N.X(a) < 13;
    return [
      { say: `${b} − ${a} asks: how far is it from ${a} up to ${b}?`, it: [N.axis, N.tick('p', a), N.tick('r', b)] },
      { say: `First up to the next round number, ${mid}. That is ${mid - a}.`, it: [N.axis, N.tick('p', a, a, near ? 'under' : ''), N.tick('q', mid, mid, 'hot'), N.tick('r', b), N.hop('h', a, mid, '+' + (mid - a))] },
      { say: `Then from ${mid} up to ${b}. That is ${b - mid}.`, it: [N.axis, N.tick('p', a, a, near ? 'under' : ''), N.tick('q', mid), N.tick('r', b, b, 'hot'), N.hop('h', a, mid, '+' + (mid - a)), N.hop('f', mid, b, '+' + (b - mid))] },
      { say: `The whole way: ${mid - a} + ${b - mid} = ${b - a}.`, it: [N.axis, N.tick('p', a, a, near ? 'under' : ''), N.tick('q', mid), N.tick('r', b), N.hop('h', a, mid, '+' + (mid - a)), N.hop('f', mid, b, '+' + (b - mid)), res(`${b} − ${a} = ${b - a}`)] },
    ];
  },

  has: id => !!See.PICS[id],
  of: id => See.PICS[id](See),
  /* a picture for a sum the player typed: a field for times, the number line for plus and minus. null = no picture for this one */
  sum2(x) {
    if (!x || x.err || !x.n || x.n.length !== 2 || x.n.some(v => !Number.isInteger(v) || v < 1)) return null;
    const [a, b] = x.n, tens = v => (v > 10 && v < 100 && v % 10 ? [v - v % 10, v % 10] : [v]);
    if (x.op === '×') { if (Math.max(a, b) < 11 || Math.max(a, b) > 99 || Math.min(a, b) < 2) return null; const [r, c] = a <= b ? [a, b] : [b, a], as = tens(r), bs = tens(c); return as.length * bs.length > 1 ? this.cut(r, c, as, bs) : null; }
    if (x.op === '+') return a >= 10 && b >= 2 && a + b <= 9999 && b <= 999 ? this.plus(Math.max(a, b), Math.min(a, b)) : null;
    if (x.op === '−') return a > b && a - b >= 2 && a <= 9999 ? this.upTo(b, a) : null;
    return null;
  },
};
