import type { PathPoint } from '../types';

/** Get position and angle on a polyline at t ∈ [0,1] */
export function getPointOnPath(points: PathPoint[], t: number): { x: number; y: number; angle: number } {
  if (points.length === 0) return { x: 0, y: 0, angle: 0 };
  if (points.length === 1) return { x: points[0].x, y: points[0].y, angle: 0 };

  const totalLen = pathLength(points);
  const targetLen = t * totalLen;
  let accumulated = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y);

    if (accumulated + segLen >= targetLen) {
      const localT = segLen > 0 ? (targetLen - accumulated) / segLen : 0;
      const x = p0.x + (p1.x - p0.x) * localT;
      const y = p0.y + (p1.y - p0.y) * localT;
      const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x) * (180 / Math.PI) + 90;
      return { x, y, angle };
    }
    accumulated += segLen;
  }

  const last = points[points.length - 1];
  const prev = points[points.length - 2];
  return {
    x: last.x,
    y: last.y,
    angle: Math.atan2(last.y - prev.y, last.x - prev.x) * (180 / Math.PI) + 90,
  };
}

/** Total polyline length */
export function pathLength(points: PathPoint[]): number {
  let len = 0;
  for (let i = 0; i < points.length - 1; i++) {
    len += Math.hypot(points[i + 1].x - points[i].x, points[i + 1].y - points[i].y);
  }
  return len;
}

/** Rectangle collision via AABB after rotating both rects */
export function checkRectCollision(
  ax: number, ay: number, aw: number, ah: number, aRot: number,
  bx: number, by: number, bw: number, bh: number, bRot: number,
): boolean {
  const aCorners = getRotatedCorners(ax, ay, aw, ah, aRot);
  const bCorners = getRotatedCorners(bx, by, bw, bh, bRot);
  return satOverlap(aCorners, bCorners);
}

function getRotatedCorners(
  cx: number, cy: number, w: number, h: number, deg: number,
): [number, number][] {
  const rad = deg * Math.PI / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const hw = w / 2;
  const hh = h / 2;
  return [
    [cx + (-hw * cos - (-hh) * sin), cy + (-hw * sin + (-hh) * cos)],
    [cx + (hw * cos - (-hh) * sin),  cy + (hw * sin + (-hh) * cos)],
    [cx + (hw * cos - hh * sin),     cy + (hw * sin + hh * cos)],
    [cx + (-hw * cos - hh * sin),    cy + (-hw * sin + hh * cos)],
  ];
}

function satOverlap(a: [number, number][], b: [number, number][]): boolean {
  for (const poly of [a, b]) {
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      const nx = -(poly[j][1] - poly[i][1]);
      const ny = poly[j][0] - poly[i][0];
      const len = Math.hypot(nx, ny);
      const ax = nx / len;
      const ay = ny / len;

      let aMin = Infinity, aMax = -Infinity;
      for (const [px, py] of a) {
        const proj = px * ax + py * ay;
        if (proj < aMin) aMin = proj;
        if (proj > aMax) aMax = proj;
      }

      let bMin = Infinity, bMax = -Infinity;
      for (const [px, py] of b) {
        const proj = px * ax + py * ay;
        if (proj < bMin) bMin = proj;
        if (proj > bMax) bMax = proj;
      }

      if (aMax < bMin || bMax < aMin) return false;
    }
  }
  return true;
}

/** Build canvas-ready bezier/quadratic data from PathPoint[] */
export function buildKonvaLinePoints(points: PathPoint[]): number[] {
  const flat: number[] = [];
  for (const p of points) {
    flat.push(p.x, p.y);
  }
  return flat;
}

/** Generate arrow head points at end of a line */
export function arrowHeadPoints(
  x1: number, y1: number, x2: number, y2: number, size: number,
): number[] {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const p1x = x2 - size * Math.cos(angle - Math.PI / 6);
  const p1y = y2 - size * Math.sin(angle - Math.PI / 6);
  const p2x = x2 - size * Math.cos(angle + Math.PI / 6);
  const p2y = y2 - size * Math.sin(angle + Math.PI / 6);
  return [p1x, p1y, x2, y2, p2x, p2y];
}
