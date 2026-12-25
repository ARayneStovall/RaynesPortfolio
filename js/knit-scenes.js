// Flat knitted scenery for the footer: Central Park. Same V stitch as
// the hero's skyline, drawn on a 2D canvas, so it needs no Three.js or WebGL.

import { deepen } from './knit-shade.js';

const PW = 8, PH = 7;   // one stitch, in pixels

const COLORS = {
  light: { trim:'#8D9F8F', glass:'#D9B45F', wood:'#A9906A', iron:'#5F7564',
           leaf:'#7FA587', leaf2:'#A6C2AA', trunk:'#9C8763', water:'#93C2D8', grass:'#B9CCBB',
           duck:'#C9A24C', beak:'#B9783F', snow:'#A9BFC4',
           city:'#9DB9CF', lawn:'#C9D9B4', stone:'#C29872', path:'#DDD3BF', red:'#B9684F',
           span:'#8A5F42', field:'#E1E9E9', leaf3:'#5C8767', bark:'#7E6B4C', mortar:'#8F6A50', slate:'#56705F',
           amber:'#D9A441', amber2:'#EBC877', amber3:'#B9822F', rust:'#C4673F', rust2:'#DD9470', rust3:'#9E4A32',
           rose:'#D68C9A', rose2:'#EBB9C0', rose3:'#B5667A' },
  dark:  { trim:'#4C5F52', glass:'#D6B36A', wood:'#5E4F37', iron:'#6B8573',
           leaf:'#3F6A4E', leaf2:'#2F4B39', trunk:'#5A4C35', water:'#2E474C', grass:'#2F4739',
           duck:'#B8964E', beak:'#A5713F', snow:'#C5D0C8',
           city:'#223029', lawn:'#37503A', stone:'#6E6A5C', path:'#3A362C', red:'#8F5140',
           span:'#B3AA92', field:'#64757A', leaf3:'#284031', bark:'#43372A', mortar:'#4C493F', slate:'#7C9486',
           amber:'#8F6C2C', amber2:'#6E5526', amber3:'#A8833A', rust:'#85462F', rust2:'#683A2B', rust3:'#A0573A',
           rose:'#855260', rose2:'#66404C', rose3:'#9C6272' }
};

const DUCK = ['....dd..', '....ddb.', 'd...dd..', 'ddddddd.', '.ddddd..'];
const PARK = 0.62;   // the footer is seen from further off, so its stitches are smaller
const PERSON = ['.h.', 'ccc', '.c.', 'i.i'];
const ROWBOAT = ['...h.....', '...cc....', 'wwwwwwwww', '.wwwwwww.'];
const CARRIAGE = [
  '.iiii............',
  'iccccc.........tt',
  'icccccc...h...ttt',
  '.ccccccc..tttttt.',
  '..i...i...tttttt.',
  '.i.i.i.i..t.t..t.',
  '..i...i...t.t..t.'
];

function noise(a, b){
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// A picture is a map of "col,row" to color name; row 0 is the ground
function picture(){
  const cells = new Map();
  const put = (c, r, kind) => cells.set(Math.round(c) + ',' + Math.round(r), kind);
  const rect = (c, r, w, h, kind) => {
    for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) put(c + i, r + j, kind);
  };
  const oval = (cx, cy, rx, ry, kind, ragged = 0) => {
    for (let c = Math.floor(cx - rx); c <= cx + rx; c++){
      for (let r = Math.floor(cy - ry); r <= cy + ry; r++){
        const d = ((c - cx) / rx) ** 2 + ((r - cy) / ry) ** 2;
        if (d <= 1 - ragged * noise(c, r)) put(c, r, kind);
      }
    }
  };
  const map = (rows, key, c, r) => rows.forEach((line, y) => [...line].forEach((mark, x) => {
    if (mark !== '.') put(c + x, r + rows.length - 1 - y, key[mark]);
  }));
  return { cells, put, rect, oval, map, middle: 0 };
}

// Belvedere Castle; c is its left edge
function belvedere(p, c, snowy){
  const roof = snowy ? 'snow' : 'slate';
  // coursed stonework with a notched parapet
  const wall = (x, r, w, h) => {
    for (let i = 0; i < w; i++){
      for (let j = 0; j < h; j++){
        const joint = j % 3 === 2 || (i + Math.floor(j / 3) * 2) % 5 === 0 && noise(i + x, j) > 0.4;
        p.put(c + x + i, r + j, joint ? 'mortar' : 'stone');
      }
    }
    p.rect(c + x - 1, r + h, w + 2, 1, 'mortar');
    for (let i = -1; i <= w; i += 3) p.rect(c + x + i, r + h + 1, 2, 2, 'stone');
    if (snowy) for (let i = -1; i <= w; i += 3) p.rect(c + x + i, r + h + 3, 2, 1, 'snow');
  };
  // an arched window with a lit pane
  const arch = (x, r, h) => {
    p.rect(c + x, r, 3, h, 'iron');
    p.rect(c + x + 1, r + 1, 1, h - 1, 'glass');
    p.put(c + x + 1, r + h, 'iron');
    p.rect(c + x - 1, r - 1, 5, 1, 'mortar');
  };
  const spire = (x, r, w) => {
    for (let i = 0; w - i * 2 > 0; i++) p.rect(c + x + i, r + i * 2, w - i * 2, 2, roof);
  };

  wall(5, 33, 16, 10);          // main hall
  wall(19, 33, 9, 13);          // tower
  wall(27, 33, 4, 17);          // stair turret
  for (const x of [7, 12]) arch(x, 36, 5);
  arch(17, 33, 7);              // door
  arch(22, 37, 4);
  arch(22, 43, 3);
  for (const r of [39, 44]) p.rect(c + 28, r, 1, 3, 'iron');
  spire(19, 49, 9);
  spire(27, 53, 5);
  // mast and flag
  p.rect(c + 23, 59, 1, 5, 'iron');
  p.rect(c + 24, 61, 4, 3, 'red');
  p.rect(c + 28, 62, 2, 1, 'red');

  // the open wooden pavilion on the terrace
  for (const x of [-4, 0, 3]) p.rect(c + x, 33, 1, 8, 'trunk');
  p.rect(c - 5, 37, 10, 1, 'trunk');
  for (let i = 0; i < 4; i++) p.rect(c - 6 + i * 2, 41 + i, 12 - i * 4 + 1, 1, snowy ? 'snow' : 'red');
  // terrace wall along the front
  p.rect(c - 7, 32, 40, 1, 'mortar');
  for (let x = -7; x < 33; x += 2) p.put(c + x, 33, 'stone');
}

// A larger tree: flared trunk, limbs, and a crown of clumps in three greens
// hue is the yarn family of the crown: leaf, amber, rust or rose
// full: a dense crown, for the trees seen up close
function grove(p, c, base, size, snowy, hue = 'leaf', full = false){
  const trunk = Math.round(size * 1.15), thick = Math.max(1, Math.round(size / 9));
  // the trunk leans in from the screen's edge, tapers, and has furrowed bark
  const lean = (noise(size, c) * 0.5 + 0.5) * size * 0.14 * (c < p.middle ? 1 : -1);
  const bend = r => {
    const t = Math.min(r / trunk, 1);
    return lean * t * t + Math.sin(t * 5 + c) * size * 0.02;
  };
  for (let r = 0; r <= trunk; r++){
    const half = Math.round(thick * (1.15 - 0.3 * r / trunk)) + Math.max(0, 3 - r);
    for (let x = -half; x <= half; x++){
      const furrow = noise(x + c, Math.floor((r + x * 2) / 5));
      p.put(c + x + bend(r), base + r, furrow > 0.62 || x > half * 0.5 ? 'bark' : 'trunk');
    }
  }
  // limbs curve upward from the trunk
  const limb = (from, dx, dy) => {
    const steps = Math.max(Math.abs(dx), Math.abs(dy), 1);
    for (let i = 0; i <= steps; i++){
      const t = i / steps;
      const x = c + bend(from) + dx * t, y = base + from + dy * Math.pow(t, 1.4);
      // thick where it leaves the trunk, thinning to a twig
      const girth = Math.max(1, Math.round(thick * 1.1 * (1 - t)));
      for (let w = 0; w < girth; w++) p.put(x + w - (girth >> 1), y, w > girth / 2 ? 'bark' : 'trunk');
    }
  };
  // the trunk carries on up into the crown
  const top = Math.round(size * 2.3);
  for (let r = trunk + 1; r <= top; r++){
    const half = Math.round(thick * 0.85 * (1 - (r - trunk) / (top - trunk)));
    for (let x = -half; x <= half; x++) p.put(c + x + lean, base + r, x > half * 0.4 ? 'bark' : 'trunk');
  }
  // [across, up, radius, color], back clumps first
  const clumps = [
    [-0.75,1.45,0.36,'leaf3'], [0.8,1.55,0.36,'leaf3'], [0.05,1.9,0.42,'leaf3'],
    [-0.35,2.2,0.36,'leaf'], [0.45,2.15,0.36,'leaf'], [0.95,1.15,0.27,'leaf'], [-0.95,1.05,0.27,'leaf'],
    [0,2.65,0.33,'leaf'], [-0.75,1.95,0.26,'leaf'], [-0.15,1.45,0.24,'leaf'],
    [-0.45,2.35,0.18,'leaf2'], [-0.1,2.78,0.17,'leaf2'], [-0.85,1.6,0.18,'leaf2'], [0.35,2.3,0.16,'leaf2']
  ];
  // a limb reaches into each of the main clumps
  for (const [ax, up] of clumps.slice(0, 10)){
    // stop well inside the clump, so no bare tip pokes out past the leaves
    const from = Math.round(Math.min(trunk, size * up * 0.55));
    // limbs toward the outer clumps stay short, as they pass under open sky
    const reach = Math.abs(ax) > 0.5 ? 0.35 : 0.6;
    limb(from, Math.round(ax * size * reach), Math.round((size * up - from) * (reach + 0.15)));
  }
  // fill the space between the main clumps, behind them
  if (full) clumps.unshift([0,1.7,0.55,'leaf'], [-0.5,1.5,0.34,'leaf'], [0.5,1.55,0.34,'leaf'], [0,2.25,0.42,'leaf'], [-0.42,1.95,0.34,'leaf'], [0.46,1.95,0.34,'leaf']);
  const crown = new Set();
  clumps.forEach(([ax, up, rad, kind], n) => {
      const cx = c + ax * size, cy = base + up * size, r = rad * size;
      for (let x = Math.floor(cx - r); x <= cx + r; x++){
        for (let y = Math.floor(cy - r); y <= cy + r; y++){
          const d = ((x - cx) ** 2 + (y - cy) ** 2) / (r * r);
          // ragged at the rim, with a few holes to see through
          if (d > 1 - (full ? 0.42 : 0.5) * noise(x + n, y) || (!full && noise(x * 3, y * 5 + n) > 0.86)) continue;
          const under = p.cells.get(Math.round(x) + ',' + Math.round(y));
          if (under === 'trunk' && noise(y, x) > (full ? 0.8 : 0.55)) continue;
          // up close, each clump is shaded underneath, so the crown isn't one flat mass
          const shaded = full && (y - cy) / r + (x - cx) / r * 0.3 < -0.45 && noise(y, x + n) > 0.3;
          p.put(x, y, (shaded ? 'leaf3' : kind).replace('leaf', hue));
          crown.add(Math.round(x));
        }
      }
  });
  if (!snowy) return;
  for (const x of crown){
    for (let y = base + size * 3; y > base; y--){
      if (p.cells.has(x + ',' + y)){ p.put(x, y, 'snow'); break; }
    }
  }
}

function lamp(p, c){
  p.rect(c - 2, 0, 5, 1, 'iron');
  p.rect(c - 1, 1, 3, 1, 'iron');
  p.rect(c, 2, 1, 16, 'iron');
  p.rect(c - 1, 18, 3, 1, 'iron');
  p.rect(c - 1, 19, 3, 1, 'glass');
  p.rect(c - 2, 20, 5, 2, 'glass');
  p.rect(c - 2, 22, 5, 1, 'iron');
  p.rect(c - 1, 23, 3, 1, 'iron');
  p.put(c, 24, 'iron');
}

function draw(ctx, cells, colors, x, ground, scale){
  ctx.lineCap = 'round';
  ctx.lineWidth = PW * 0.34 * scale;
  for (const [key, kind] of cells){
    const [c, r] = key.split(',').map(Number);
    const cx = x + c * PW * scale, cy = ground - (r + 0.5) * PH * scale;
    ctx.strokeStyle = colors[kind];
    ctx.beginPath();
    ctx.moveTo(cx - PW * 0.32 * scale, cy - PH * 0.3 * scale);
    ctx.lineTo(cx, cy + PH * 0.3 * scale);
    ctx.lineTo(cx + PW * 0.32 * scale, cy - PH * 0.3 * scale);
    ctx.stroke();
  }
}

function sized(canvas, w, h){
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  canvas.style.width = w + 'px';
  canvas.style.height = h + 'px';
  const ctx = canvas.getContext('2d');
  ctx.scale(ratio, ratio);
  return ctx;
}

export function knitScenes(footerHost){
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const park = document.createElement('canvas');
  const scenery = document.createElement('canvas');   // the park without its ducks
  footerHost.appendChild(park);
  let snowy = false, pond = null, parkCtx = null, frame = 0, onScreen = false;
  const light = deepen(COLORS.light);
  const colors = () => dark() ? COLORS.dark : light;

  // Central Park from back to front; later pieces cover earlier ones
  function buildPark(){
    const w = footerHost.clientWidth, h = footerHost.clientHeight;
    if (!w || !h) return;
    parkCtx = sized(park, w, h);
    const ctx = sized(scenery, w, h);
    const cell = PW * PARK, cols = Math.ceil(w / cell) + 1;
    // narrow screens see the middle of a wider park
    const wide = Math.round(Math.max(w, 1000) / cell), shift = Math.round((wide - cols) / 2);
    const at = f => Math.round(wide * f) - shift;
    const p = picture();
    p.middle = cols / 2;

    // the buildings around the park
    const block = (f, width, height) => {
      const c = at(f);
      for (let x = 0; x < width; x++){
        if (x % 2 === 0 || x === width - 1) p.rect(c + x, 24, 1, height - 24, 'city');
      }
      p.rect(c, height - 1, width, 1, 'city');
      for (let x = 1; x < width - 1; x += 2){
        for (let r = 34; r < height - 2; r += 4) if (noise(c + x, r) > 0.75) p.put(c + x, r, 'glass');
      }
      if (snowy) p.rect(c, height, width, 1, 'snow');
    };
    [[0.01,9,46],[0.035,7,54],[0.075,12,43],[0.21,8,47],[0.245,11,41],[0.43,7,42],[0.52,9,45],
     [0.70,5,62],[0.735,10,48],[0.775,4,68],[0.80,11,44],[0.87,5,58],[0.91,12,47],[0.955,9,53]]
      .forEach(([f, width, height]) => block(f, width, height));
    // the San Remo's twin towers
    block(0.12, 24, 44);
    for (const off of [2, 15]){
      const c = at(0.12) + off;
      p.rect(c, 44, 7, 12, 'city');
      p.rect(c + 1, 56, 5, 3, 'trim');
      p.rect(c + 2, 59, 3, 3, 'trim');
      p.rect(c + 3, 62, 1, 4, 'trim');
    }

    // a line of small far trees, then nearer ones with gaps between
    for (let c = 0; c < cols + 6; c += 8){
      const n = noise(c + shift, 11);
      p.rect(c, 22, 1, 6, 'trunk');
      const hue = ['leaf', 'amber', 'leaf', 'rose', 'leaf', 'rust'][(c / 8) % 6];
      p.oval(c, 30 + n * 5, 4 + n * 2, 5 + n * 3, hue + '2', 0.45);
    }
    for (let c = 4; c < cols; c += 19){
      const n = noise(c + shift, 23);
      const hue = ['amber', 'leaf', 'rose', 'leaf', 'rust'][((c - 4) / 19) % 5];
      grove(p, c + Math.round(n * 6), 19, 7 + Math.round(n * 3), snowy, hue);
    }

    // the castle is painted on its own, then set down at the far edge of the lawn
    const castle = picture(), drop = 12;
    belvedere(castle, at(0.57), snowy);
    for (const [key, kind] of castle.cells){
      const [c, r] = key.split(',').map(Number);
      p.put(c, r - drop, kind);
    }
    // two of the park's trees stand beside it, so it sits among them
    grove(p, at(0.57) - 9, 19, 8, snowy, 'rust');
    grove(p, at(0.57) + 38, 19, 9, snowy, 'amber');

    // the Great Lawn, with people and picnic blankets
    for (let c = 0; c < cols; c++){
      const top = 21 + Math.round(Math.sin((c + shift) / 17) * 2);
      for (let r = 0; r <= top; r++){
        if (r === top || (r % 3 === 0 && noise(c + shift, r) > 0.35)) p.put(c, r, snowy ? 'field' : 'lawn');
      }
    }
    [[0.08,15,'red'],[0.17,19,'iron'],[0.27,16,'glass'],[0.74,16,'iron'],[0.78,16,'red'],[0.93,18,'glass']]
      .forEach(([f, r, coat]) => {
        const big = PERSON.flatMap(line => { const row = [...line].map(m => m + m).join(''); return [row, row]; });
        p.map(big, { h:'wood', c:coat, i:'iron' }, at(f), r - 4);
      });
    for (const f of [0.19, 0.76]){
      p.rect(at(f), 14, 7, 2, 'red');
      for (let x = 0; x < 7; x += 2) p.put(at(f) + x, 15, 'path');
    }

    // a kite over the west side
    const kite = at(0.31);
    p.oval(kite, 60, 3, 4, 'red');
    for (let i = 1; i < 30; i++) p.put(kite - Math.round(i * 0.35 + Math.sin(i / 3)), 56 - i, 'trim');

    // The Lake, with a ragged bank
    const mid = at(0.47), half = Math.round(wide * 0.2);
    p.oval(mid, 9, half + 2, 9.5, 'stone', 0.15);
    p.oval(mid, 9, half, 8, 'water');
    // Bow Bridge: a shallow arch with a railing, and its reflection
    const reach = Math.round(half * 0.42);
    for (let x = -reach; x <= reach; x++){
      const u = x / reach, deck = Math.round(17 - 5 * u * u);
      const under = Math.round(15 - 12 * u * u);
      for (let r = under; r <= deck; r++) p.put(mid + x, r, r === under || r === deck ? 'span' : 'path');
      p.put(mid + x, deck + 2, 'span');
      if (x % 3 === 0) p.put(mid + x, deck + 1, 'span');
      if (Math.abs(u) > 0.85) for (let r = 5; r < deck; r++) p.put(mid + x, r, 'stone');
    }

    // walkways sloping from each end of the arch down to the banks
    const shore = half + 2;
    for (let x = reach + 1; x <= shore; x++){
      const t = (x - reach) / (shore - reach), deck = Math.round(12 - 3 * t);
      for (const side of [-1, 1]){
        const c = mid + side * x;
        p.put(c, deck, 'span');
        p.put(c, deck - 1, 'path');
        p.put(c, deck + 2, 'span');
        if (x % 3 === 0) p.put(c, deck + 1, 'span');
        // short piers into the water, and a solid footing on the bank
        if (x % 7 === 0 || x > shore - 3) for (let r = 6; r < deck - 1; r++) p.put(c, r, 'stone');
      }
    }

    // rowboats, in front of the piers
    for (const [off, r] of [[-half * 0.68, 4], [half * 0.55, 4]]){
      p.map(ROWBOAT, { h:'wood', c:'red', w:'wood' }, Math.round(mid + off), r);
    }

    // Bethesda Fountain
    const fountain = at(0.83);
    p.rect(fountain - 10, 4, 21, 3, 'stone');
    p.rect(fountain - 8, 7, 17, 1, 'water');
    p.rect(fountain - 1, 7, 3, 9, 'stone');
    p.rect(fountain - 5, 14, 11, 2, 'stone');
    p.rect(fountain, 16, 1, 5, 'stone');
    p.map(['w.i.w', '.www.', '..i..'], { w:'iron', i:'iron' }, fountain - 2, 20);
    for (const side of [-1, 1]) for (let i = 1; i < 6; i++) p.put(fountain + side * (i + 1), 15 - i * i / 3.5, 'water');

    // the drive along the front, with a carriage
    for (let c = 0; c < cols; c++){
      p.rect(c, 0, 1, 4, 'path');
      if (noise(c + shift, 4) > 0.6) p.put(c, 4, 'leaf');
    }
    p.map(CARRIAGE, { i:'iron', c:'red', h:'wood', t:'trunk' }, at(0.14), 3);

    // big trees framing both ends
    // tall trees at the screen's edges, climbing past the contact card
    const tall = Math.min(44, Math.max(14, Math.round(cols * 0.15)));
    grove(p, Math.round(tall * 0.45), 2, tall, snowy, 'amber', true);
    grove(p, cols - Math.round(tall * 0.4), 2, Math.round(tall * 0.94), snowy, 'rust', true);
    if (w >= 1000){
      grove(p, Math.round(tall * 1.3), 4, Math.round(tall * 0.4), snowy, 'rose');
      grove(p, cols - Math.round(tall * 1.35), 4, Math.round(tall * 0.45), snowy, 'leaf');
    }

    // lamps last, so the trees don't hide their lanterns
    for (const f of [0.06, 0.26, 0.67, 0.93]) lamp(p, at(f));

    pond = { from: (mid - half) * cell, to: (mid + half) * cell, ducks: [0.36, 0.46, 0.62] };
    draw(ctx, p.cells, colors(), 0, h, PARK);
  }

  function paintPark(now){
    if (!parkCtx) return;
    const w = footerHost.clientWidth, h = footerHost.clientHeight;
    parkCtx.clearRect(0, 0, w, h);
    parkCtx.drawImage(scenery, 0, 0, w, h);
    const time = still.matches ? 0 : now / 1000;
    const room = pond.to - pond.from;
    pond.ducks.forEach((start, i) => {
      const p = picture();
      p.map(DUCK, { d:'duck', b:'beak' }, 0, 0);
      const x = pond.from + room * start + Math.sin(time / 7 + i * 2) * 24;
      draw(parkCtx, p.cells, colors(), x, h - (i % 2 ? 4 : 5) * PH * PARK + Math.sin(time * 1.6 + i), PARK);
    });
  }

  function loop(now){
    paintPark(now);
    frame = requestAnimationFrame(loop);
  }

  function run(){
    cancelAnimationFrame(frame);
    if (still.matches || !onScreen) paintPark(0);
    else frame = requestAnimationFrame(loop);
  }

  function build(){ buildPark(); run(); }

  build();
  let waiting = 0;
  const later = () => { clearTimeout(waiting); waiting = setTimeout(build, 100); };
  const sizes = new ResizeObserver(later);
  sizes.observe(footerHost);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; run(); }).observe(footerHost);
  addEventListener('themechange', build);
  still.addEventListener('change', run);
  // the hero tells us what the weather is
  addEventListener('knit-weather', e => { snowy = e.detail === 'snow'; build(); });
}
