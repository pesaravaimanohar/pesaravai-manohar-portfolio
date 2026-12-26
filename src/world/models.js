import {
  BoxGeometry, BufferAttribute, CanvasTexture, CatmullRomCurve3, CircleGeometry, Curve, CylinderGeometry, DoubleSide,
  ExtrudeGeometry, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial,
  MeshStandardMaterial, Path, PlaneGeometry, Shape, ShapeGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry,
  TubeGeometry, Vector2, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;

/* ---------- helpers ---------- */

function add(parent, geometry, material, [x = 0, y = 0, z = 0] = [], [rx = 0, ry = 0, rz = 0] = [], shadows = true) {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = shadows;
  mesh.receiveShadow = shadows;
  parent.add(mesh);
  return mesh;
}

function roundedRect(w, h, r, path = new Shape()) {
  const x = -w / 2;
  const y = -h / 2;
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y); path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  path.lineTo(x + w, y + h - r); path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  path.lineTo(x + r, y + h); path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  path.lineTo(x, y + r); path.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return path;
}

/* A flat rounded rectangle whose picture fills it edge to edge. */
function card(w, h, r) {
  const geometry = new ShapeGeometry(roundedRect(w, h, r), 10);
  const { position, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5);
  return geometry;
}

function slab(w, h, r, depth, bevel) {
  const geometry = new ExtrudeGeometry(roundedRect(w - bevel * 2, h - bevel * 2, r - bevel), { depth: depth - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 });
  geometry.translate(0, 0, -(depth - bevel * 2) / 2);
  return geometry;
}

const lathe = (points, segments = 48) => new LatheGeometry(points.map(([x, y]) => new Vector2(x, y)), segments);

function drawing(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

const screen = map => new MeshBasicMaterial({ map, toneMapped: false });
/* Printed pictures keep their true colours in any light. */
const print = map => new MeshBasicMaterial({ map, color: '#e4e4e4', toneMapped: false });
function showOn(face, map) {
  if (face.material.map === map) return;
  face.material.needsUpdate = !face.material.map;
  face.material.map = map;
}

/* ---------- shared materials ---------- */

export function makeMaterials(assets) {
  const plain = (color, roughness = 0.6, metalness = 0) => new MeshStandardMaterial({ color, roughness, metalness });
  return {
    titanium: plain('#8d8f96', 0.32, 0.95),
    silver: plain('#d4d6da', 0.34, 0.9),
    black: plain('#0b0b0d', 0.28),
    rubber: plain('#17181b', 0.78),
    ceramic: new MeshPhysicalMaterial({ color: '#f4f1ea', roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    brass: plain('#d9a441', 0.26, 0.7),
    paper: plain('#fbfaf6', 0.9),
    leaf: new MeshStandardMaterial({ color: '#3f7d43', roughness: 0.55, side: DoubleSide }),
    glass: new MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.06, transparent: true, opacity: 0.09, depthWrite: false }),
    oak: assets.surface('oak', { tint: [1.25, 1.2, 1.15], roughness: 0.55, size: 9, turned: true }),
    walnut: assets.surface('walnut', { tint: [0.85, 0.68, 0.58], roughness: 0.5, size: 8, turned: true }),
    concrete: assets.surface('concrete', { tint: [3.6, 3.7, 3.9], roughness: 0.8, size: 10 }),
    linen: assets.surface('linen', { tint: [1.25, 1.2, 1.1], roughness: 0.95, size: 4.5, bump: 1 }),
  };
}

/* Maps a surface by its real position, so the grain keeps one scale on every object. */
function worldUV(geometry) {
  const { position, normal } = geometry.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const [nx, ny, nz] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    const flat = ny >= nx && ny >= nz;
    uv[i * 2] = nx > ny && nx > nz ? z : x;
    uv[i * 2 + 1] = flat ? z : y;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}

/* ---------- devices ---------- */

const PHONE = { w: 1.6, h: 3.42, d: 0.17 };

export function makePhone(M, map) {
  const phone = new Group();
  const { w, h, d } = PHONE;
  add(phone, slab(w, h, 0.265, d, 0.035), M.titanium);
  add(phone, card(w - 0.05, h - 0.05, 0.245), M.black, [0, 0, d / 2 + 0.002], [], false);
  const face = add(phone, card(w - 0.13, h - 0.13, 0.205), screen(map), [0, 0, d / 2 + 0.005], [], false);
  add(phone, card(0.42, 0.115, 0.057), new MeshBasicMaterial({ color: '#000' }), [0, h / 2 - 0.17, d / 2 + 0.008], [], false);
  add(phone, card(w - 0.05, h - 0.05, 0.245), M.glass, [0, 0, d / 2 + 0.011], [], false);
  add(phone, card(w - 0.06, h - 0.06, 0.24), M.rubber, [0, 0, -d / 2 - 0.002], [0, Math.PI, 0], false);

  const camera = new Group();
  camera.position.set(0.4, h / 2 - 0.48, -d / 2);
  camera.rotation.y = Math.PI;
  add(camera, slab(0.74, 0.78, 0.2, 0.07, 0.02), M.titanium);
  [[-0.17, 0.17], [-0.17, -0.17], [0.17, 0]].forEach(([x, y]) => {
    add(camera, new CylinderGeometry(0.135, 0.135, 0.08, 28), M.silver, [x, y, 0.04], [Math.PI / 2, 0, 0], false);
    add(camera, new CircleGeometry(0.1, 24), M.black, [x, y, 0.082], [], false);
  });
  phone.add(camera);
  [[w / 2, 0.5, 0.42], [-w / 2, 0.72, 0.24], [-w / 2, 0.36, 0.24]].forEach(([x, y, l]) => add(phone, new RoundedBoxGeometry(0.03, l, 0.07, 2, 0.012), M.titanium, [x, y, 0], [], false));

  phone.show = next => showOn(face, next);
  return phone;
}

/* A phone resting on a small stand: its foot is at y = 0. */
export function makeStandingPhone(M, map, wood = 'oak') {
  const group = new Group();
  const phone = makePhone(M, map);
  phone.rotation.x = -0.17;
  phone.position.set(0, PHONE.h / 2 + 0.16, -0.02);
  group.add(phone);
  add(group, worldUV(new RoundedBoxGeometry(1.15, 0.2, 0.85, 3, 0.06)), M[wood], [0, 0.1, 0.1]);
  add(group, worldUV(new RoundedBoxGeometry(0.8, 1.9, 0.12, 3, 0.05)), M[wood], [0, 0.95, -0.36], [-0.17, 0, 0]);
  group.phone = phone;
  return group;
}

export function makeLaptop(M, map) {
  const laptop = new Group();
  const W = 5.8;
  const D = 3.9;
  const body = new ExtrudeGeometry(roundedRect(W, D, 0.26), { depth: 0.1, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 10 });
  add(laptop, body, M.silver, [0, 0.16, 0], [Math.PI / 2, 0, 0]);
  add(laptop, card(5.1, 1.72, 0.08), M.rubber, [0, 0.192, -0.62], [-Math.PI / 2, 0, 0], false);
  add(laptop, card(1.95, 1.18, 0.09), new MeshStandardMaterial({ color: '#c3c5ca', roughness: 0.42, metalness: 0.8 }), [0, 0.192, 1.12], [-Math.PI / 2, 0, 0], false);

  const rows = [14, 14, 13, 12];
  const keys = new InstancedMesh(new RoundedBoxGeometry(1, 0.05, 0.28, 2, 0.02), M.black, rows.reduce((a, b) => a + b) + 7);
  const matrix = new Matrix4();
  let i = 0;
  const key = (x, z, width) => { matrix.makeScale(width, 1, 1).setPosition(x, 0.205, z); keys.setMatrixAt(i, matrix); i += 1; };
  rows.forEach((count, row) => { const step = 5 / count; for (let k = 0; k < count; k += 1) key(-2.5 + step * (k + 0.5), -1.28 + row * 0.33, step - 0.05); });
  let x = -2.5;
  [0.42, 0.42, 0.42, 2.12, 0.42, 0.5, 0.7].forEach(width => { key(x + width / 2, -1.28 + 4 * 0.33, width - 0.05); x += width; });
  laptop.add(keys);

  const lid = new Group();
  lid.position.set(0, 0.2, -D / 2 + 0.03);
  add(lid, slab(W, D - 0.06, 0.26, 0.11, 0.03), M.silver, [0, D / 2 - 0.03, 0]);
  add(lid, card(W - 0.1, D - 0.16, 0.22), M.black, [0, D / 2 - 0.03, 0.057], [], false);
  const face = add(lid, card(W - 0.32, (W - 0.32) / 1.6, 0.1), screen(map), [0, D / 2 + 0.01, 0.06], [], false);
  add(lid, card(W - 0.1, D - 0.16, 0.22), M.glass, [0, D / 2 - 0.03, 0.064], [], false);
  laptop.add(lid);
  /* 0 is closed, 1 is open. */
  laptop.open = amount => { lid.rotation.x = Math.PI / 2 - amount * 1.86; };
  laptop.show = next => showOn(face, next);
  return laptop;
}

/* ---------- the desk ---------- */

export function makeSlab(material, w, d, r = 0.5, h = 0.4) {
  const geometry = new ExtrudeGeometry(roundedRect(w - 0.1, d - 0.1, r), { depth: h - 0.1, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 3, curveSegments: 14 });
  geometry.rotateX(Math.PI / 2);
  geometry.translate(0, -0.05, 0);
  geometry.computeVertexNormals();
  const mesh = new Mesh(worldUV(geometry), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makePlinth(material, r, h = 0.4) {
  const geometry = lathe([[0, 0], [r - 0.06, 0], [r - 0.018, -0.018], [r, -0.06], [r, -h], [0, -h]].reverse(), 96);
  const mesh = new Mesh(worldUV(geometry), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeMug(M) {
  const mug = new Group();
  add(mug, lathe([[0, 0], [0.4, 0], [0.45, 0.05], [0.47, 0.98], [0.45, 1.01], [0.42, 0.98], [0.4, 0.12], [0, 0.1]]), M.ceramic);
  add(mug, new CircleGeometry(0.42, 36), new MeshStandardMaterial({ color: '#2a1710', roughness: 0.18 }), [0, 0.84, 0], [-Math.PI / 2, 0, 0], false);
  add(mug, new TorusGeometry(0.27, 0.06, 14, 28, Math.PI), M.ceramic, [0.45, 0.52, 0], [0, 0, -Math.PI / 2]);
  return mug;
}

export function makeNotebook(M) {
  const book = new Group();
  add(book, new RoundedBoxGeometry(1.9, 0.05, 2.6, 2, 0.02), new MeshStandardMaterial({ color: '#23407a', roughness: 0.7 }), [0, 0.2, 0]);
  add(book, new BoxGeometry(1.82, 0.16, 2.52), M.paper, [-0.01, 0.11, 0]);
  add(book, new RoundedBoxGeometry(1.9, 0.05, 2.6, 2, 0.02), new MeshStandardMaterial({ color: '#23407a', roughness: 0.7 }), [0, 0.025, 0]);
  const pencil = new Group();
  add(pencil, new CylinderGeometry(0.055, 0.055, 1.9, 6), new MeshStandardMaterial({ color: '#f0b429', roughness: 0.5 }));
  add(pencil, new CylinderGeometry(0.055, 0.004, 0.24, 6), M.oak, [0, -1.07, 0]);
  add(pencil, new CylinderGeometry(0.058, 0.058, 0.12, 12), M.silver, [0, 1, 0]);
  pencil.position.set(0.1, 0.285, 0.1);
  pencil.rotation.set(Math.PI / 2, 0, 0.5);
  book.add(pencil);
  return book;
}

export function makeFrame(M, map) {
  const frame = new Group();
  const [w, h] = [3, 3.75];
  const outline = roundedRect(w + 0.36, h + 0.36, 0.08);
  outline.holes.push(roundedRect(w, h, 0.02, new Path()));
  const geometry = new ExtrudeGeometry(outline, { depth: 0.2, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });
  add(frame, worldUV(geometry), M.walnut, [0, 0, -0.1]);
  add(frame, card(w, h, 0.01), print(map), [0, 0, 0], [], false);
  add(frame, new BoxGeometry(w + 0.1, h + 0.1, 0.05), M.rubber, [0, 0, -0.08]);
  const foot = new Group();
  frame.position.set(0, (h + 0.4) / 2 * Math.cos(0.12), 0);
  frame.rotation.x = -0.12;
  foot.add(frame);
  add(foot, new BoxGeometry(0.7, 2.4, 0.06), M.rubber, [0, 1.15, -0.72], [0.34, 0, 0]);
  return foot;
}

/* Upright pointed leaves in a clay pot. */
export function makePlant(M) {
  const plant = new Group();
  add(plant, lathe([[0, 0], [0.55, 0], [0.74, 1.05], [0.8, 1.05], [0.8, 1.22], [0.68, 1.22], [0.66, 1.02], [0, 1.02]]), new MeshStandardMaterial({ color: '#c8785a', roughness: 0.85 }));
  add(plant, new CircleGeometry(0.67, 32), new MeshStandardMaterial({ color: '#3b2a20', roughness: 1 }), [0, 1.06, 0], [-Math.PI / 2, 0, 0], false);
  const blade = new PlaneGeometry(0.5, 1, 4, 14);
  const { position } = blade.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const t = position.getY(i) + 0.5;
    const across = position.getX(i) / 0.25;
    const width = 0.25 * Math.sin(Math.PI * (0.16 + 0.84 * t)) ** 0.7;
    position.setXYZ(i, across * width, t, t * t * 0.42 + across * across * width * 0.5);
  }
  blade.computeVertexNormals();
  for (let i = 0; i < 13; i += 1) {
    const turn = i * 2.4;
    const height = 1.7 + ((i * 7) % 5) * 0.32;
    const mesh = add(plant, blade, M.leaf, [Math.sin(turn) * 0.24, 1, Math.cos(turn) * 0.24], [0.08 + (i % 4) * 0.09, turn, 0]);
    mesh.rotation.order = 'YXZ';
    mesh.scale.set(1 + (i % 3) * 0.12, height, height);
  }
  return plant;
}

/* ---------- Human OS: activity rings ---------- */

class Ring extends Curve {
  constructor(radius) { super(); this.radius = radius; }

  getPoint(t, target = new Vector3()) { const a = t * TAU; return target.set(Math.sin(a) * this.radius, Math.cos(a) * this.radius, 0); }
}

export function makeRings() {
  const group = new Group();
  const segments = 160;
  const sides = 14;
  const rings = [['#ff375f', 2.86, 0.86], ['#30d158', 2.4, 0.7], ['#ff9f0a', 1.94, 0.94]].map(([color, radius, goal]) => {
    const material = new MeshStandardMaterial({ color, roughness: 0.3, emissive: color, emissiveIntensity: 0.18 });
    add(group, new TorusGeometry(radius, 0.17, sides, 110), new MeshStandardMaterial({ color, roughness: 0.6, transparent: true, opacity: 0.16, depthWrite: false }), [], [], false);
    const arc = add(group, new TubeGeometry(new Ring(radius), segments, 0.19, sides, false), material);
    const ball = new SphereGeometry(0.19, 20, 14);
    add(group, ball, material, [0, radius, 0]);
    const tip = add(group, ball, material);
    return { radius, goal, arc, tip };
  });
  group.fill = amount => rings.forEach(({ radius, goal, arc, tip }) => {
    const part = Math.round(amount * goal * segments);
    arc.geometry.setDrawRange(0, part * sides * 6);
    const a = (part / segments) * TAU;
    tip.position.set(Math.sin(a) * radius, Math.cos(a) * radius, 0);
  });
  group.fill(0);
  return group;
}

/* ---------- Karcha: rupee coins that stack into a chart ---------- */

export function makeCoins(M) {
  const heights = [3, 5, 4, 7, 10];
  const thick = 0.17;
  const face = drawing(256, 256, (c, w) => {
    c.fillStyle = '#e9b13c'; c.fillRect(0, 0, w, w);
    c.strokeStyle = '#b57f18'; c.lineWidth = 9; c.beginPath(); c.arc(w / 2, w / 2, 104, 0, TAU); c.stroke();
    c.fillStyle = '#9c6a0e'; c.font = '700 138px "Inter Variable", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', w / 2, w / 2 + 8);
  });
  const edge = drawing(512, 8, (c, w, h) => { for (let x = 0; x < w; x += 8) { c.fillStyle = x % 16 ? '#f6c659' : '#a8751a'; c.fillRect(x, 0, 8, h); } });
  const cap = new MeshStandardMaterial({ map: face, roughness: 0.34, metalness: 0.55 });
  const side = new MeshStandardMaterial({ map: edge, roughness: 0.34, metalness: 0.55 });
  const coins = new InstancedMesh(new CylinderGeometry(0.46, 0.46, thick, 48), [side, cap, cap], heights.reduce((a, b) => a + b));
  coins.castShadow = true;
  coins.receiveShadow = true;
  coins.frustumCulled = false;
  const matrix = new Matrix4();
  const place = [];
  heights.forEach((count, stack) => { for (let k = 0; k < count; k += 1) place.push({ stack, k, at: (stack * 0.9 + k) / 14, turn: (stack * 1.7 + k * 0.8) % TAU }); });
  /* Coins land one after another, lowest first. */
  coins.fill = amount => {
    place.forEach(({ stack, k, at, turn }, i) => {
      const t = Math.min(1, Math.max(0, (amount * 1.35 - at) / 0.35));
      const fall = (1 - t) ** 2;
      const size = Math.min(1, t * 6);
      matrix.makeRotationY(turn).scale(new Vector3(size || 1e-4, size || 1e-4, size || 1e-4));
      matrix.setPosition(stack * 1.04 + Math.sin(turn * 5) * 0.025, thick * (k + 0.5) + fall * 4.5, Math.cos(turn * 7) * 0.025);
      coins.setMatrixAt(i, matrix);
    });
    coins.instanceMatrix.needsUpdate = true;
  };
  coins.fill(0);
  return coins;
}

/* ---------- Shootly: a small film set ---------- */

export function makeRingLight(M) {
  const rig = new Group();
  const glow = new MeshBasicMaterial({ color: '#fff3e2', toneMapped: false });
  const y = 3.35;
  add(rig, new TorusGeometry(2.02, 0.2, 18, 80), M.rubber, [0, y, -0.09]);
  add(rig, new TorusGeometry(2.02, 0.16, 18, 80), glow, [0, y, 0.02], [], false);
  add(rig, new CylinderGeometry(0.07, 0.07, 1.2, 16), M.rubber, [0, 0.75, -0.09]);
  add(rig, new CylinderGeometry(0.12, 0.12, 0.26, 20), M.silver, [0, 1.12, -0.09]);
  add(rig, new CylinderGeometry(0.05, 0.05, 0.9, 12), M.rubber, [0, 1.62, -0.12]);
  for (let i = 0; i < 3; i += 1) {
    const turn = (i / 3) * TAU + Math.PI / 6;
    const leg = new CatmullRomCurve3([new Vector3(0, 0.72, 0), new Vector3(Math.sin(turn) * 0.62, 0.36, Math.cos(turn) * 0.62), new Vector3(Math.sin(turn) * 1.22, 0.05, Math.cos(turn) * 1.22)]);
    add(rig, new TubeGeometry(leg, 12, 0.055, 10), M.rubber, [0, 0, -0.09]);
    add(rig, new SphereGeometry(0.085, 14, 10), M.rubber, [Math.sin(turn) * 1.22, 0.07, Math.cos(turn) * 1.22 - 0.09]);
  }
  rig.centre = y;
  return rig;
}

export function makeClapper(M) {
  const clapper = new Group();
  const stripes = drawing(512, 64, (c, w, h) => {
    c.fillStyle = '#f7f5f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#141416';
    for (let x = -h; x < w; x += 96) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 48, h); c.lineTo(x + 48 + h, 0); c.lineTo(x + h, 0); c.fill(); }
  });
  const board = drawing(512, 360, (c, w, h) => {
    c.fillStyle = '#17181b'; c.fillRect(0, 0, w, h); c.strokeStyle = '#f7f5f0'; c.lineWidth = 4;
    [[24, 24, 464, 92], [24, 116, 154, 104], [178, 116, 156, 104], [334, 116, 154, 104], [24, 220, 464, 116]].forEach(box => c.strokeRect(...box));
    c.fillStyle = '#f7f5f0'; c.font = '600 54px "Inter Variable", system-ui, sans-serif'; c.fillText('Shootly', 48, 88);
    c.font = '600 48px "Inter Variable", system-ui, sans-serif'; c.fillText('Reel', 48, 186); c.fillText('1', 242, 186); c.fillText('24h', 366, 186); c.fillText('Take one', 48, 296);
  });
  const striped = new MeshStandardMaterial({ map: stripes, roughness: 0.55 });
  add(clapper, new BoxGeometry(2, 1.4, 0.1), M.rubber, [0, 0.7, 0]);
  add(clapper, card(2, 1.4, 0.01), new MeshStandardMaterial({ map: board, roughness: 0.7 }), [0, 0.7, 0.055], [], false);
  add(clapper, new BoxGeometry(2, 0.24, 0.12), striped, [0, 1.52, 0]);
  const arm = new Group();
  arm.position.set(-1, 1.66, 0);
  add(arm, new BoxGeometry(2, 0.24, 0.12), striped, [1, 0.12, 0]);
  clapper.add(arm);
  clapper.open = angle => { arm.rotation.z = angle; };
  clapper.open(0.5);
  return clapper;
}

/* ---------- Trupthi: a plate of dosa ---------- */

export function makeThali(M) {
  const thali = new Group();
  add(thali, lathe([[0, 0], [1.5, 0], [1.62, 0.05], [1.72, 0.24], [1.77, 0.25], [1.74, 0.2], [1.62, 0.07], [1.5, 0.05], [0, 0.05]], 72), M.brass);

  const leaf = new Shape();
  leaf.moveTo(-1.32, 0);
  leaf.bezierCurveTo(-1.05, 0.92, 0.9, 0.98, 1.36, 0);
  leaf.bezierCurveTo(0.9, -0.98, -1.05, -0.92, -1.32, 0);
  const veins = drawing(512, 256, (c, w, h) => {
    c.fillStyle = '#4d9a45'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(28,84,34,.35)'; c.lineWidth = 2;
    for (let x = -60; x < w; x += 13) { c.beginPath(); c.moveTo(x, h / 2); c.quadraticCurveTo(x + 24, h / 4, x + 62, 0); c.moveTo(x, h / 2); c.quadraticCurveTo(x + 24, h * 0.75, x + 62, h); c.stroke(); }
    c.fillStyle = '#9ccb6b'; c.fillRect(0, h / 2 - 4, w, 8);
  });
  const leafGeometry = new ShapeGeometry(leaf, 24);
  const { position, uv } = leafGeometry.attributes;
  for (let i = 0; i < position.count; i += 1) uv.setXY(i, position.getX(i) / 2.8 + 0.5, position.getY(i) / 2 + 0.5);
  add(thali, leafGeometry, new MeshStandardMaterial({ map: veins, roughness: 0.42 }), [0, 0.075, 0], [-Math.PI / 2, 0, 0.12]);

  const crisp = drawing(512, 256, (c, w, h) => {
    const tone = c.createLinearGradient(0, 0, w, 0);
    [['0', '#c5761f'], ['.16', '#e2a146'], ['.5', '#edb75f'], ['.84', '#dd9a3e'], ['1', '#bd6c1a']].forEach(([at, color]) => tone.addColorStop(Number(at), color));
    c.fillStyle = tone; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i += 1) { const x = (i * 97.3) % w; const y = (i * 57.7 + (i % 7) * 31) % h; c.fillStyle = `rgba(${i % 3 ? '146,78,18' : '255,222,150'},${0.06 + (i % 5) * 0.03})`; c.beginPath(); c.ellipse(x, y, 3 + (i % 9), 2 + (i % 4), i, 0, TAU); c.fill(); }
  });
  const dosa = new CylinderGeometry(0.31, 0.37, 2.95, 40, 24, true, 0, TAU * 0.985);
  for (let i = 0; i < dosa.attributes.position.count; i += 1) {
    const p = dosa.attributes.position;
    const wave = 1 + Math.sin(p.getY(i) * 7 + i) * 0.012 + (Math.abs(p.getY(i)) > 1.4 ? 0.05 : 0);
    p.setXYZ(i, p.getX(i) * wave, p.getY(i), p.getZ(i) * wave * 0.86);
  }
  dosa.computeVertexNormals();
  crisp.center.set(0.5, 0.5);
  crisp.rotation = Math.PI / 2;
  add(thali, dosa, new MeshStandardMaterial({ map: crisp, roughness: 0.55, side: DoubleSide }), [0.05, 0.4, 0.42], [0, 0.16, Math.PI / 2]);

  [['#f3efe2', -0.78, -0.62], ['#b8431f', 0.04, -0.88], ['#d98a1f', 0.84, -0.62]].forEach(([color, x, z]) => {
    add(thali, lathe([[0, 0], [0.24, 0], [0.36, 0.3], [0.39, 0.31], [0.38, 0.27], [0.28, 0.05], [0, 0.04]], 36), M.brass, [x, 0.08, z]);
    add(thali, new CircleGeometry(0.34, 30), new MeshStandardMaterial({ color, roughness: 0.36 }), [x, 0.31, z], [-Math.PI / 2, 0, 0], false);
  });
  return thali;
}

/* ---------- ID Card Generator: a card on a lanyard ---------- */

export function makeLanyard(M, map) {
  const pivot = new Group();
  const drop = 4.2;
  const ribbon = new MeshStandardMaterial({ color: '#c42a72', roughness: 0.75, side: DoubleSide });
  [-1, 1].forEach(sign => {
    const strap = new PlaneGeometry(0.34, drop, 1, 10);
    const { position } = strap.attributes;
    for (let i = 0; i < position.count; i += 1) { const t = position.getY(i) / drop + 0.5; position.setX(i, position.getX(i) + sign * (0.08 + t * 1.05)); position.setZ(i, sign * 0.03 + t * sign * 0.12); }
    strap.computeVertexNormals();
    add(pivot, strap, ribbon, [0, -drop / 2, 0], [], false);
  });
  add(pivot, new RoundedBoxGeometry(0.46, 0.22, 0.12, 2, 0.04), M.silver, [0, -drop - 0.04, 0]);
  add(pivot, new TorusGeometry(0.13, 0.035, 12, 28), M.silver, [0, -drop - 0.25, 0]);

  const [w, h] = [2.6, 4.46];
  const swing = new Group();
  swing.position.y = -drop - 0.36;
  add(swing, slab(w, h, 0.14, 0.07, 0.02), M.paper, [0, -h / 2, 0]);
  add(swing, card(w - 0.02, h - 0.02, 0.13), print(map), [0, -h / 2, 0.037], [], false);
  add(swing, card(w - 0.02, h - 0.02, 0.13), print(map), [0, -h / 2, -0.037], [0, Math.PI, 0], false);
  pivot.add(swing);
  pivot.card = swing;
  return pivot;
}

export function makeCardStack(M) {
  const stack = new Group();
  const colors = ['#1f2fa3', '#f2f4e6', '#f2f4e6', '#c42a72', '#f2f4e6', '#1f2fa3', '#f2f4e6'].map(color => new MeshStandardMaterial({ color, roughness: 0.4 }));
  const geometry = slab(1.7, 2.9, 0.12, 0.07, 0.02);
  for (let i = 0; i < 14; i += 1) add(stack, geometry, colors[i % colors.length], [Math.sin(i * 2.3) * 0.05, 0.04 + i * 0.072, Math.cos(i * 1.9) * 0.05], [-Math.PI / 2, 0, Math.sin(i * 1.3) * 0.08]);
  return stack;
}
