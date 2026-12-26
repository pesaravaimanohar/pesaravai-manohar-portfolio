import {
  ACESFilmicToneMapping, Color, DirectionalLight, EquirectangularReflectionMapping, Fog, Group, HemisphereLight, Mesh,
  MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, Scene, ShadowMaterial,
  SRGBColorSpace, TextureLoader, WebGLRenderer,
} from 'three';
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { FOV, GATHERED, poseFor, STOPS } from './journey.js';
import * as make from './models.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const APART = 24;
const ORDER = ['top', 'about', 'apps', 'karcha', 'websites', 'trupthi', 'idcard'];
const HUMAN_SCREENS = ['today', 'fitness', 'habits'];
const { sin, cos, PI } = Math;

/* ---------- pictures and surfaces ---------- */

function makeAssets(renderer, changed) {
  const loader = new TextureLoader();
  const pictures = new Map();
  const sharp = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  /* Returns at once with an empty texture and fills it in when the file arrives. */
  const picture = url => {
    if (!pictures.has(url)) {
      const texture = loader.load(url, () => { renderer.initTexture(texture); changed(); });
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = sharp;
      pictures.set(url, texture);
    }
    return pictures.get(url);
  };

  /* A Poly Haven surface. Tint lifts or warms the photograph, and size is how far one tile reaches. */
  const surface = (name, { tint, roughness, size, turned, bump = 0.6 }) => {
    const tile = (url, color) => {
      const texture = loader.load(url, () => { renderer.initTexture(texture); changed(); });
      if (color) texture.colorSpace = SRGBColorSpace;
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      texture.repeat.setScalar(1 / size);
      if (turned) texture.rotation = PI / 2;
      texture.anisotropy = sharp;
      pictures.set(url, texture);
      return texture;
    };
    const material = new MeshStandardMaterial({ map: tile(`/3d/${name}.webp`, true), normalMap: tile(`/3d/${name}-bumps.webp`), roughness });
    material.color.setRGB(...tint);
    material.normalScale.setScalar(bump);
    return material;
  };

  return { picture, surface, dispose: () => pictures.forEach(texture => texture.dispose()) };
}

/* ---------- the seven desks ---------- */

function buildDesks(assets) {
  const M = make.makeMaterials(assets);
  const { picture } = assets;
  const themed = [];
  const place = (parent, object, x, y, z, turn = 0) => { object.position.set(x, y, z); object.rotation.y = turn; parent.add(object); return object; };
  const phone = (name, wood) => {
    const object = make.makeStandingPhone(M, null, wood);
    themed.push(theme => object.phone.show(picture(`/work/${name}-${theme}.webp`)));
    return object;
  };
  const desks = Object.fromEntries(ORDER.map(id => [id, new Group()]));
  const { top, about, apps, karcha, websites, trupthi, idcard } = desks;

  /* The desk the page opens on. */
  top.add(make.makeSlab(M.oak, 14.5, 8.4, 1.1, 0.45));
  const laptop = place(top, make.makeLaptop(M, null), 0, 0, 0.1);
  themed.push(theme => laptop.show(picture(`/work/humanos-desktop-${theme}.webp`)));
  place(top, phone('karcha-home', 'walnut'), -4.5, 0, 0.7, 0.32);
  place(top, phone('humanos-today', 'walnut'), 4.5, 0, 0.7, -0.32);
  place(top, make.makeMug(M), 5.6, 0, -2.4, -0.7);
  place(top, make.makePlant(M), -5.5, 0, -2.6, 0.4).scale.setScalar(0.92);
  top.update = p => laptop.open(0.16 + p.lid * 0.84);

  about.add(make.makeSlab(M.walnut, 8, 5.4, 0.9, 0.4));
  const frame = place(about, make.makeFrame(M, picture('/3d/portrait.webp')), 0.3, 0, -0.1);
  place(about, make.makeNotebook(M), -2.5, 0, 1.1, 0.35).scale.setScalar(0.72);
  place(about, make.makeMug(M), 2.9, 0, 0.9, -0.5).scale.setScalar(0.9);
  about.update = p => { frame.rotation.y = -0.55 + p.about * 0.75; };

  apps.add(make.makePlinth(M.concrete, 3.5, 0.45));
  const human = place(apps, phone('humanos-today', 'oak'), 0, 0, 0.5);
  const rings = place(apps, make.makeRings(), 0, 3.12, -1);
  themed.push(theme => { human.screens = HUMAN_SCREENS.map(name => picture(`/work/humanos-${name}-${theme}.webp`)); });
  apps.update = p => {
    rings.fill(p.rings);
    /* The phone turns once for every screen, and changes it while its back is to you. */
    human.rotation.y = 0.12 + p.screen * 2 * PI;
    human.phone.show(human.screens[Math.round(p.screen)]);
  };

  karcha.add(make.makePlinth(M.concrete, 4, 0.45));
  place(karcha, phone('karcha-invest', 'walnut'), -2.35, 0, -0.9, 0.42);
  place(karcha, phone('karcha-home', 'walnut'), -0.35, 0, -0.35, 0.05);
  const coins = place(karcha, make.makeCoins(M), -1.35, 0, 1.75);
  karcha.update = p => coins.fill(p.coins);

  websites.add(make.makeSlab(M.concrete, 8, 5.6, 0.9, 0.4));
  const ring = place(websites, make.makeRingLight(M), 0, 0, -0.6);
  const reel = make.makePhone(M, picture('/work/shootly-phone.webp'));
  reel.position.set(0, ring.centre, 0.14);
  reel.scale.setScalar(0.93);
  ring.add(reel);
  const clapper = place(websites, make.makeClapper(M), 2.3, 0, 1.3, -0.3);
  websites.update = p => {
    clapper.open(0.62 * (1 - p.clap));
    reel.rotation.y = 0.5 - p.reel * 0.55;
  };

  trupthi.add(make.makeSlab(M.walnut, 8.4, 5.8, 1.2, 0.4));
  const thali = place(trupthi, make.makeThali(M), 1.35, 0, 0.75);
  thali.scale.setScalar(1.12);
  const menu = make.makeStandingPhone(M, picture('/work/trupthi-phone.webp'), 'oak');
  place(trupthi, menu, -2, 0, -0.3, 0.3);
  trupthi.update = p => { thali.rotation.y = -1.5 + p.plate * 1.75; };

  idcard.add(make.makeSlab(M.linen, 7.6, 5.4, 0.9, 0.4));
  const lanyard = place(idcard, make.makeLanyard(M, picture('/work/idcard-face.webp')), 0, 10, 0);
  place(idcard, make.makeCardStack(M), 2.35, 0, 1.1, -0.35);
  idcard.update = p => {
    /* It swings in, then hangs still. */
    const left = 1 - p.swing;
    lanyard.rotation.z = sin(p.swing * 11) * left * left * 0.34;
    lanyard.card.rotation.z = sin(p.swing * 11 - 0.7) * left * left * 0.3;
    lanyard.rotation.y = 0.35 + left * left * 2.6;
  };

  return { desks, setTheme: theme => themed.forEach(change => change(theme)) };
}

/* ---------- the world ---------- */

export async function createWorld({ canvas, theme, still, onTint }) {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  let ratio = Math.min(window.devicePixelRatio, touch ? 1.75 : 2);
  renderer.setPixelRatio(ratio);

  const scene = new Scene();
  scene.background = new Color();
  scene.fog = new Fog('#fff', 1, 2);
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 260);

  const key = new DirectionalLight('#fff', 3);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(touch ? 1024 : 2048);
  key.shadow.radius = 5;
  key.shadow.normalBias = 0.03;
  key.shadow.bias = -0.0004;
  const rim = new DirectionalLight('#fff', 1);
  const fill = new HemisphereLight('#fff', '#fff', 0);
  scene.add(key, key.target, rim, rim.target, fill);

  const floor = new Mesh(new PlaneGeometry(600, 200).rotateX(-PI / 2), new ShadowMaterial({ opacity: 0.2 }));
  floor.position.y = -0.46;
  floor.receiveShadow = true;
  scene.add(floor);

  let dirty = true;
  let redrawShadows = true;
  const changed = () => { dirty = true; redrawShadows = true; };

  const assets = makeAssets(renderer, changed);
  const { desks, setTheme: setScreens } = buildDesks(assets);
  Object.values(desks).forEach(desk => scene.add(desk));

  /* ---------- light ---------- */

  const pmrem = new PMREMGenerator(renderer);
  const skies = {};
  const loadSky = name => {
    skies[name] ??= new EXRLoader().loadAsync(`/3d/${name}.exr`).then(texture => {
      texture.mapping = EquirectangularReflectionMapping;
      const { texture: sky } = pmrem.fromEquirectangular(texture);
      texture.dispose();
      return sky;
    });
    return skies[name];
  };

  const LOOKS = {
    light: { sky: 'day', strength: 0.75, key: ['#fff1de', 3.1], rim: ['#ffffff', 0.5], fill: ['#ffffff', '#e8e2da', 0.55], shade: 0.17, exposure: 1.05 },
    dark: { sky: 'night', strength: 0.55, key: ['#ffe0bd', 3], rim: ['#8fb0ff', 1.1], fill: ['#8fa0c8', '#201a16', 0.35], shade: 0.5, exposure: 1.05 },
  };
  let mode = theme;
  const tints = { light: {}, dark: {} };
  Object.entries(STOPS).forEach(([id, stop]) => { tints.light[id] = new Color(stop.light); tints.dark[id] = new Color(stop.dark); });

  async function setTheme(next) {
    mode = next;
    setScreens(next);
    const look = LOOKS[next];
    key.color.set(look.key[0]); key.intensity = look.key[1];
    rim.color.set(look.rim[0]); rim.intensity = look.rim[1];
    fill.color.set(look.fill[0]); fill.groundColor.set(look.fill[1]); fill.intensity = look.fill[2];
    floor.material.opacity = look.shade;
    renderer.toneMappingExposure = look.exposure;
    scene.environmentIntensity = look.strength;
    changed();
    render();
    const sky = await loadSky(look.sky);
    if (mode === next) { scene.environment = sky; changed(); }
  }

  /* ---------- the journey, one GSAP timeline scrubbed by the page ---------- */

  const view = {};
  const play = { lid: 0, about: 0, rings: 0, screen: 0, coins: 0, clap: 0, reel: 0, plate: 0, swing: 0, gather: 0, tint: 0 };
  const tintOrder = ['top', 'about', 'apps', 'karcha', 'websites', 'trupthi', 'idcard', 'contact'];
  let journey = null;
  let covered = [Infinity, Infinity];
  let narrow = false;
  let size = [0, 0];

  function plan() {
    const [width, height] = [canvas.clientWidth, canvas.clientHeight];
    size = [width, height];
    narrow = width < 834 && height > width;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;

    journey?.scrollTrigger.kill();
    journey?.kill();
    const screenHeight = window.innerHeight;
    const page = document.documentElement.scrollHeight - screenHeight;
    const box = id => { const el = document.getElementById(id); const start = el.getBoundingClientRect().top + window.scrollY; return { start, end: start + el.offsetHeight - screenHeight, height: el.offsetHeight }; };
    const heightOf = selector => document.querySelector(selector).offsetHeight;
    const roomFor = id => {
      if (id === 'open') return [height * 0.24, height * 0.8];
      if (id === 'top') return [heightOf('.hero-copy') + 16, screenHeight];
      if (id === 'contact') { const words = document.querySelector('.contact-status'); return [screenHeight - heightOf('.contact') + words.offsetTop + words.offsetHeight + 34, screenHeight - 16]; }
      return [56, screenHeight - heightOf(`#${id} .scene-copy`) - 40];
    };
    const pose = (id, desk = id) => poseFor(id, id === 'contact' ? 0 : ORDER.indexOf(desk) * APART, width, height, narrow && roomFor(id));

    const tl = gsap.timeline({ defaults: { ease: 'none', immediateRender: false } });
    const run = (values, from, start, length, ease = 'none') => {
      const names = Object.keys(values);
      const set = (source, key_) => Object.fromEntries(names.map(name => [name, source[name][key_]]));
      if (still) { start += length / 2; length = 0.001; }
      tl.fromTo(from, set(values, 0), { ...set(values, 1), duration: Math.max(length, 0.001), ease }, Math.max(0, start));
    };
    const travel = (a, b, start, length, ease) => run(Object.fromEntries(Object.keys(a).map(name => [name, [a[name], b[name]]])), view, start, length, ease);

    Object.assign(play, { lid: 0, about: 0, rings: 0, screen: 0, coins: 0, clap: 0, reel: 0, plate: 0, swing: 0, gather: 0, tint: 0 });
    let last = pose('top');
    Object.assign(view, last);

    const hero = box('top');
    const opened = pose('open', 'top');
    travel(last, opened, 0, hero.end * 0.86, 'sine.inOut');
    run({ lid: [0, 1] }, play, 0, hero.end * 0.72, 'sine.inOut');
    last = opened;

    ORDER.slice(1).forEach((id, i) => {
      const next = pose(id);
      const { start } = box(id);
      travel(last, next, start - screenHeight, screenHeight, 'sine.inOut');
      run({ tint: [i, i + 1] }, play, start - screenHeight * 0.85, screenHeight * 0.7);
      last = next;
    });

    /* What each desk does once you arrive: it starts just before the text settles. */
    const act = (id, name, from = 0, to = 1, ease = 'none') => {
      const { start, end } = box(id);
      const begin = start - screenHeight * 0.55;
      const length = end - begin;
      run({ [name]: [0, 1] }, play, begin + length * from, length * (to - from), ease);
    };
    act('about', 'about', 0, 1, 'sine.out');
    act('karcha', 'coins', 0.1, 0.9);
    act('websites', 'reel', 0, 0.9, 'sine.out');
    act('websites', 'clap', 0.52, 0.64, 'power3.in');
    act('trupthi', 'plate', 0, 1, 'sine.out');
    act('idcard', 'swing', 0, 1, 'sine.out');
    const human = box('apps');
    run({ rings: [0, 1] }, play, human.start - screenHeight * 0.5, screenHeight * 0.9, 'sine.inOut');
    [1, 2].forEach(step => run({ screen: [step - 1, step] }, play, human.start + (human.end - human.start) * (step / 3) - screenHeight * 0.3, screenHeight * 0.6, 'sine.inOut'));

    const solid = box('highlights');
    const finale = box('contact');
    covered = [solid.start - 48, finale.start - screenHeight];
    const group = pose('contact');
    const hidden = (covered[0] + covered[1]) / 2;
    tl.fromTo(play, { gather: 0 }, { gather: 1, duration: 0.001 }, hidden);
    run({ tint: [6, 7] }, play, hidden, 0.001);
    const away = { ...group, distance: group.distance * 1.35, pitch: group.pitch + 0.25 };
    travel(last, away, hidden, 0.001);
    travel(away, group, finale.start - screenHeight, Math.max(1, page - finale.start + screenHeight), 'sine.out');
    tl.set({}, {}, page);

    journey = tl;
    ScrollTrigger.create({ animation: tl, start: 0, end: page, scrub: still ? true : touch ? 0.6 : 1 });
    tl.eventCallback('onUpdate', changed);
    changed();
  }

  /* ---------- drawing ---------- */

  const lean = { x: 0, y: 0, toX: 0, toY: 0 };
  const intro = { value: 0 };
  const tint = new Color();

  function render() {
    const gathered = play.gather > 0.5;
    ORDER.forEach((id, i) => {
      const desk = desks[id];
      const [x, z, turn, scale] = gathered ? GATHERED[narrow ? 'narrow' : 'wide'][id] : [i * APART, 0, 0, 1];
      desk.visible = gathered || Math.abs(view.x - x) < APART * 0.8;
      desk.position.set(x, 0, z);
      desk.rotation.y = turn;
      desk.scale.setScalar(scale);
      if (desk.visible) desk.update(play);
    });

    const yaw = view.yaw + lean.x * 0.12;
    const pitch = Math.max(0.02, view.pitch + lean.y * 0.05);
    const distance = view.distance * (1.28 - intro.value * 0.28);
    camera.position.set(view.x + sin(yaw) * cos(pitch) * distance, view.y + sin(pitch) * distance, cos(yaw) * cos(pitch) * distance);
    camera.lookAt(view.x, view.y, 0);
    camera.setViewOffset(size[0], size[1], (0.5 - view.cx) * size[0], (0.5 - view.cy) * size[1], size[0], size[1]);

    const reach = gathered ? (narrow ? 30 : 22) : 10;
    key.position.set(view.x - reach * 0.75, reach * 1.7, reach * 1.05);
    key.target.position.set(view.x, 0, 0);
    rim.position.set(view.x + 8, 7, -10);
    rim.target.position.set(view.x, 1, 0);
    const lens = key.shadow.camera;
    if (lens.right !== reach) { Object.assign(lens, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: reach * 4 }); lens.updateProjectionMatrix(); }

    const from = Math.min(6, Math.floor(play.tint));
    tint.lerpColors(tints[mode][tintOrder[from]], tints[mode][tintOrder[from + 1]], play.tint - from);
    scene.background.copy(tint);
    scene.fog.color.copy(tint);
    scene.fog.near = distance + (gathered ? 12 : 8);
    scene.fog.far = distance + (gathered ? 70 : 46);
    onTint(`#${tint.getHexString()}`);

    renderer.shadowMap.needsUpdate = redrawShadows;
    renderer.render(scene, camera);
    dirty = false;
    redrawShadows = false;
  }

  /* If a device cannot keep up, draw fewer pixels rather than fewer frames. */
  let slow = 0;
  let before = 0;
  let wasHidden = false;
  function tick(time) {
    const elapsed = (time - before) * 1000;
    before = time;
    const [dx, dy] = [lean.toX - lean.x, lean.toY - lean.y];
    if (Math.abs(dx) + Math.abs(dy) > 0.002) { const pull = 1 - Math.exp(-elapsed / 220); lean.x += dx * pull; lean.y += dy * pull; dirty = true; }
    const hidden = window.scrollY > covered[0] && window.scrollY < covered[1];
    if (hidden !== wasHidden) { wasHidden = hidden; onTint(hidden ? 'var(--bg)' : `#${tint.getHexString()}`); }
    if (!dirty || document.hidden || hidden) { slow = 0; return; }
    slow = elapsed > 26 && elapsed < 200 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); renderer.setPixelRatio(ratio); renderer.setSize(size[0], size[1], false); slow = 0; }
    render();
  }

  const onPointer = event => { lean.toX = (event.clientX / window.innerWidth) * 2 - 1; lean.toY = (event.clientY / window.innerHeight) * 2 - 1; };
  let resizing = 0;
  const watchSize = new ResizeObserver(() => {
    clearTimeout(resizing);
    resizing = setTimeout(plan, 120);
  });

  plan();
  await setTheme(theme);
  await renderer.compileAsync(scene, camera);
  watchSize.observe(canvas);
  watchSize.observe(document.getElementById('main'));
  if (!touch && !still) window.addEventListener('pointermove', onPointer, { passive: true });
  if (still) intro.value = 1;
  else gsap.to(intro, { value: 1, duration: 1.8, ease: 'power3.out', onUpdate: changed });
  /* Lenis smooths a mouse wheel. Phones and tablets keep their own native scrolling. */
  const lenis = touch || still ? null : new Lenis({ anchors: { duration: 1.6 } });
  const glide = time => lenis.raf(time * 1000);
  if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(glide); gsap.ticker.lagSmoothing(0); }
  gsap.ticker.add(tick);
  render();

  return {
    setTheme,
    dispose() {
      gsap.ticker.remove(tick);
      gsap.ticker.remove(glide);
      lenis?.destroy();
      window.removeEventListener('pointermove', onPointer);
      watchSize.disconnect();
      clearTimeout(resizing);
      gsap.killTweensOf(intro);
      journey?.scrollTrigger.kill();
      journey?.kill();
      assets.dispose();
      pmrem.dispose();
      renderer.dispose();
    },
  };
}
