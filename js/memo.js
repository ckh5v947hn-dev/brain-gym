'use strict';
/* Memory tricks: three small courses (long numbers, a shopping list, names and faces). Every lesson is a list of pages for the lesson player (lesson.js, steps like in how.js),
   made new each time. After the lessons there is a test that can be played again and again (screens in learnui.js). */
const MEMO = [];
const Memo = {
  of: c => MEMO.find(m => m.id === c),
  key: (c, l) => `mm:${c}:${l}`,
  got: (c, l) => Store.markOf(Memo.key(c, l)) > 0,
  count: c => Memo.of(c).lessons.filter(l => Memo.got(c, l.id)).length,
  next: c => Memo.of(c).lessons.find(l => !Memo.got(c, l.id)),
  best: c => Store.markOf('mb:' + c),
  total: () => MEMO.reduce((n, m) => n + m.lessons.length, 0),
  learned: () => MEMO.reduce((n, m) => n + Memo.count(m.id), 0),
};

/* ==================== numbers: a picture for every digit, two digits are a little scene ==================== */
const DIGIT_PICS = [
  ['🥚', 'egg', 'eggs', 'An egg is round, like a 0.'], ['🕯️', 'candle', 'candles', 'A candle stands straight, like a 1.'], ['🦢', 'swan', 'swans', 'The neck of a swan bends like a 2.'], ['❤️', 'heart', 'hearts', 'Lay a 3 on its side: the top of a heart.'], ['⛵', 'sailboat', 'sailboats', 'A 4 looks like a sail on its mast.'],
  ['🪝', 'hook', 'hooks', 'A 5 ends in a big hook.'], ['🐘', 'elephant', 'elephants', 'A 6 curls up like a trunk.'], ['🪃', 'boomerang', 'boomerangs', 'A 7 has the corner of a boomerang.'], ['⛄', 'snowman', 'snowmen', 'An 8 is two balls, like a snowman.'], ['🎈', 'balloon', 'balloons', 'A 9 is a balloon on a string.'],
];
const DIGIT_DO = ['carries', 'jumps over', 'sits on', 'eats', 'dances with', 'chases', 'hugs', 'throws'];
const digitA = d => `${'aeiou'.includes(DIGIT_PICS[d][1][0]) ? 'an' : 'a'} ${DIGIT_PICS[d][1]}`, capital = s => s[0].toUpperCase() + s.slice(1);
/* '23' -> A swan sits on a heart. The first digit does it, the second one is what it happens to */
const digitScene = s => { const [a, b] = [...s].map(Number); return a === b ? `Two ${DIGIT_PICS[a][2]} dance.` : `${capital(digitA(a))} ${DIGIT_DO[(a * 3 + b) % 8]} ${digitA(b)}.`; };
const digitEmo = s => [...s].map(d => DIGIT_PICS[d][0]);
/* n digits in pairs. No pair twice, no zero at the start */
function makeDigits(n) { const l = []; while (l.length < n / 2) { const p = `${R(l.length ? 0 : 1, 9)}${R(0, 9)}`; if (!l.includes(p)) l.push(p); } return l; }

/* ==================== a list: five places at home, silly things happen there ==================== */
const HOME_WAY = [
  { id: 'door', name: 'Front door', e: '🚪', does: ['hangs on the door handle', 'is stuck in the keyhole', 'lies under the doormat'] },
  { id: 'sofa', name: 'Sofa', e: '🛋️', does: ['sits on the sofa like a guest', 'hides between the cushions', 'sleeps under the blanket'] },
  { id: 'tv', name: 'TV', e: '📺', does: ['reads the news on TV', 'dances on top of the TV', 'plays with the remote'] },
  { id: 'kitchen', name: 'Kitchen', e: '🍳', does: ['takes a bath in the sink', 'cooks soup on the stove', 'sings in the fridge'] },
  { id: 'bed', name: 'Bed', e: '🛏️', does: ['jumps on the bed', 'snores on the pillow', 'hides under the bed'] },
];
const SHOP = [['🥛', 'milk'], ['🍞', 'bread'], ['🧀', 'cheese'], ['🧈', 'butter'], ['🍯', 'honey'], ['🍚', 'rice'], ['☕', 'coffee'], ['🧼', 'soap'], ['🧴', 'shampoo'], ['🪥', 'toothbrush'], ['🍌', 'banana'], ['🥕', 'carrot'], ['🍅', 'tomato'], ['🍋', 'lemon'], ['🍕', 'pizza'], ['🐟', 'fish'],
  ['🍦', 'ice cream'], ['🍫', 'chocolate'], ['🍉', 'watermelon'], ['🌽', 'corn'], ['🥦', 'broccoli'], ['🧅', 'onion'], ['💡', 'light bulb'], ['🔋', 'battery'], ['🧽', 'sponge'], ['🧻', 'toilet paper'], ['🎂', 'cake'], ['🍍', 'pineapple']].map(([e, name]) => ({ e, name }));
const shopDoes = (x, p, k) => `The ${x.name} ${HOME_WAY[p].does[k]}.`;
/* per things at each of the five places: [[thing, thing, thing], ...] */
function makeShop(per) { const l = shuffle(SHOP).slice(0, per * 5); return seqTo(5).map(p => l.slice(p * per, p * per + per)); }

/* ==================== names: a picture for the name, one thing you see on the face ==================== */
/* name, what grows, hides or hangs on the face, picture, m/f/x = who has this name, why */
const NAME_PICS = [
  ['Rose', 'Roses', '🌹', 'f', 'A rose is a flower.'], ['Daisy', 'Daisies', '🌼', 'f', 'A daisy is a flower too.'], ['Olive', 'Olives', '🫒', 'f', 'An olive you can eat.'], ['Robin', 'Robins', '🐦', 'x', 'A robin is a small bird.'], ['Ruby', 'Rubies', '💎', 'f', 'A ruby is a red stone.'], ['Pearl', 'Pearls', '🦪', 'f', 'A pearl comes out of a shell.'],
  ['Penny', 'Pennies', '🪙', 'f', 'A penny is a coin.'], ['Melody', 'Music notes', '🎵', 'f', 'A melody is music.'], ['Stella', 'Stars', '⭐', 'f', 'Stella means star.'], ['Luna', 'Little moons', '🌙', 'f', 'Luna means moon.'], ['Kitty', 'Kittens', '🐱', 'f', 'A kitty is a little cat.'], ['Bella', 'Bells', '🔔', 'f', 'Bella sounds like bell.'],
  ['Shelly', 'Shells', '🐚', 'f', 'Shelly sounds like shell.'], ['Angela', 'Angels', '👼', 'f', 'You can hear an angel in it.'], ['Carla', 'Little cars', '🚗', 'f', 'Carla starts with a car.'], ['Sandy', 'Sandcastles', '🏖️', 'x', 'Sandy like a beach.'],
  ['Mike', 'Microphones', '🎤', 'm', 'A mike is a microphone.'], ['Bill', 'Dollar bills', '💵', 'm', 'A bill is paper money.'], ['Jack', 'Pumpkins', '🎃', 'm', 'Think of a jack-o\'-lantern.'], ['Frank', 'Hot dogs', '🌭', 'm', 'A frank is a hot dog.'], ['Art', 'Paintings', '🖼️', 'm', 'Art hangs on the wall.'], ['Victor', 'Trophies', '🏆', 'm', 'A victor wins a trophy.'],
  ['Barry', 'Berries', '🍓', 'm', 'Barry sounds like berry.'], ['Leo', 'Little lions', '🦁', 'm', 'Leo means lion.'], ['Ray', 'Little suns', '☀️', 'm', 'A ray comes from the sun.'], ['Cliff', 'Rocks', '🪨', 'm', 'A cliff is made of rock.'], ['Herb', 'Green herbs', '🌿', 'm', 'An herb grows in the garden.'], ['Joey', 'Kangaroos', '🦘', 'x', 'A joey is a baby kangaroo.'],
].map(([name, many, e, g, why]) => ({ name, many, e, g, why }));
const FACE_LOOKS = [
  { id: 'curls', say: 'red curly hair', does: 'grow in the red curls' }, { id: 'glasses', say: 'big round glasses', does: 'stick to the big glasses' }, { id: 'beard', say: 'a long beard', does: 'hide in the long beard', g: 'm' }, { id: 'hat', say: 'a green hat', does: 'sit on the green hat' },
  { id: 'mustache', say: 'a big mustache', does: 'swing on the big mustache', g: 'm' }, { id: 'freckles', say: 'a lot of freckles', does: 'hop from freckle to freckle' }, { id: 'rings', say: 'huge earrings', does: 'hang from the huge earrings', g: 'f' }, { id: 'blue', say: 'blue hair', does: 'swim in the blue hair' },
  { id: 'bald', say: 'no hair at all', does: 'slide down the bald head', g: 'm' }, { id: 'bow', say: 'a red bow tie', does: 'pull at the red bow tie' }, { id: 'scarf', say: 'a yellow scarf', does: 'sleep in the yellow scarf' }, { id: 'braids', say: 'two long braids', does: 'climb up the long braids', g: 'f' },
];
const lookOf = id => FACE_LOOKS.find(l => l.id === id), nameIdea = p => `${p.many} ${lookOf(p.look).does}.`;
/* n people: every name and every look only once */
function makePeople(n) {
  for (;;) {
    const names = shuffle(NAME_PICS).slice(0, n), looks = shuffle(FACE_LOOKS).slice(0, n), out = [];
    for (const N of names) { const i = looks.findIndex(l => !l.g || N.g === 'x' || l.g === N.g); if (i < 0) break; out.push({ ...N, look: looks.splice(i, 1)[0].id, skin: R(0, 4), hair: R(0, 3), shirt: R(0, 5), cut: N.g === 'f' ? pick([1, 2]) : 0 }); }
    if (out.length === n && new Set(out.map(p => p.e)).size === n) return shuffle(out);
  }
}
/* a drawn face, 100 × 100 */
function faceSVG(p) {
  const skin = ['#f7d3ba', '#ecb995', '#cf9468', '#a06a47', '#774c33'][p.skin], dark = ['#e3ab8b', '#d3946d', '#b0764c', '#7f4f33', '#583523'][p.skin], L = p.look, shirt = ['#5b7cfa', '#2f9e7a', '#c9527a', '#8a63d2', '#d98032', '#3c8fa8'][p.shirt];
  const hair = L === 'blue' ? '#3f8cff' : L === 'curls' ? '#d9462b' : ['#2d2430', '#5b3b29', '#8d5d34', '#d9ab4d'][p.hair], ink = '#2a2130', cut = L === 'bald' ? -1 : L === 'curls' ? 3 : L === 'braids' ? 4 : L === 'hat' && p.cut === 2 ? 1 : p.cut;
  const s = [];
  if (cut === 1) s.push(`<path d="M25 44C22 14 78 14 75 44L78 78Q50 86 22 78Z" fill="${hair}"/>`);
  if (cut === 2) s.push(`<circle cx="50" cy="12" r="9" fill="${hair}"/>`);
  if (cut === 3) s.push([[29, 30], [24, 42], [25, 55], [71, 30], [76, 42], [75, 55], [36, 21], [50, 17], [64, 21]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${hair}"/>`).join(''));
  if (cut === 4) s.push(`<path d="M27 46q-7 8 -3 17q-6 8 -1 17l4 8 4 -8q5 -9 0 -17q4 -9 0 -17z M73 46q7 8 3 17q6 8 1 17l-4 8 -4 -8q-5 -9 0 -17q-4 -9 0 -17z" fill="${hair}"/><rect x="22" y="77" width="10" height="4" rx="2" fill="#ff5d8f"/><rect x="68" y="77" width="10" height="4" rx="2" fill="#ff5d8f"/>`);
  s.push(`<path d="M14 100C16 82 34 78 50 78S84 82 86 100Z" fill="${shirt}"/><path d="M41 66h18v13q-9 8 -18 0z" fill="${dark}"/>`);                                                     // shoulders and neck
  s.push(`<circle cx="28" cy="49" r="5" fill="${dark}"/><circle cx="72" cy="49" r="5" fill="${dark}"/><path d="M29 42C29 22 71 22 71 42V52C71 66 60 74 50 74S29 66 29 52Z" fill="${skin}"/>`);     // ears and head
  if (cut >= 0) s.push(cut === 3 ? `<path d="M29 40C30 20 70 20 71 40Q50 26 29 40Z" fill="${hair}"/>` : cut === 1 || cut === 4 ? `<path d="M28 44C27 15 73 15 72 44C68 34 58 30 50 27C42 30 32 34 28 44Z" fill="${hair}"/>` : `<path d="M28 42C25 14 75 14 72 42C69 32 62 30 57 31C46 33 36 30 33 31Q29 34 28 42Z" fill="${hair}"/>`);
  s.push(`<path d="M37 41q4 -3 8 -1M55 40q4 -2 8 1" stroke="${L === 'bald' || L === 'curls' ? dark : hair}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="41.500" cy="48" r="2.600" fill="${ink}"/><circle cx="58.500" cy="48" r="2.600" fill="${ink}"/><path d="M50 50q-3 6 1 7" stroke="${dark}" stroke-width="1.800" fill="none" stroke-linecap="round"/>`);
  if (L === 'beard') s.push(`<path d="M29 50C31 58 36 59 41 58Q50 54 59 58C64 59 69 58 71 50C73 72 64 93 50 95C36 93 27 72 29 50Z" fill="${hair}"/><path d="M44 64q6 4 12 0" stroke="#fff" stroke-width="2.400" fill="none" stroke-linecap="round"/>`);
  else s.push(`<path d="M42 63q8 7 16 0" stroke="${p.skin > 2 ? '#3a1f1c' : '#b4483f'}" stroke-width="2.400" fill="none" stroke-linecap="round"/>`);
  if (L === 'mustache') s.push(`<path d="M50 58C45 54 38 57 33 64C40 66 47 65 50 61C53 65 60 66 67 64C62 57 55 54 50 58Z" fill="${p.hair === 3 ? '#8d5d34' : ink}"/>`);
  if (L === 'freckles') s.push([[34, 54], [38, 57], [36, 60], [41, 55], [42, 59], [33, 58], [66, 54], [62, 57], [64, 60], [59, 55], [58, 59], [67, 58], [47, 53], [53, 53]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.300" fill="${p.skin > 2 ? '#3f2417' : '#b5653a'}"/>`).join(''));
  if (L === 'glasses') s.push(`<g fill="rgba(255,255,255,.22)" stroke="#16131f" stroke-width="2.800"><circle cx="40" cy="48" r="9.500"/><circle cx="60" cy="48" r="9.500"/><path d="M49.500 47h1M30.500 46l-3 -1M69.500 46l3 -1"/></g>`);
  if (L === 'rings') s.push(`<g fill="none" stroke="#ffd166" stroke-width="3"><circle cx="26" cy="63" r="8"/><circle cx="74" cy="63" r="8"/></g>`);
  if (L === 'hat') s.push(`<path d="M31 29C31 6 69 6 69 29Z" fill="#2fae62"/><rect x="20" y="27" width="60" height="7" rx="3.500" fill="#23904e"/><rect x="31" y="22" width="38" height="5" fill="#f3f4fb"/>`);
  if (L === 'bow') s.push(`<path d="M50 84L34 76V93ZM50 84L66 76V93Z" fill="#ff4a60"/><circle cx="50" cy="84.500" r="4.200" fill="#c92d43"/>`);
  if (L === 'scarf') s.push(`<path d="M31 74Q50 86 69 74Q74 80 69 86Q50 96 31 86Q26 80 31 74Z" fill="#ffd166"/><path d="M58 86l9 -3 5 17h-11z" fill="#f0b93c"/>`);
  return `<svg class="face" viewBox="0 0 100 100" role="img" aria-label="A face"><rect width="100" height="100" rx="22" fill="#2a315c"/>${s.join('')}</svg>`;
}

/* ==================== the lessons ==================== */
(() => {
  const { Tap, b, row, col, to, pickOne, card } = HW;
  const tiles = l => `<div class="mtls ${l.length === 9 ? 'g3' : ''}">${l.map(([k, html, cls = '']) => b(k, html, 'mtl ' + cls)).join('')}</div>`, ready = `<div class="ho">${b('go', 'I have it', 'ho1 go')}</div>`;
  const thing = x => `<span class="mth"><span>${x.e}</span><small>${x.name}</small></span>`, line = (e, html, cls = '') => `<div class="mline ${cls}"><span>${e}</span><p>${html}</p></div>`, lines = l => `<div class="mlines">${l.join('')}</div>`;
  /* first look at it as long as you like, then it is gone and you answer */
  const recall = (t, p, study, ask, ok, pic, yes, no) => ({ t, p, ask: got => got.length ? ask : `Take all the time you need, then ${HW.tap} “I have it”.`, ok: ['go', ...ok], order: true, pic: got => got.length ? pic(got.slice(1)) : study + ready, yes, no: k => no(k), d: { kind: 'recall' } });

  /* ---------- long numbers ---------- */
  const pairs = l => `<div class="mnum">${l.map(p => `<b>${p}</b>`).join('')}</div>`, emo = p => `<span class="memo2">${digitEmo(p).join('')}</span>`;
  const near = l => { const o = [l.join(' ')]; while (o.length < 3) { const x = l.slice(), i = R(0, x.length - 1); x[i] = Math.random() < 0.5 && x[i][0] !== x[i][1] ? x[i][1] + x[i][0] : x[i][0] + (+x[i][1] + R(1, 8)) % 10; const s = x.join(' '); if (x[0][0] !== '0' && !o.includes(s)) o.push(s); } return shuffle(o); };
  const inPairs = (n, p) => { const l = makeDigits(n), o = near(l); return recall(n > 6 ? 'Now 8 digits. That is 4 pairs.' : 'Say it in pairs, not digit by digit.', p, pairs(l), 'Which number was it?', [l.join('')], () => `<div class="mtls one">${o.map(s => b(s.replace(/ /g, ''), s, 'mtl wide')).join('')}</div>`, 'Pairs are much easier to keep.', () => 'Very close, but one pair is different.'); };
  const picsLesson = from => {
    const set = seqTo(5).map(i => i + from), five = l => l.map(d => [d, DIGIT_PICS[d][0], 'big']), ask = shuffle(set);
    const word = s => [...s].map(d => DIGIT_PICS[d][0]).join(' '), code = shuffle(set).slice(0, 3).join(''), other = [...code].reverse().join(''), third = code[1] + code[0] + code[2];
    return [
      { t: `The pictures for ${from} to ${from + 4}.`, p: 'Every picture looks a bit like its digit. Read them slowly, once.', pic: () => lines(set.map(d => line(DIGIT_PICS[d][0], `<b>${d}</b> ${DIGIT_PICS[d][3]}`, 'mdg'))) },
      ...ask.slice(0, 3).map(d => ({ t: `Which picture is the ${d}?`, pic: got => `<div class="mbig">${got.length ? DIGIT_PICS[d][0] : d}</div>` + tiles(five(set)), ask: `${Tap} the picture.`, ok: [String(d)], yes: DIGIT_PICS[d][3], no: k => `That is the ${k}. ${DIGIT_PICS[k][3]}`, d: { kind: 'digit', v: d } })),
      { t: 'Now the other way round.', p: 'Read the pictures like a number.', pic: () => `<div class="mbig three">${word(code)}</div>` + pickOne(shuffle([code, other, third]).map(s => [s, s])), ask: 'Which number is it?', ok: [code], yes: [...code].map(d => `${capital(DIGIT_PICS[d][1])} is ${d}.`).join(' '), no: 'Look at the first picture again. Which digit is it?', d: { kind: 'code', v: code } },
    ];
  };
  const two = () => { for (;;) { const s = `${R(1, 9)}${R(1, 9)}`; if (s[0] !== s[1]) return s; } }, flip = s => s[1] + s[0];
  const sceneCard = (s, cls = '') => `<span class="mscene ${cls}"><span>${digitEmo(s)[0]}${icon('right', 18)}${digitEmo(s)[1]}</span></span>`;
  const sceneFor = () => { const s = two(), o = shuffle([s, flip(s), s[0] + ((+s[1] + 3) % 9 + 1)].filter((x, i, l) => l.indexOf(x) === i)); return { t: `Which little scene is ${s}?`, p: 'The first digit does something. The second one is who it happens to.', pic: () => `<div class="mbig">${s}</div>` + tiles(o.map(x => [x, sceneCard(x), 'sc'])), ask: `${Tap} the right scene.`, ok: [s], yes: digitScene(s), no: k => k === flip(s) ? `That is ${k}. The first picture is the first digit.` : `That is ${k}.`, d: { kind: 'scene', v: s } }; };
  const numberFor = () => { const s = two(), o = shuffle([s, flip(s), `${s[0]}${(+s[1] + 4) % 10}`].filter((x, i, l) => l.indexOf(x) === i)); return { t: `“${digitScene(s)}”`, p: 'See it in your head for a moment.', pic: () => `<div class="mbig three">${digitEmo(s).join(' ')}</div>` + pickOne(o.map(x => [x, x])), ask: 'Which number is it?', ok: [s], yes: `${capital(DIGIT_PICS[s[0]][1])} is ${s[0]}, ${DIGIT_PICS[s[1]][1]} is ${s[1]}.`, no: k => k === flip(s) ? 'The other way round. Who does it comes first.' : 'Look at the second picture again.', d: { kind: 'scene', v: s } }; };
  const story = n => { const l = makeDigits(n), extra = []; while (extra.length < 3) { const x = `${R(0, 9)}${R(0, 9)}`; if (!l.includes(x) && !extra.includes(x)) extra.push(x); } const o = shuffle([...l, ...extra]);
    return recall(`${n} digits, ${n / 2} scenes.`, 'See them one after the other, like a short film.', lines(l.map(p => line(emo(p), `<b>${p}</b> ${digitScene(p)}`, 'st'))), `${Tap} the pairs in the right order.`, l, got => `<div class="mnum slots">${l.map((p, i) => `<b class="${got[i] ? 'on' : ''}">${got[i] || '?'}</b>`).join('')}</div>` + tiles(o.map(x => [x, x, got.includes(x) ? 'used' : ''])), 'You played the film again in your head. That is the whole trick.', () => 'Not this one. What happened next in your film?'); };
  MEMO.push({
    id: 'num', name: 'Long numbers', icon: 'hash', color: '#8f7bff', goal: 'Remember 12 digits', unit: 'digits', most: 12, blurb: 'Turn digits into little scenes. Your head keeps pictures much better than numbers.',
    test: { name: 'Number test', text: 'It starts with 4 digits and gets longer.', real: 'Try it with a phone number you always look up.' },
    lessons: [
      { id: 'pairs', name: 'Make pairs', text: 'Six digits become three things', make: () => [
        { t: 'Small groups are easier.', p: 'Your head can hold about four things at once. A pair counts as one thing.', pic: () => row(col(card('492718'), 'six things', 'hard'), to, col(card('49 27 18'), 'three things', 'easy')), say: 'So cut every long number into pairs.' }, inPairs(6, 'For 38 51 72, say: thirty-eight, fifty-one, seventy-two.'), inPairs(8, 'Take your time.')] },
      { id: 'low', name: 'Pictures for 0 to 4', text: 'Egg, candle, swan, heart, sailboat', make: () => picsLesson(0) },
      { id: 'high', name: 'Pictures for 5 to 9', text: 'Hook, elephant, boomerang, snowman, balloon', make: () => picsLesson(5) },
      { id: 'scene', name: 'Two digits, one scene', text: 'The first one does it, the second one gets it', make: () => [
        { t: 'Two digits become a little scene.', p: 'The first digit does something with the second one. The sillier, the better.', pic: () => `<div class="mbig">42</div>` + lines([line(emo('42'), `${digitScene('42')}`, 'st')]), say: 'For 24 the swan would do it, not the sailboat.' }, sceneFor(), numberFor(), sceneFor(), numberFor()] },
      { id: 'story', name: 'Play the film', text: 'Scene after scene, in the right order', make: () => [
        { t: 'A long number is a short film.', p: 'One scene for every pair. Later you just play the film again.', pic: () => lines(['27', '41', '83'].map(p => line(emo(p), `<b>${p}</b> ${digitScene(p)}`, 'st'))), say: 'Do not read it only. Really see it for a second.' }, story(6), story(8)] },
    ],
  });

  /* ---------- a shopping list ---------- */
  const route = (got, l = HOME_WAY) => `<div class="mroute">${l.map((p, i) => `<span class="${got === i ? 'on' : ''}"><b>${p.e}</b><small>${p.name}</small></span>`).join('')}</div>`;
  const placeTiles = () => shuffle(HOME_WAY).map(p => [p.id, thing(p)]);
  const shopRecall = (n, per, t) => { const L = makeShop(per).slice(0, n), flat = L.flat(), extra = shuffle(SHOP.filter(x => !flat.includes(x))).slice(0, 3), o = shuffle([...flat, ...extra]);
    return recall(t, 'Walk through your home in your head and see every silly thing.', lines(L.map((l, p) => line(HOME_WAY[p].e, l.map((x, k) => `${x.e} ${shopDoes(x, p, k)}`).join('<br>'), 'st'))), `Walk again. ${Tap} the things in the same order.`, flat.map(x => x.name), got => { const at = Math.min(n - 1, Math.floor(got.length / per)); return route(got.length === flat.length ? -1 : at, HOME_WAY.slice(0, n)) + tiles(o.map(x => [x.name, thing(x), got.includes(x.name) ? 'used' : ''])); }, 'You did not learn a list. You took a walk.', () => 'Not here. What did you see at this place?'); };
  const links = () => { const l = shuffle([['milk', 'The milk pours out of the TV.', 'TV', '🥛'], ['cheese', 'You sleep on a bed of warm cheese.', 'bed', '🧀'], ['fish', 'A fish drives your car.', 'car', '🐟'], ['bread', 'You wear two loaves of bread as shoes.', 'shoes', '🍞'], ['honey', 'Honey runs out of the shower.', 'shower', '🍯'], ['corn', 'You brush your hair with corn.', 'hair', '🌽']]).slice(0, 3), ask = shuffle(l);
    return recall('Three silly pictures.', 'See each one for two seconds.', lines(l.map(x => line(x[3], x[1], 'st'))), `What was it with the ${ask[0][2]}? And then with the ${ask[1][2]}?`, [ask[0][0], ask[1][0]], got => `<div class="mask">${got.length > 1 ? 'Both right' : `What was it with the <b>${ask[got.length][2]}</b>?`}</div>` + tiles(l.map(x => [x[0], thing({ e: x[3], name: x[0] })])), 'One look was enough. That is how strong silly pictures are.', () => 'No, that was in another picture.'); };
  const silly = () => { const [a, z] = pick([['An onion plays the guitar.', 'An onion lies on a plate.'], ['A giant banana calls you on the phone.', 'A banana lies next to the phone.'], ['The soap jumps into your coffee.', 'The soap is in the bathroom.']]); return { t: 'Which picture will you still see tomorrow?', p: 'You must remember this thing later.', pic: () => `<div class="mtls one">${shuffle([b('a', a, 'mtl wide'), b('z', z, 'mtl wide')]).join('')}</div>`, ask: `${Tap} the better picture.`, ok: ['a'], yes: 'It is big, it moves, and it makes no sense. Your head loves that.', no: 'That one is normal. Your head forgets normal things.', d: { kind: 'pick' } }; };
  const nextPlace = () => { const i = R(0, 3); return { t: `You stand at: ${HOME_WAY[i].name}. Where do you go next?`, p: 'The way through your home is always the same.', pic: () => `<div class="mbig">${HOME_WAY[i].e}</div>` + tiles(shuffle(HOME_WAY.filter((_, k) => k !== i)).map(p => [p.id, thing(p)])), ask: `${Tap} the next place.`, ok: [HOME_WAY[i + 1].id], yes: `${HOME_WAY[i].name}, then ${HOME_WAY[i + 1].name === 'TV' ? 'TV' : HOME_WAY[i + 1].name.toLowerCase()}.`, no: 'Walk it once more from the front door.', d: { kind: 'place', i } }; };
  MEMO.push({
    id: 'list', name: 'Shopping list', icon: 'home', color: '#3ddc97', goal: 'Remember 15 things', unit: 'things', most: 15, blurb: 'Put silly pictures into your own home. Then walk through it and pick everything up.',
    test: { name: 'Shopping test', text: '5, 10 or 15 things. No paper.', real: 'Try it with your next real shopping list.' },
    lessons: [
      { id: 'silly', name: 'Make it silly', text: 'Why your head keeps strange pictures', make: () => [
        { t: 'Your head forgets words. It keeps pictures.', p: 'Most of all it keeps pictures that are big, moving and silly.', pic: () => row(col(card('🥛', 'emo'), 'boring', 'hard'), to, col(card('🥛📺', 'emo'), 'silly', 'easy')), say: 'Not “milk”, but “the milk pours out of the TV”.' }, silly(), links()] },
      { id: 'walk', name: 'Five places at home', text: 'A walk you never forget', make: () => { const l = placeTiles(); return [
        { t: 'Take a walk through a home.', p: 'You come in at the front door and end in bed. Always in this order.', pic: () => route(-1), say: 'Think of your own door, your own sofa, your own TV.' },
        recall('Five places, one way.', 'Walk it in your head, from the door to the bed.', route(-1), `${Tap} the places in the right order.`, HOME_WAY.map(p => p.id), got => tiles(l.map(([k, h]) => [k, h, got.includes(k) ? 'used' : ''])), 'Now you have five places where you can put things.', () => 'Not yet. Where do you come first?'), nextPlace()]; } },
      { id: 'one', name: 'One thing at each place', text: 'Remember 5 things in order', make: () => [
        { t: 'Now put one thing at every place.', p: 'Something silly happens with it there.', pic: () => lines([line('🚪', '🍌 The banana hangs on the door handle.', 'st'), line('🛋️', '🥛 The milk sits on the sofa like a guest.', 'st')]), say: 'Later you walk by, and there it is.' }, shopRecall(3, 1, 'Three things first.'), shopRecall(5, 1, 'Now all five places.')] },
      { id: 'three', name: 'Three things at each place', text: 'This is how 15 things fit in', make: () => [
        { t: 'There is room for three at every place.', p: 'Each one has its own spot there. So nothing gets mixed up.', pic: () => lines([line('🛋️', '🥛 The milk sits on the sofa like a guest.<br>🔋 The battery hides between the cushions.<br>🍕 The pizza sleeps under the blanket.', 'st')]), say: '5 places and 3 things each: that makes 15.' }, shopRecall(2, 3, 'Six things at two places.')] },
    ],
  });

  /* ---------- names and faces ---------- */
  const person = (p, idea = true) => `<div class="mperson">${faceSVG(p)}<b>${p.name} ${p.e}</b>${idea ? `<p>${nameIdea(p)}</p>` : ''}</div>`;
  const nameAsk = p => { const l = [p, ...shuffle(NAME_PICS.filter(x => x !== p))], o = shuffle(l.slice(0, 4)); return { t: `What do you see when you hear ${p.name}?`, pic: () => `<div class="mbig name">${p.name}</div>` + tiles(o.map(x => [x.name, x.e, 'big'])), ask: `${Tap} the picture for the name.`, ok: [p.name], yes: p.why, no: k => `That is for ${k}. ${NAME_PICS.find(x => x.name === k).why}`, d: { kind: 'name' } }; };
  const lookAsk = p => { const o = shuffle([p.look, ...shuffle(FACE_LOOKS.filter(l => l.id !== p.look)).slice(0, 2).map(l => l.id)]); return { t: 'What do you see first?', p: 'Pick the one thing that this face has and others do not.', pic: () => `<div class="mperson">${faceSVG(p)}</div>` + `<div class="mtls one">${o.map(k => b(k, capital(lookOf(k).say), 'mtl wide')).join('')}</div>`, ask: `${Tap} what stands out.`, ok: [p.look], yes: `Right, ${lookOf(p.look).say}. That is your hook for the name.`, no: 'Look again. This face does not have that.', d: { kind: 'look' } }; };
  const meet = n => { const P = makePeople(n), q = shuffle(P), extra = shuffle(NAME_PICS.filter(x => !P.some(p => p.name === x.name))).slice(0, 2), o = shuffle([...P, ...extra].map(p => p.name));
    return recall(`Meet ${n === 2 ? 'two' : 'four'} new people.`, 'Look at the face, see the silly picture on it, and say the name.', `<div class="mpeople n${n}">${P.map(p => person(p)).join('')}</div>`, 'Who is this?', q.map(p => p.name), got => `<div class="mperson">${faceSVG(q[Math.min(got.length, n - 1)])}<b>${got.length === n ? q[n - 1].name : '?'}</b></div>` + tiles(o.map(x => [x, x, got.includes(x) ? 'used nm' : 'nm'])), 'You know them all by name.', () => 'No. What did you see on this face?'); };
  MEMO.push({
    id: 'names', name: 'Names and faces', icon: 'who', color: '#ff8a4d', goal: 'Remember 8 new people', unit: 'names', most: 8, blurb: 'Turn the name into a picture and hang it on the face. Next time you look, the name is there.',
    test: { name: 'Party test', text: 'You meet 4, 6 or 8 new people.', real: 'Try it with the next person you meet.' },
    lessons: [
      { id: 'pic', name: 'A name is a picture', text: 'Rose, Mike, Bill, Kitty', make: () => { const l = [NAME_PICS[0], NAME_PICS.find(x => x.name === 'Mike'), NAME_PICS.find(x => x.name === 'Barry'), NAME_PICS.find(x => x.name === 'Leo')]; return [
        { t: 'Many names are pictures already.', p: 'Others sound like something. Take the first thing you think of.', pic: () => lines(l.map(x => line(x.e, `<b>${x.name}</b> ${x.why}`, 'mdg'))), say: 'There is no wrong picture. Your first idea is the best.' }, ...shuffle(NAME_PICS.filter(x => !l.includes(x))).slice(0, 3).map(nameAsk)]; } },
      { id: 'look', name: 'What do you see first?', text: 'One thing on every face', make: () => { const p = { ...makePeople(1)[0], look: 'glasses' }; return [
        { t: 'Every face has something that stands out.', p: 'Hair, glasses, a beard, a smile. Take the first thing you notice.', pic: () => `<div class="mperson">${faceSVG(p)}</div>`, say: 'Here it is easy: big round glasses.' }, ...makePeople(3).map(lookAsk)]; } },
      { id: 'both', name: 'Put them together', text: 'Hang the picture on the face', make: () => { const p = { ...NAME_PICS[0], look: 'glasses', skin: 1, hair: 1, shirt: 0, cut: 1 }; return [
        { t: 'Now hang the name on the face.', p: 'Let something silly happen, right where you look first.', pic: () => person(p), say: 'Next time you see the glasses, you see the roses too.' }, meet(2), meet(2)]; } },
      { id: 'four', name: 'Meet four people', text: 'And say the name out loud', make: () => [
        { t: 'Two more things help a lot.', p: 'They work with every new person you meet.', pic: () => lines([line('👋', '<b>Say it at once.</b> “Nice to meet you, Rose.”', 'mdg'), line('🚪', '<b>Say it again when you leave.</b> “Bye, Rose.”', 'mdg')]), say: 'Now you hear it, you see it, and you said it.' }, meet(4)] },
    ],
  });
})();
