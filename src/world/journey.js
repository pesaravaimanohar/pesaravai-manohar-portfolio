/* Where the camera stands for each section of the page, and how the desks look there.
   The page is read top to bottom. Each entry here belongs to the section with the same id. */

/* yaw and pitch turn the camera around the subject. w and h are how much of the scene must fit,
   in scene units. y is the height it looks at. The frame says where on the screen that lands. */
export const STOPS = {
  top: { yaw: -0.5, pitch: 0.46, w: 12.5, h: 6.6, y: 1.1, light: '#f5f5f7', dark: '#08080a', frame: { cx: 0.5, cy: 0.74, fw: 0.72, fh: 0.5 } },
  open: { yaw: 0, pitch: 0.13, w: 8.6, h: 5.4, y: 2.25, light: '#f5f5f7', dark: '#08080a', frame: { cx: 0.5, cy: 0.52, fw: 0.66, fh: 0.78 } },
  about: { yaw: 0.3, pitch: 0.1, w: 8.6, h: 5.7, y: 2.2, light: '#f1ede6', dark: '#15110d' },
  apps: { yaw: -0.3, pitch: 0.08, w: 7.8, h: 6.3, y: 2.75, light: '#eceef3', dark: '#0c0d12' },
  karcha: { yaw: -0.34, pitch: 0.2, w: 8.8, h: 5.4, y: 1.8, light: '#e4efe7', dark: '#0a1711' },
  websites: { yaw: -0.36, pitch: 0.1, w: 8.8, h: 6.7, y: 2.75, light: '#ffe9dc', dark: '#20120c' },
  trupthi: { yaw: 0.3, pitch: 0.34, w: 9.2, h: 5.4, y: 1.55, light: '#e3ecd9', dark: '#0b2119' },
  idcard: { yaw: 0.22, pitch: 0.06, w: 8.4, h: 7, y: 3.1, light: '#dfe9fa', dark: '#0c1428' },
  contact: { yaw: 0, pitch: 0.3, w: 33, h: 12, y: 1.6, light: '#f5f5f7', dark: '#08080a', frame: { cx: 0.5, cy: 0.74, fw: 0.94, fh: 0.5 } },
};

const BESIDE_TEXT = { cx: 0.7, cy: 0.53, fw: 0.5, fh: 0.76 };
/* On a phone the desk may run a little past the sides of the screen. */
const PHONE_WIDTH = { top: 1.25, open: 1.34, contact: 1 };

export const FOV = 28;
const SPREAD = Math.tan((FOV * Math.PI) / 360) * 2;

/* Turns a stop into camera numbers for this screen shape. On a phone, room is the part of the
   screen left free by the text, as [top, bottom] in pixels. */
export function poseFor(id, x, width, height, room) {
  const stop = STOPS[id];
  const narrow = width < 834 && height > width;
  const frame = narrow
    ? { cx: 0.5, cy: (room[0] + room[1]) / 2 / height, fw: PHONE_WIDTH[id] ?? 1.1, fh: Math.max(0.2, (room[1] - room[0]) / height) * 0.94 }
    : { ...(stop.frame ?? BESIDE_TEXT), ...(id === 'top' && height < 500 && { cy: 0.92 }) };
  const w = id === 'contact' && narrow ? 15 : stop.w;
  const h = id === 'contact' && narrow ? 20 : stop.h;
  const distance = Math.max(h / (SPREAD * frame.fh), w / (SPREAD * (width / height) * frame.fw));
  return { yaw: stop.yaw, pitch: id === 'contact' && narrow ? 0.62 : stop.pitch, distance, x, y: stop.y, cx: frame.cx, cy: frame.cy };
}

/* The last shot gathers every desk into one group picture: x, z, turn, scale. */
export const GATHERED = {
  wide: { top: [0, 1.5, 0, 0.8], about: [-12.4, -4, 0.34, 0.9], apps: [-6.8, -5.2, 0.16, 0.85], karcha: [-10, 4, 0.3, 0.8], websites: [6.9, -5.2, -0.16, 0.85], trupthi: [10, 4, -0.3, 0.8], idcard: [12.6, -4, -0.34, 0.8] },
  narrow: { top: [0, 5.4, 0, 0.72], about: [-5.8, -8, 0.2, 0.75], apps: [-3.9, -1.5, 0.2, 0.7], karcha: [-3.7, 11.6, 0.2, 0.62], websites: [3.9, -1.5, -0.2, 0.7], trupthi: [3.7, 11.6, -0.2, 0.62], idcard: [4.6, -8, -0.2, 0.7] },
};
