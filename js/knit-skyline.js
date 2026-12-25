// The Brooklyn view of Manhattan, knitted: one V-shaped stitch per grid cell.
// Stitches start loose and settle into the grid, then ripple like fabric.
// The sky shows Brooklyn's current weather. Preview one with
// ?sky=clear|partly|cloudy|fog|rain|snow, adding ,night for the moon.
import {
  WebGLRenderer, Scene, OrthographicCamera, InstancedMesh, CapsuleGeometry,
  MeshLambertMaterial, HemisphereLight, DirectionalLight, Object3D, Color
} from './vendor/three.subset.min.js';
import { manhattanView } from './knit-manhattan.js';

const SETTLE_MS = 2600;

// Repeatable 0..1 noise, so a resize keeps the same windows and scatter
function noise(a, b){
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

// Sky shapes, one character per stitch
const SUN = [
  '....#....',
  '.#.....#.',
  '...###...',
  '..#####..',
  '#.#####.#',
  '..#####..',
  '...###...',
  '.#.....#.',
  '....#....'
];
const MOON = ['..###.', '.##...', '###...', '###...', '###..#', '.#####', '..###.'];
const CLOUD = [
  '......####......',
  '....########....',
  '..###########...',
  '.##############.',
  '################',
  '.##############.'
];
const BIRD = ['#...#', '.#.#.', '..#..'];

// Weather codes are the WMO ones Open-Meteo returns
function skyFor(code){
  if (code <= 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  return 'rain';
}

async function brooklynWeather(){
  const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=40.70&longitude=-73.99' +
    '&current=temperature_2m,weather_code,is_day&temperature_unit=fahrenheit',
    { signal: AbortSignal.timeout ? AbortSignal.timeout(5000) : undefined });
  if (!res.ok) throw new Error('Weather request failed: ' + res.status);
  const { current } = await res.json();
  return { sky: skyFor(current.weather_code), night: !current.is_day, temp: Math.round(current.temperature_2m) };
}

export function knitSkyline(host, caption){
  const renderer = new WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new OrthographicCamera(0, 1, 1, 0, -100, 100);
  scene.add(new HemisphereLight(0xffffff, 0x777777, 2.4));
  const sun = new DirectionalLight(0xffffff, 1.2);
  sun.position.set(-1, 2, 2);
  scene.add(sun);

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const dummy = new Object3D(), tint = new Color(), ink = new Color();
  let background = '';
  let mesh = null, stitches = [], start = null, frame = 0, onScreen = true, width = 0, height = 0;
  let weather = { sky: 'partly', night: false };

  function palette(){
    return dark()
      ? { city:'#2F4739', city2:'#3D5A49', far:'#1F3027', trim:'#54806A', steel:'#3B555C', mortar:'#557A64',
          liberty:'#5C9484', ferry:'#A5713F', bridge:'#6E9F80', water:'#2E474C', deep:'#5A876D', granite:'#7C6852', joint:'#5A4A39', cable:'#8A8270', truss:'#86604A', plank:'#6E5C44', foam:'#6F8A90',
          red:'#8F5140', leaf:'#4A7A5B', leaf2:'#375A44', pale:'#24382C', window:'#D6B36A',
          sun:'#D6B36A', moon:'#D9E2DB', cloud:'#43574B', bird:'#8D978F', rain:'#4C6B73', snow:'#C5D0C8' }
      : { city:'#6A8CA8', city2:'#4A7259', far:'#A7BBC8', trim:'#3F7A55', steel:'#4F748F', mortar:'#3D5F49',
          liberty:'#43877A', ferry:'#B26F2E', bridge:'#4A7856', water:'#7FA9BF', deep:'#356046', granite:'#A86F48', joint:'#6B4027', cable:'#4F4038', truss:'#8C452C', plank:'#A8875A', foam:'#B7D0DB',
          red:'#A8432B', leaf:'#3F6E48', leaf2:'#5C8F60', pale:'#86A3B5', window:'#8A6D30',
          sun:'#B2944E', moon:'#8B958E', cloud:'#ADB7AF', bird:'#43604A', rain:'#809A9F', snow:'#8F9FA1' };
  }

  function paint(){
    const p = palette(), color = new Color();
    background = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    stitches.forEach((s, i) => {
      // shade by a proportion, so the darkest yarn can't drop to black
      color.set(p[s.kind]).multiplyScalar(1 + (noise(s.col, s.row) - 0.5) * 0.16);
      mesh.setColorAt(i * 2, color);
      mesh.setColorAt(i * 2 + 1, color);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function build(){
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    width = w;
    height = h;
    renderer.setSize(w, h);
    camera.right = w;
    camera.top = h;
    camera.updateProjectionMatrix();

    const narrow = w < 700;
    const pw = narrow ? 4 : 5.5, ph = narrow ? 3.8 : 5;
    const tall = narrow ? 188 : 330;   // height of the drawing
    // narrow screens see the middle of a wider drawing instead of a squashed one
    const virtual = narrow ? 440 : Math.max(w, 1100), shift = (virtual - w) / 2;
    const cols = Math.ceil(w / pw) + 1, rows = Math.floor(tall / ph);
    const view = manhattanView({
      cols, rows,
      k: narrow ? 0.55 : Math.min(1, virtual / pw / 262),
      across: f => Math.round((f * virtual - shift) / pw)
    });

    stitches = [];
    for (const [key, name] of view){
      const [col, row] = key.split(',').map(Number);
      if (col < 0 || col >= cols) continue;
      let kind = name;
      // a few lit windows by day, many more at night
      if (['city', 'city2', 'steel', 'deep', 'pale'].includes(name) && col % 2 === 0 && row % 3 === 1 &&
          noise(col, row) > (weather.night ? 0.55 : 0.9)) kind = 'window';
      stitches.push({ kind, col, row, x: col * pw, y: (row + 0.5) * ph });
    }
    buildSky(w, h, pw, ph, narrow);

    if (mesh){ scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); }
    // each stitch is two tilted strands of yarn making a V
    const geometry = new CapsuleGeometry(pw * 0.19, ph * 0.62, 1, 5);
    mesh = new InstancedMesh(geometry, new MeshLambertMaterial(), stitches.length * 2);
    mesh.pw = pw;
    scene.add(mesh);
    paint();
    draw(performance.now());
  }

  // Sun or moon, clouds, birds and rain or snow, kept to the space beside the text
  function buildSky(w, h, pw, ph, narrow){
    const margin = Math.max((w - 1060) / 2, narrow ? 40 : 110);
    const { sky, night } = weather;
    // cx is the shape's centre, top its distance below the top of the hero
    const shape = (map, kind, cx, top, move, scale = 1) => {
      const sw = pw * scale, sh = ph * scale;
      map.forEach((line, r) => [...line].forEach((mark, c) => {
        if (mark !== '#') return;
        stitches.push({ kind, move, scale, col: c, row: r, mid: map[0].length / 2,
          x: cx + (c - map[0].length / 2) * sw, y: h - top - r * sh });
      }));
    };
    const small = (narrow ? 0.85 : Math.min(1, margin / 190)) * 1.4;

    if (sky === 'clear' || sky === 'partly'){
      shape(night ? MOON : SUN, night ? 'moon' : 'sun', w - margin * 0.55, narrow ? 8 : 34, 'still', small);
    }
    const clouds = { clear: 0, partly: 2, cloudy: 5, fog: 5, rain: 4, snow: 4 }[sky];
    // [centre, top, size]: negative centres count from the right edge
    [[margin * 0.5, 46, 1], [-margin * 0.6, 150, 0.8], [margin * 0.35, 210, 0.7],
     [-margin * 0.3, 40, 1], [margin * 0.8, 130, 0.6]].slice(0, narrow ? Math.min(clouds, 2) : clouds)
      .forEach(([cx, top, size]) => shape(CLOUD, 'cloud', cx < 0 ? w + cx : cx, narrow ? top * 0.2 : top, 'drift', size * small));

    if (!narrow && !night && (sky === 'clear' || sky === 'partly' || sky === 'cloudy')){
      [[0.55, 215, 1], [0.85, 250, 0.7], [0.3, 285, 0.8]].forEach(([at, top, size]) =>
        shape(BIRD, 'bird', margin * at, top, 'flap', size * 0.8));
      shape(BIRD, 'bird', w - margin * 0.7, 300, 'flap', 0.7);
    }

    if (sky === 'rain' || sky === 'snow'){
      const count = narrow ? 36 : 160;
      const reach = margin * 1.6;
      for (let i = 0; i < count; i++){
        const x = Math.pow(noise(i, 3), 1.4) * reach;
        stitches.push({ kind: sky, move: sky, scale: 0.95, reach, col: i, row: 7,
          x: i % 2 ? w - x : x, y: noise(i, 9) * h });
      }
    }
  }

  // 1 well inside the range, easing to 0 at its end
  function ease(from, to, v){
    const t = Math.min(Math.max((v - from) / (to - from), 0), 1);
    return t * t * (3 - 2 * t);
  }

  // Rain and snow melt into the page toward the text, the top and the skyline
  function fade(i, s, x, y){
    const side = ease(s.reach, s.reach * 0.2, Math.min(x, width - x));
    const fromTop = ease(height, height - 110, y);
    const nearCity = ease(60, 340, y);
    const amount = side * fromTop * nearCity;
    tint.set(background).lerp(ink.set(palette()[s.kind]), amount);
    mesh.setColorAt(i * 2, tint);
    mesh.setColorAt(i * 2 + 1, tint);
    mesh.instanceColor.needsUpdate = true;
    return 0.5 + 0.5 * amount;   // faint ones are smaller too
  }

  function draw(now){
    if (!mesh) return;
    if (start === null) start = now;
    const t = still.matches ? 1 : Math.min((now - start) / SETTLE_MS, 1);
    const loose = Math.pow(1 - t, 3);
    const pw = mesh.pw;

    stitches.forEach((s, i) => {
      const n1 = noise(s.col + 1, s.row), n2 = noise(s.col, s.row + 1);
      const wave = still.matches ? 0 : t * Math.sin(now / 900 + s.col * 0.16 + s.row * 0.1);
      let dx = s.kind === 'water' ? wave * 2.5 : 0, dy = wave * 0.7, y0 = s.y;
      const time = still.matches ? 0 : now / 1000;
      if (s.move === 'still') dy = 0;
      if (s.move === 'drift'){ dx = Math.sin(time / 6) * 22; dy = 0; }
      if (s.move === 'flap'){
        dx = Math.sin(time / 4) * 18;
        dy = Math.sin(time * 4) * Math.abs(s.col - s.mid) * 2.2 + Math.sin(time / 2) * 5;
      }
      if (s.move === 'rain' || s.move === 'snow'){
        const speed = s.move === 'rain' ? 190 + n1 * 80 : 22 + n1 * 18;
        const floor = 40;
        y0 = floor + ((((s.y - time * speed) % (height - floor)) + (height - floor)) % (height - floor));
        dx = s.move === 'snow' ? Math.sin(time + n2 * 6) * 9 : 0;
        dy = 0;
      }
      const x = s.x + (n1 - 0.5) * 70 * loose + dx;
      const y = y0 + (n2 - 0.2) * 90 * loose + dy;
      const falling = s.move === 'rain' || s.move === 'snow';
      const size = (s.scale || 1) * (falling ? fade(i, s, x, y) : 1);
      for (let side = 0; side < 2; side++){
        const dir = side ? 1 : -1;
        dummy.position.set(x + dir * pw * 0.2 * size, y, falling ? -50 : wave * 3);
        dummy.scale.setScalar(size);
        dummy.rotation.set(0, 0, -dir * 0.5 + (n1 - n2) * 3 * loose);
        dummy.updateMatrix();
        mesh.setMatrixAt(i * 2 + side, dummy.matrix);
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function loop(now){
    draw(now);
    frame = requestAnimationFrame(loop);
  }

  function run(){
    cancelAnimationFrame(frame);
    if (still.matches) draw(performance.now());
    else if (onScreen) frame = requestAnimationFrame(loop);
  }

  function describe(){
    if (!caption || weather.temp === undefined) return;
    const words = { clear: weather.night ? 'clear' : 'sunny', partly: 'partly cloudy', cloudy: 'cloudy',
                    fog: 'foggy', rain: 'raining', snow: 'snowing' };
    const source = document.createElement('a');
    source.href = 'https://open-meteo.com/';
    source.textContent = 'Open-Meteo';
    caption.replaceChildren(`Brooklyn now: ${weather.temp}°F, ${words[weather.sky]} · `, source);
    caption.hidden = false;
  }

  const announce = () => dispatchEvent(new CustomEvent('knit-weather', { detail: weather.sky }));
  build();
  run();
  const preview = new URLSearchParams(location.search).get('sky');
  if (preview){
    const [sky, night] = preview.split(',');
    if (['clear','partly','cloudy','fog','rain','snow'].includes(sky)){
      weather = { sky, night: night === 'night' };
      build();
      run();
      announce();
    }
  } else {
    brooklynWeather()
      .then(w => { weather = w; build(); run(); describe(); announce(); })
      .catch(err => console.warn('Weather not shown:', err));
  }
  new ResizeObserver(() => {
    if (host.clientWidth !== width || host.clientHeight !== height){ build(); run(); }
  }).observe(host);
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; run(); }).observe(host);
  addEventListener('themechange', () => { paint(); run(); });
  still.addEventListener('change', run);
  renderer.domElement.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    host.hidden = true;
  });
}
