import React, { useEffect, useRef } from 'react';
import { computeLinkArrow, computeLinkPathD, DEFAULT_ISO_CAMERA, type IsoCameraAngles } from './isoMath';
import type { IsoEntity, IsoLink, PacketEmitter } from './types';

function targetTrimDistance(ent?: IsoEntity): number {
  if (!ent) return 52;
  if (ent.kind === 'crowd') return 60;
  if (ent.kind === 'context-bar' || ent.kind === 'queue') return 58;
  if (ent.kind === 'block') return 62;
  if (ent.kind === 'db') return 56;
  if (ent.kind === 'shield') return 42;
  if (ent.kind === 'device') return 46;
  return 54;
}

interface LinkRendererProps {
  links: IsoLink[];
  entities: IsoEntity[];
  packets?: PacketEmitter[];
  pathRefs: React.MutableRefObject<Map<string, SVGPathElement>>;
  camAngles?: IsoCameraAngles;
}

export const LinkRenderer: React.FC<LinkRendererProps> = ({
  links,
  entities,
  packets = [],
  pathRefs,
  camAngles = DEFAULT_ISO_CAMERA,
}) => {
  const prevIdsRef = useRef<Set<string>>(new Set());
  const byId = new Map(entities.map((e) => [e.id, e]));

  useEffect(() => {
    const nextIds = new Set(links.map((l) => l.id));
    for (const link of links) {
      if (!prevIdsRef.current.has(link.id)) {
        const el = pathRefs.current.get(link.id);
        if (el && link.style === 'solid') {
          try {
            const len = el.getTotalLength();
            if (len > 0) {
              el.style.strokeDasharray = `${len} ${len}`;
              el.style.strokeDashoffset = `${len}`;
              const start = performance.now();
              const dur = 420;
              const tick = (now: number) => {
                const t = Math.min(1, (now - start) / dur);
                const ease = 1 - Math.pow(1 - t, 3);
                el.style.strokeDashoffset = `${len * (1 - ease)}`;
                if (t < 1) {
                  requestAnimationFrame(tick);
                } else {
                  el.style.strokeDasharray = '';
                  el.style.strokeDashoffset = '';
                }
              };
              requestAnimationFrame(tick);
            }
          } catch {
            // Ignore getTotalLength failures in non-rendered trees
          }
        }
      }
    }
    prevIdsRef.current = nextIds;
  }, [links, pathRefs]);

  return (
    <g className="layer-links">
      {links.map((link) => {
        const d = computeLinkPathD(link, byId, camAngles);
        const showArrows = link.arrow !== false && link.style !== 'off';
        const linkPkts = packets.filter((p) => p.linkId === link.id);
        const hasFwd = linkPkts.some((p) => !p.reverse);
        const hasRev = linkPkts.some((p) => Boolean(p.reverse));
        // Match real packet direction: reverse-only -> arrow points to `from`;
        // bidirectional -> both ends (`<->`); forward-only or static -> arrow points to `to`.
        const wantFwd = showArrows && (hasFwd || !hasRev);
        const wantRev = showArrows && hasRev;

        const fwdArrow = wantFwd
          ? computeLinkArrow(link, byId, targetTrimDistance(byId.get(link.to)), false, camAngles)
          : null;
        const revArrow = wantRev
          ? computeLinkArrow(link, byId, targetTrimDistance(byId.get(link.from)), true, camAngles)
          : null;

        return (
          <g key={link.id}>
            <path
              data-link-id={link.id}
              ref={(el) => {
                if (el) pathRefs.current.set(link.id, el);
                else pathRefs.current.delete(link.id);
              }}
              d={d}
              className={`link link--${link.style}`}
            />
            {fwdArrow && (
              <polygon
                points="2,0 -11,-6 -8,0 -11,6"
                transform={`translate(${fwdArrow.x.toFixed(1)}, ${fwdArrow.y.toFixed(1)}) rotate(${fwdArrow.angleDeg.toFixed(1)})`}
                className={`link-arrow link-arrow--${link.style}`}
              />
            )}
            {revArrow && (
              <polygon
                points="2,0 -11,-6 -8,0 -11,6"
                transform={`translate(${revArrow.x.toFixed(1)}, ${revArrow.y.toFixed(1)}) rotate(${revArrow.angleDeg.toFixed(1)})`}
                className={`link-arrow link-arrow--${link.style}`}
              />
            )}
          </g>
        );
      })}
    </g>
  );
};
