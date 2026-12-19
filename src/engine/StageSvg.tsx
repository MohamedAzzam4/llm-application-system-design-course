import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getDict } from '../i18n';
import { useAppStore } from '../state/store';
import { EntityRenderer } from './EntityRenderer';
import { HudCharts } from './HudCharts';
import { computeSceneViewBox, isoToScreen, type ViewBoxRect } from './isoMath';
import { LinkRenderer } from './LinkRenderer';
import { PACKET_COLORS, PacketRunner } from './PacketRunner';
import { SvgDefs } from './SvgDefs';
import type { IsoEntity, MetricChip, StageScene } from './types';

interface StageSvgProps {
  scene: StageScene;
  metrics: MetricChip[];
  interactiveEntities?: boolean;
  selectedEntityId?: string;
  onEntityClick?: (ent: IsoEntity) => void;
  externalReplaySignal?: number;
  paused?: boolean;
  onTogglePause?: () => void;
  onReplay?: () => void;
}

export const StageSvg: React.FC<StageSvgProps> = ({
  scene,
  metrics,
  interactiveEntities,
  selectedEntityId,
  onEntityClick,
  externalReplaySignal = 0,
  paused: controlledPaused,
  onTogglePause,
  onReplay,
}) => {
  const { theme, lang } = useAppStore();
  const dict = getDict(lang);

  const stageRef = useRef<HTMLDivElement>(null);
  const packetLayerRef = useRef<SVGGElement>(null);
  const pathRefs = useRef<Map<string, SVGPathElement>>(new Map());
  const runnerRef = useRef<PacketRunner | null>(null);

  const [localPaused, setLocalPaused] = useState(false);
  const paused = controlledPaused ?? localPaused;
  const [replayKey, setReplayKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Pan & zoom state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
    active: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });
  const [dragging, setDragging] = useState(false);

  const targetVb = useMemo(
    () => computeSceneViewBox(scene.entities, scene.zones, scene.hud),
    [scene.entities, scene.zones, scene.hud]
  );

  const [animVb, setAnimVb] = useState<ViewBoxRect>(targetVb);
  const animVbRef = useRef<ViewBoxRect>(targetVb);

  useEffect(() => {
    const startVb = animVbRef.current;
    const start = performance.now();
    const dur = 360;
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - t, 3);
      const next: ViewBoxRect = {
        x: startVb.x + (targetVb.x - startVb.x) * ease,
        y: startVb.y + (targetVb.y - startVb.y) * ease,
        w: startVb.w + (targetVb.w - startVb.w) * ease,
        h: startVb.h + (targetVb.h - startVb.h) * ease,
      };
      animVbRef.current = next;
      setAnimVb(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [targetVb]);

  // Reset zoom/pan when scene resets significantly
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [scene]);

  // PacketRunner lifecycle
  useEffect(() => {
    const runner = new PacketRunner();
    runnerRef.current = runner;
    return () => {
      runner.destroy();
      runnerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const runner = runnerRef.current;
    if (!runner) return;
    runner.attach(packetLayerRef.current, pathRefs.current);
    runner.configure(scene.packets, true);
  }, [scene]);

  useEffect(() => {
    runnerRef.current?.setPaused(paused);
  }, [paused]);

  const handleReplay = () => {
    setReplayKey((k) => k + 1);
    runnerRef.current?.replay();
    if (paused) {
      if (onTogglePause) onTogglePause();
      else setLocalPaused(false);
    }
    onReplay?.();
  };

  useEffect(() => {
    if (externalReplaySignal > 0) {
      handleReplay();
    }
  }, [externalReplaySignal]);

  const togglePause = () => {
    if (onTogglePause) onTogglePause();
    else setLocalPaused((p) => !p);
  };

  const toggleFullscreen = async () => {
    if (!stageRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await stageRef.current.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Compute zoomed viewBox
  const effectiveVb: ViewBoxRect = {
    x: animVb.x + (animVb.w - animVb.w / zoom) / 2 + pan.x,
    y: animVb.y + (animVb.h - animVb.h / zoom) / 2 + pan.y,
    w: animVb.w / zoom,
    h: animVb.h / zoom,
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey && zoom === 1 && Math.abs(e.deltaY) < 40) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    setZoom((z) => Math.min(2.2, Math.max(0.75, Number((z * factor).toFixed(2)))));
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (zoom <= 1) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
    setDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = ((e.clientX - dragRef.current.startX) / 600) * effectiveVb.w;
    const dy = ((e.clientY - dragRef.current.startY) / 400) * effectiveVb.h;
    setPan({ x: dragRef.current.origX - dx, y: dragRef.current.origY - dy });
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
    setDragging(false);
  };

  return (
    <div ref={stageRef} className={`stage ${paused ? 'is-paused' : ''}`}>
      <div className="stage__topbar">
        <div className="metric-bar">
          {metrics.map((m) => (
            <div
              key={m.id}
              data-level={m.level ?? 'neutral'}
              className={`chip ${m.changed ? 'is-changed' : ''}`}
            >
              <div className="chip__label">{m.label}</div>
              <div key={`${m.id}-${m.value}`} className={`chip__value ${m.changed ? 'is-swap' : ''}`}>
                {m.value}
              </div>
            </div>
          ))}
        </div>

        <div className="stage__controls">
          <button type="button" className="stage-btn" onClick={handleReplay} title="R">
            <span aria-hidden="true">↻</span>
            <span>{dict.replay}</span>
          </button>
          <button
            type="button"
            className={`stage-btn ${paused ? 'is-active' : ''}`}
            onClick={togglePause}
            title="Space"
          >
            <span aria-hidden="true">{paused ? '▶' : '⏸'}</span>
            <span>{paused ? dict.resume : dict.pause}</span>
          </button>
          <button type="button" className="stage-btn" onClick={toggleFullscreen} title={dict.fullscreen}>
            <span aria-hidden="true">{isFullscreen ? '⤢' : '⛶'}</span>
          </button>
        </div>
      </div>

      <div
        className={`stage__canvas ${zoom > 1 ? 'is-zoomed' : ''} ${dragging ? 'is-dragging' : ''}`}
        onWheel={handleWheel}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <svg
          className="stage-svg"
          viewBox={`${effectiveVb.x.toFixed(1)} ${effectiveVb.y.toFixed(1)} ${effectiveVb.w.toFixed(1)} ${effectiveVb.h.toFixed(1)}`}
          preserveAspectRatio="xMidYMid meet"
        >
          <SvgDefs theme={theme} />

          {/* 1. Masked 2:1 Isometric Diamond Grid */}
          <rect
            className="stage-grid"
            x={effectiveVb.x - 400}
            y={effectiveVb.y - 400}
            width={effectiveVb.w + 800}
            height={effectiveVb.h + 800}
            fill="url(#iso-grid)"
            mask="url(#grid-mask)"
          />

          {/* 2. Floor Zones / Trust Boundaries */}
          <g className="layer-floor">
            {(scene.zones ?? []).map((z) => {
              const p1 = isoToScreen(z.gx1, z.gy1);
              const p2 = isoToScreen(z.gx2, z.gy1);
              const p3 = isoToScreen(z.gx2, z.gy2);
              const p4 = isoToScreen(z.gx1, z.gy2);
              const stroke =
                z.tone === 'untrusted'
                  ? 'var(--red-strong)'
                  : z.tone === 'trusted' || z.tone === 'sandbox'
                    ? 'var(--green-2)'
                    : z.tone === 'offline'
                      ? 'var(--blue)'
                      : 'var(--line-strong)';
              const fill =
                z.tone === 'untrusted'
                  ? 'rgba(229,83,75,0.06)'
                  : z.tone === 'trusted' || z.tone === 'sandbox'
                    ? 'rgba(63,154,77,0.07)'
                    : z.tone === 'offline'
                      ? 'rgba(47,134,206,0.06)'
                      : 'rgba(255,255,255,0.02)';
              return (
                <g key={z.id}>
                  <path
                    d={`M${p1.x},${p1.y} L${p2.x},${p2.y} L${p3.x},${p3.y} L${p4.x},${p4.y} Z`}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="1.4"
                    strokeDasharray="6 4"
                  />
                  <text
                    x={p1.x}
                    y={p1.y - 8}
                    textAnchor="middle"
                    fill={stroke}
                    fontSize="9.5"
                    fontWeight="800"
                    letterSpacing="0.06em"
                  >
                    {z.label.toUpperCase()}
                  </text>
                </g>
              );
            })}
          </g>

          {/* 3. Links */}
          <LinkRenderer links={scene.links} entities={scene.entities} pathRefs={pathRefs} />

          {/* 4. Packet Layer (rAF mutated) */}
          <g className="layer-packets" ref={packetLayerRef} />

          {/* 5 & 6. Isometric Entities & Floating Pills */}
          <EntityRenderer
            entities={scene.entities}
            interactive={interactiveEntities}
            selectedId={selectedEntityId}
            onEntityClick={onEntityClick}
          />

          {/* 7. Embedded HUD Mini-Charts */}
          <HudCharts cards={scene.hud} vb={effectiveVb} replayKey={replayKey} />
        </svg>
      </div>

      <div className="stage__bottom">
        <div className="stage-legend">
          {scene.legend.map((k) => {
            const meta = PACKET_COLORS[k];
            return (
              <span key={k} className="legend-item">
                <span className="legend-dot" style={{ background: meta.fill }} />
                <span>{meta.label}</span>
              </span>
            );
          })}
        </div>

        <div className="zoom-pill">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
          >
            −
          </button>
          <span>{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
          >
            +
          </button>
          {zoom !== 1 && (
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
            >
              1:1
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
