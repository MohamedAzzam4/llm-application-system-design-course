import type { HudCardSpec, IsoEntity, IsoLink, IsoZone } from './types';

export interface Point2D {
  x: number;
  y: number;
}

export interface IsoCameraAngles {
  /** Horizontal orbit angle in degrees (default 45° = exact 2:1 iso flow bottom-left -> top-right) */
  azimuthDeg: number;
  /** Vertical elevation angle above ground plane in degrees (default 30° = sin(30)=0.5 exact 2:1) */
  elevationDeg: number;
}

export const DEFAULT_ISO_CAMERA: IsoCameraAngles = {
  azimuthDeg: 45,
  elevationDeg: 30,
};

const PROJ_SCALE = 90 * Math.SQRT2;

/**
 * Exact 3D orthographic projection of floor point (gx, 0, gy) matching ThreeEntityLayer's
 * world coordinates (gy, 0, -gx). At default (45°, 30°), equals exact 2:1 isometric:
 *   x = (gx + gy) * 90,  y = (gy - gx) * 45.
 */
export function isoToScreen(
  gx: number,
  gy: number,
  cam: IsoCameraAngles = DEFAULT_ISO_CAMERA
): Point2D {
  const az = (cam.azimuthDeg * Math.PI) / 180;
  const el = (cam.elevationDeg * Math.PI) / 180;
  const wx = gy;
  const wz = -gx;
  const sinAz = Math.sin(az);
  const cosAz = Math.cos(az);
  const sinEl = Math.sin(el);
  return {
    x: (wx * cosAz - wz * sinAz) * PROJ_SCALE,
    y: (wx * sinEl * sinAz + wz * sinEl * cosAz) * PROJ_SCALE,
  };
}

/**
 * Depth along camera forward axis (larger = closer to viewer) for painter's sorting.
 */
export function isoDepth(
  gx: number,
  gy: number,
  cam: IsoCameraAngles = DEFAULT_ISO_CAMERA
): number {
  const az = (cam.azimuthDeg * Math.PI) / 180;
  const el = (cam.elevationDeg * Math.PI) / 180;
  const wx = gy;
  const wz = -gx;
  return (wx * Math.sin(az) + wz * Math.cos(az)) * Math.cos(el);
}

export function computeLinkPathD(
  link: IsoLink,
  entitiesById: Map<string, IsoEntity>,
  cam: IsoCameraAngles = DEFAULT_ISO_CAMERA
): string {
  const fromEnt = entitiesById.get(link.from);
  const toEnt = entitiesById.get(link.to);
  if (!fromEnt || !toEnt) return 'M0,0 L0,0';

  const pts: Point2D[] = [isoToScreen(fromEnt.gx, fromEnt.gy, cam)];
  if (link.waypoints && link.waypoints.length > 0) {
    for (const [wx, wy] of link.waypoints) {
      pts.push(isoToScreen(wx, wy, cam));
    }
  }
  pts.push(isoToScreen(toEnt.gx, toEnt.gy, cam));

  return pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
}

export interface ArrowPlacement {
  x: number;
  y: number;
  angleDeg: number;
}

/**
 * Computes arrowhead tip position pulled back cleanly along the final (or first, if reverse)
 * segment so the arrow sits right outside the destination 3D model perimeter.
 */
export function computeLinkArrow(
  link: IsoLink,
  entitiesById: Map<string, IsoEntity>,
  trimEnd = 46,
  reverse = false,
  cam: IsoCameraAngles = DEFAULT_ISO_CAMERA
): ArrowPlacement | null {
  const fromEnt = entitiesById.get(link.from);
  const toEnt = entitiesById.get(link.to);
  if (!fromEnt || !toEnt) return null;

  const hasWp = link.waypoints && link.waypoints.length > 0;
  const startGrid: [number, number] = reverse
    ? hasWp
      ? link.waypoints![0]
      : [toEnt.gx, toEnt.gy]
    : hasWp
      ? link.waypoints![link.waypoints!.length - 1]
      : [fromEnt.gx, fromEnt.gy];
  const endGrid: [number, number] = reverse
    ? [fromEnt.gx, fromEnt.gy]
    : [toEnt.gx, toEnt.gy];

  const p1 = isoToScreen(startGrid[0], startGrid[1], cam);
  const p2 = isoToScreen(endGrid[0], endGrid[1], cam);
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy);
  if (len < 12) return null;

  const effectiveTrim = Math.min(trimEnd, len * 0.44);
  const x = p2.x - (dx / len) * effectiveTrim;
  const y = p2.y - (dy / len) * effectiveTrim;
  const angleDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
  return { x, y, angleDeg };
}

export interface ViewBoxRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function getHudPlacement(
  pos: HudCardSpec['position'],
  vb: ViewBoxRect
): { x: number; y: number; scale: number } {
  const cardW = 236;
  const cardH = 158;
  const scale = 0.92;
  const pad = 16;

  if (pos === 'top-left') {
    return { x: vb.x + pad, y: vb.y + pad, scale };
  }
  if (pos === 'bottom-right') {
    return {
      x: vb.x + vb.w - cardW * scale - pad,
      y: vb.y + vb.h - cardH * scale - pad,
      scale,
    };
  }
  // top-right default
  return {
    x: vb.x + vb.w - cardW * scale - pad,
    y: vb.y + pad,
    scale,
  };
}

export function computeSceneViewBox(
  entities: IsoEntity[],
  zones?: IsoZone[],
  hud?: HudCardSpec[]
): ViewBoxRect {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const ent of entities) {
    const p = isoToScreen(ent.gx, ent.gy);
    const padX = ent.kind === 'crowd' ? 105 : ent.kind === 'context-bar' ? 100 : 82;
    const padYTop = ent.kind === 'llm' || ent.kind === 'sandbox' ? 102 : 90;
    const padYBot = ent.kind === 'crowd' ? 74 : 72;
    minX = Math.min(minX, p.x - padX);
    maxX = Math.max(maxX, p.x + padX);
    minY = Math.min(minY, p.y - padYTop);
    maxY = Math.max(maxY, p.y + padYBot);
  }

  if (zones) {
    for (const z of zones) {
      const corners = [
        isoToScreen(z.gx1, z.gy1),
        isoToScreen(z.gx2, z.gy1),
        isoToScreen(z.gx2, z.gy2),
        isoToScreen(z.gx1, z.gy2),
      ];
      for (const c of corners) {
        minX = Math.min(minX, c.x - 36);
        maxX = Math.max(maxX, c.x + 36);
        minY = Math.min(minY, c.y - 26);
        maxY = Math.max(maxY, c.y + 26);
      }
    }
  }

  if (!Number.isFinite(minX)) {
    return { x: -320, y: -180, w: 640, h: 360 };
  }

  const extraRight = hud && hud.some((h) => h.position !== 'top-left') ? 228 : 36;
  const extraLeft = hud && hud.some((h) => h.position === 'top-left') ? 228 : 36;

  minX -= extraLeft;
  maxX += extraRight;
  minY -= 38;
  maxY += 38;

  const w = Math.max(540, maxX - minX);
  const h = Math.max(330, maxY - minY);

  // Maintain comfortable aspect ratio
  const targetAspect = 1.68;
  let finalW = w;
  let finalH = h;
  if (finalW / finalH < targetAspect) {
    finalW = finalH * targetAspect;
  } else {
    finalH = finalW / targetAspect;
  }

  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;

  return {
    x: cx - finalW / 2,
    y: cy - finalH / 2,
    w: finalW,
    h: finalH,
  };
}
