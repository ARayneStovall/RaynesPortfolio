// The Brooklyn Bridge from the Brooklyn side: a stone tower close on the left,
// the deck running back to the far tower, lower Manhattan behind it, then the
// river, and trees up front.
// The drawing is a map of "col,row" to color name; row 0 is the bottom.

function noise(a, b){
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
const lerp = (from, to, t) => from + (to - from) * t;

// across(f): the column at fraction f of the drawing. k scales widths, which are
// given in stitches. Heights are fractions of the drawing's height.
export function manhattanView({ cols, rows, k, across }){
  const cells = new Map();
  const put = (c, r, kind) => cells.set(Math.round(c) + ',' + Math.round(r), kind);
  const up = h => Math.round(h * rows);
  const half = w => Math.max(0, Math.round((w * k - 1) / 2));
  const horizon = up(0.19);   // where the far shore meets the river

  // a centred block from one height to another; paint(x, r) may recolor a stitch
  const block = (c, w, from, to, paint = 'city') => {
    const s = half(w);
    for (let x = -s; x <= s; x++){
      for (let r = up(from); r < up(to); r++){
        put(c + x, r, typeof paint === 'string' ? paint : paint(x, r, s));
      }
    }
  };
  const peak = (c, w, from, to, kind) => {
    const a = up(from), b = up(to), s = half(w);
    for (let r = a; r < b; r++){
      const t = Math.round(s * (1 - (r - a) / (b - a)));
      for (let x = -t; x <= t; x++) put(c + x, r, kind);
    }
  };
  const needle = (c, from, to, kind = 'city2') => {
    for (let r = up(from); r < up(to); r++) put(c, r, kind);
  };
  const stripes = (x, r) => (x + 60) % 3 === 0 ? 'city2' : 'city';
  const pale = (x, r) => (x + 60) % 3 === 0 ? 'city' : 'pale';
  const deep = (x, r) => (x + 60) % 3 === 0 ? 'city2' : 'deep';

  // --- lower Manhattan ---
  // a hazy row behind, then a crowded nearer one
  for (let c = 0; c < cols; ){
    const w = 3 + Math.floor(noise(c, 1) * 4), h = 0.28 + noise(c, 2) * 0.16;
    for (let x = 0; x < w; x++) for (let r = horizon; r < up(h); r++) put(c + x, r, 'far');
    c += w + (noise(c, 3) > 0.6 ? 1 : 0);
  }
  const base = 0.19;
  [[0.04,11,0.39,pale],[0.095,7,0.47,stripes],[0.29,9,0.44,stripes],[0.345,7,0.36,pale],
   [0.385,9,0.50,'steel'],[0.425,7,0.41,deep],[0.775,9,0.50,pale],[0.83,7,0.40,'steel'],
   [0.875,11,0.45,deep],[0.93,7,0.53,stripes],[0.97,9,0.38,pale]]
    .forEach(([f, w, h, paint]) => block(across(f), w, base, h, paint));

  // 70 Pine
  let c = across(0.462);
  block(c, 9, base, 0.46, deep);
  block(c, 7, 0.46, 0.53, deep);
  block(c, 3, 0.53, 0.58, stripes);
  needle(c, 0.58, 0.64);

  // 40 Wall Street
  c = across(0.498);
  block(c, 9, base, 0.47, pale);
  peak(c, 9, 0.47, 0.57, 'trim');
  needle(c, 0.57, 0.62);

  // 4 World Trade
  block(across(0.535), 8, base, 0.57, (x, r, s) => x === s ? 'city' : 'steel');

  // One World Trade: long triangles of glass, then the mast
  c = across(0.575);
  const from = up(base), roof = up(0.71);
  for (let r = from; r < roof; r++){
    const t = (r - from) / (roof - from), s = Math.round(half(13) * (1 - 0.45 * t));
    for (let x = -s; x <= s; x++){
      put(c + x, r, Math.abs(x) <= s * t ? 'city2' : x < 0 ? 'steel' : 'city');
    }
  }
  block(c, 7, 0.71, 0.725, 'trim');
  needle(c, 0.725, 0.82);

  // Woolworth
  c = across(0.735);
  block(c, 9, base, 0.44, pale);
  peak(c, 7, 0.44, 0.53, 'trim');
  needle(c, 0.53, 0.56, 'trim');

  // 8 Spruce: its rippled steel
  block(across(0.705), 9, base, 0.66,
    (x, r) => (x + 60 + Math.round(1.6 * Math.sin(r / 4))) % 3 === 0 ? 'city2' : 'steel');

  // --- the East River ---
  for (let x = 0; x < cols; x++){
    for (let r = 0; r < horizon; r++){
      cells.delete(x + ',' + r);
      if (noise(x >> 2, r) > 0.34) put(x, r, noise(x >> 3, r + 40) > 0.82 ? 'foam' : 'water');
    }
    put(x, horizon, 'city2');
  }

  const sprite = (lines, key, col, row) => lines.forEach((line, y) => [...line].forEach((mark, x) => {
    if (mark !== '.') put(col + x - (line.length >> 1), row + lines.length - 1 - y, key[mark]);
  }));
  // boats and their wakes
  const boat = (f, row, hull) => {
    const x = across(f);
    sprite(['.....cc......', '...ccccccc...', '...cwcwcwc...', 'hhhhhhhhhhhhh', '.hhhhhhhhhhh.', '..hhhhhhhhh..'],
      { c:'joint', w:'foam', h:hull }, x, row);
    for (let i = 8; i < 24; i += 1) put(x - i, row + (i % 4 === 0 ? 1 : 0), 'foam');
  };
  boat(0.385, up(0.095), 'city2');
  boat(0.57, up(0.045), 'red');
  boat(0.765, up(0.085), 'mortar');
  boat(0.875, up(0.12), 'city2');

  // --- the bridge ---
  const [near, far] = [0.175, 0.645].map(across);
  const top = [up(0.95), up(0.61)];
  const road = [[0, up(0.36)], [near, up(0.355)], [far, up(0.29)], [cols, up(0.265)]];
  const deck = x => {
    const i = x < near ? 0 : x < far ? 1 : 2;
    const [[x0, y0], [x1, y1]] = [road[i], road[i + 1]];
    return Math.round(lerp(y0, y1, (x - x0) / Math.max(x1 - x0, 1)));
  };
  const landing = across(0.79);   // where the far cable comes down

  // main cables and the hangers beneath them
  for (let x = 0; x <= landing; x++){
    const low = deck(x);
    let y;
    if (x < near) y = lerp(up(0.56), top[0], Math.pow(x / near, 1.8));
    else if (x <= far){
      const u = (x - near) / (far - near);
      y = lerp(low + 3, lerp(top[0], top[1], u), Math.pow(Math.abs(2 * u - 1), 1.8));
    } else y = lerp(low, top[1], Math.pow((landing - x) / (landing - far), 1.6));
    put(x, y, 'cable');
    if (x < (near + far) / 2) put(x, y - 1, 'cable');
    if (x % 3 === 0) for (let r = low + 2; r < y - 1; r += x < (near + far) / 2 ? 1 : 2) put(x, r, 'cable');
  }
  // the web of diagonal stays
  const stays = (t, s, peakRow, reaches) => {
    for (const side of [-1, 1]){
      for (const reach of reaches){
        const end = t + side * Math.round(s * reach), span = Math.abs(end - t) - s;
        for (let i = 0; i <= span; i++) put(t + side * (s + i), lerp(peakRow - 2, deck(end), i / span), 'cable');
      }
    }
  };
  stays(near, half(31), top[0], [1.8, 2.5, 3.3]);
  stays(far, half(13), top[1], [2, 3]);

  // the deck: a deep steel truss up close, a thin line far away
  for (let x = 0; x < cols; x++){
    const low = deck(x), thick = x < across(0.34) ? 6 : x < across(0.52) ? 4 : x < far ? 3 : 2;
    for (let i = 0; i < thick; i++){
      const rail = i === 0 || i === thick - 1;
      if (rail || (x + i) % 4 === 0 || (x - i + 400) % 4 === 0) put(x, low - i + 1, 'truss');
    }
  }

  // a stone tower with two tall pointed arches
  const tower = (t, width, topRow, foot) => {
    const s = half(width), road = deck(t), spring = road + (topRow - road) * 0.64;
    for (let x = -s; x <= s; x++){
      for (let r = foot; r < topRow; r++){
        // distance from the middle of the nearer arch, 1 at its jamb
        const off = Math.abs(Math.abs(x) - s * 0.46) / (s * 0.27);
        if (off < 1 && r > road + 1 && r < spring + (topRow - road) * 0.2 * (1 - Math.pow(off, 1.5))){
          if (r > horizon + 2) cells.delete((t + x) + ',' + r);
          continue;
        }
        const rim = off < 1.35 && r > road && r < spring + (topRow - road) * 0.27 * (1 - Math.pow(off / 1.35, 1.5));
        const joint = r % 4 === 0 || (x + Math.floor(r / 4) * 3 + 60) % 7 === 0;
        put(t + x, r, rim || joint || Math.abs(x) === s ? 'joint' : 'granite');
      }
    }
    // cornice, and the pier's step out below the deck
    for (let x = -s - 1; x <= s + 1; x++){
      put(t + x, topRow, 'joint');
      put(t + x, topRow - 3, 'joint');
      for (let r = foot; r < road - 6; r++) if (!cells.has((t + x) + ',' + r) || Math.abs(x) > s) put(t + x, r, 'joint');
    }
    for (let x = -s; x <= s; x++) put(t + x, topRow + 1, 'granite');
  };
  tower(near, 31, top[0], up(0.06));
  tower(far, 13, top[1], up(0.14));
  // the flag
  needle(near, 0.95 + 2 / rows, 1.05, 'mortar');
  for (let x = 1; x <= 4; x++) for (let r = 0; r < 3; r++) put(near + x, up(1.05) - 1 - r, 'red');
  // reflections
  for (const [t, w, foot] of [[near, 31, up(0.06)], [far, 13, up(0.14)]]){
    for (let r = 0; r < foot; r++) for (let x = -half(w); x <= half(w); x += 2) if (noise(x + t, r) > 0.45) put(t + x, r, 'joint');
  }

  // --- treetops along the bottom corners ---
  const crown = (f, row, rx, ry, kind) => {
    const cx = across(f), a = rx * Math.max(k, 0.6);
    for (let x = Math.floor(cx - a); x <= cx + a; x++){
      for (let r = Math.floor(row - ry); r <= row + ry; r++){
        if (r >= 0 && ((x - cx) / a) ** 2 + ((r - row) / ry) ** 2 <= 1 - 0.45 * noise(x, r)) put(x, r, kind);
      }
    }
  };
  [[0.015,3,12,9,'leaf2'],[0.065,1,11,8,'leaf'],[0.11,2,9,6,'leaf2'],[0.255,0,10,7,'leaf'],[0.30,1,8,5,'leaf2'],
   [0.945,1,10,6,'leaf2'],[0.99,3,12,8,'leaf']].forEach(([f, row, rx, ry, kind]) => crown(f, row, rx, ry, kind));

  return cells;
}
