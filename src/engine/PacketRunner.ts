import type { PacketEmitter, PacketKind } from './types';

export const PACKET_COLORS: Record<PacketKind, { fill: string; label: string }> = {
  req: { fill: '#e8834d', label: 'request' },
  prefill: { fill: '#5eaee8', label: 'prefill prompt' },
  reason: { fill: '#9f86ff', label: 'hidden reasoning' },
  token: { fill: '#62d26f', label: 'streamed token' },
  retrieve: { fill: '#38bdf8', label: 'retrieved evidence' },
  tool: { fill: '#e8a33a', label: 'tool call' },
  back: { fill: '#4caf50', label: 'verified response' },
  slow: { fill: '#e8a33a', label: 'queued / slow' },
  poison: { fill: '#f0685f', label: 'blocked / injection' },
  audit: { fill: '#9699a3', label: 'trace / audit' },
};

interface ActiveParticle {
  el: SVGGElement;
  linkId: string;
  kind: PacketKind;
  startTime: number;
  durationMs: number;
  reverse: boolean;
  arrivalFx: 'ok' | 'fail' | 'none';
}

export class PacketRunner {
  private layer: SVGGElement | null = null;
  private paths: Map<string, SVGPathElement> = new Map();
  private emitters: PacketEmitter[] = [];
  private active: ActiveParticle[] = [];
  private lastEmit: number[] = [];
  private rafId: number | null = null;
  private paused = false;
  private simTime = 0;
  private lastFrameTs = 0;

  attach(layer: SVGGElement | null, paths: Map<string, SVGPathElement>) {
    this.layer = layer;
    this.paths = paths;
  }

  configure(emitters: PacketEmitter[], resetTimeline = true) {
    this.emitters = emitters;
    if (resetTimeline) {
      this.clearParticles();
      this.simTime = 0;
      this.lastEmit = emitters.map((e) => -(e.intervalMs - (e.delayMs ?? 0)));
    } else {
      this.lastEmit = emitters.map((e) => this.simTime - (e.intervalMs - (e.delayMs ?? 0)));
    }
    this.ensureLoop();
  }

  setPaused(paused: boolean) {
    this.paused = paused;
    if (!paused) {
      this.lastFrameTs = performance.now();
      this.ensureLoop();
    }
  }

  replay() {
    this.clearParticles();
    this.simTime = 0;
    this.lastEmit = this.emitters.map((e) => -(e.intervalMs - (e.delayMs ?? 0)));
    this.lastFrameTs = performance.now();
    this.ensureLoop();
  }

  destroy() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.clearParticles();
  }

  private clearParticles() {
    this.active = [];
    if (this.layer) {
      while (this.layer.firstChild) {
        this.layer.removeChild(this.layer.firstChild);
      }
    }
  }

  private ensureLoop() {
    if (this.rafId !== null) return;
    this.lastFrameTs = performance.now();
    const step = (now: number) => {
      this.rafId = requestAnimationFrame(step);
      if (this.paused || document.hidden || !this.layer) {
        this.lastFrameTs = now;
        return;
      }
      const dt = Math.min(64, Math.max(0, now - this.lastFrameTs));
      this.lastFrameTs = now;
      this.simTime += dt;
      this.tick();
    };
    this.rafId = requestAnimationFrame(step);
  }

  private spawnParticle(em: PacketEmitter, offsetMs: number) {
    if (!this.layer) return;
    const ns = 'http://www.w3.org/2000/svg';
    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', `pkt pkt--${em.kind}${em.kind === 'slow' ? ' pkt--held' : ''}`);
    const circle = document.createElementNS(ns, 'circle');
    const r = em.kind === 'prefill' ? 6.0 : em.kind === 'audit' ? 4.6 : 5.2;
    circle.setAttribute('r', String(r));
    circle.setAttribute('fill', PACKET_COLORS[em.kind].fill);
    circle.setAttribute('stroke', 'var(--paper)');
    circle.setAttribute('stroke-width', '1.6');
    g.appendChild(circle);
    this.layer.appendChild(g);

    this.active.push({
      el: g,
      linkId: em.linkId,
      kind: em.kind,
      startTime: this.simTime + offsetMs,
      durationMs: em.durationMs,
      reverse: Boolean(em.reverse),
      arrivalFx: em.arrivalFx ?? 'none',
    });
  }

  private spawnArrivalFx(x: number, y: number, kind: 'ok' | 'fail') {
    if (!this.layer) return;
    const ns = 'http://www.w3.org/2000/svg';
    const g = document.createElementNS(ns, 'g');
    g.setAttribute('class', `fx fx--${kind}`);
    g.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);

    const ring = document.createElementNS(ns, 'circle');
    ring.setAttribute('class', 'fx-ring');
    ring.setAttribute('r', '7');
    g.appendChild(ring);

    if (kind === 'fail') {
      const x1 = document.createElementNS(ns, 'path');
      x1.setAttribute('class', 'fx-x');
      x1.setAttribute('d', 'M-4,-4 L4,4 M4,-4 L-4,4');
      g.appendChild(x1);
    }

    this.layer.appendChild(g);
    window.setTimeout(() => {
      if (g.parentNode === this.layer) {
        this.layer?.removeChild(g);
      }
    }, 680);
  }

  private tick() {
    if (!this.layer) return;

    // Emit due bursts
    this.emitters.forEach((em, idx) => {
      const last = this.lastEmit[idx] ?? 0;
      if (this.simTime - last >= em.intervalMs) {
        this.lastEmit[idx] = this.simTime;
        const count = em.count ?? 1;
        for (let c = 0; c < count; c++) {
          this.spawnParticle(em, c * 150);
        }
      }
    });

    // Advance particles
    const survivors: ActiveParticle[] = [];
    for (const p of this.active) {
      if (this.simTime < p.startTime) {
        p.el.setAttribute('opacity', '0');
        survivors.push(p);
        continue;
      }
      const path = this.paths.get(p.linkId);
      if (!path) {
        // Keep waiting briefly in case SVG ref mounts on next commit
        if (this.simTime - p.startTime > p.durationMs) {
          p.el.remove();
        } else {
          p.el.setAttribute('opacity', '0');
          survivors.push(p);
        }
        continue;
      }
      let len = 0;
      try {
        len = path.getTotalLength();
      } catch {
        p.el.remove();
        continue;
      }
      const progress = (this.simTime - p.startTime) / p.durationMs;
      if (progress >= 1) {
        if (p.arrivalFx !== 'none' && len > 0) {
          const endDist = p.reverse ? 0 : len;
          const pt = path.getPointAtLength(endDist);
          this.spawnArrivalFx(pt.x, pt.y, p.arrivalFx);
        }
        p.el.remove();
        continue;
      }

      const dist = p.reverse ? len * (1 - progress) : len * progress;
      const pt = path.getPointAtLength(dist);
      p.el.setAttribute('opacity', progress > 0.88 ? String((1 - progress) / 0.12) : '1');
      p.el.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      survivors.push(p);
    }
    this.active = survivors;
  }
}
