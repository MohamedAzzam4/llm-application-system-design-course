import type { HudCardSpec, IsoEntity, IsoLink, IsoZone } from './types';

export interface Point2D {
  x: number;
  y: number;
}

/**
 * Exact 2:1 isometric projection matching the 28x14 diamond grid.
 */
export function isoToScreen(gx: number, gy: number): Point2D {
  return {
    x: (gx - gy) * 76,
    y: (gx + gy) * 38,
  };
}

export function computeLinkPathD(
  link: IsoLink,
  entitiesById: Map<string, IsoEntity>
): string {
  const fromEnt = entitiesById.get(link.from);
  const toEnt = entitiesById.get(link.to);
  if (!fromEnt || !toEnt) return 'M0,0 L0,0';

  const pts: Point2D[] = [isoToScreen(fromEnt.gx, fromEnt.gy)];
  if (link.waypoints && link.waypoints.length > 0) {
    for (const [wx, wy] of link.waypoints) {
      pts.push(isoToScreen(wx, wy));
    }
  }
  pts.push(isoToScreen(toEnt.gx, toEnt.gy));

  return pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');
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
    const padX = ent.kind === 'crowd' ? 115 : ent.kind === 'context-bar' ? 105 : 78;
    const padYTop = ent.kind === 'llm' ? 92 : 76;
    const padYBot = ent.kind === 'crowd' ? 68 : 66;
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
