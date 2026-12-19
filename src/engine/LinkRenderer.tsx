import React, { useEffect, useRef } from 'react';
import { computeLinkPathD } from './isoMath';
import type { IsoEntity, IsoLink } from './types';

interface LinkRendererProps {
  links: IsoLink[];
  entities: IsoEntity[];
  pathRefs: React.MutableRefObject<Map<string, SVGPathElement>>;
}

export const LinkRenderer: React.FC<LinkRendererProps> = ({
  links,
  entities,
  pathRefs,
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
        const d = computeLinkPathD(link, byId);
        return (
          <path
            key={link.id}
            data-link-id={link.id}
            ref={(el) => {
              if (el) pathRefs.current.set(link.id, el);
              else pathRefs.current.delete(link.id);
            }}
            d={d}
            className={`link link--${link.style}`}
          />
        );
      })}
    </g>
  );
};
