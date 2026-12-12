import React, { useEffect, useRef } from 'react';
import type {
  AppSettings,
  HandChannel,
  HandTrackingState,
  NoteEvent,
  Point3D,
} from '../types/music';

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingNote {
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  label: string;
  color: string;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [0, 17], [17, 18], [18, 19], [19, 20],
];

const FINGERTIPS = new Set([4, 8, 12, 16, 20]);

interface NeonEffectsProps {
  handsRef: React.MutableRefObject<Record<HandChannel, HandTrackingState>>;
  pendingEventsRef: React.MutableRefObject<NoteEvent[]>;
  settings: AppSettings;
  paused: boolean;
}

export const NeonEffects: React.FC<NeonEffectsProps> = ({
  handsRef,
  pendingEventsRef,
  settings,
  paused,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef({
    settings,
    paused,
  });
  stateRef.current = { settings, paused };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const trails: Record<HandChannel, TrailPoint[]> = { left: [], right: [] };
    const particles: Particle[] = [];
    const floatingNotes: FloatingNote[] = [];
    const shockwaves: Shockwave[] = [];
    let lastTriggerByChannel: Record<HandChannel, number> = { left: 0, right: 0 };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = parent.clientHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastTime = performance.now();

    const spawnBurst = (
      px: number,
      py: number,
      channel: HandChannel,
      label: string,
      velocity: number,
      dualHarmony: boolean,
      curSettings: AppSettings
    ) => {
      const palette =
        channel === 'left'
          ? ['#06B6D4', '#38BDF8', '#67E8F9']
          : ['#D946EF', '#A855F7', '#F472B6'];

      const count = Math.round(
        (dualHarmony ? 24 : 14) * curSettings.particleDensity * curSettings.effectsIntensity
      );
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / Math.max(1, count) + Math.random() * 0.4;
        const speed = (65 + Math.random() * 170) * (0.65 + velocity * 0.6);
        particles.push({
          x: px,
          y: py,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.35,
          size: 2 + Math.random() * 3.2,
          color: palette[i % palette.length],
        });
      }

      shockwaves.push({
        x: px,
        y: py,
        radius: 10,
        maxRadius: (dualHarmony ? 110 : 74) * (0.6 + curSettings.effectsIntensity * 0.5),
        life: 0,
        color: palette[0],
      });

      floatingNotes.push({
        x: px,
        y: py - 14,
        vy: -52 - Math.random() * 24,
        life: 0,
        maxLife: 1.05,
        label: `♪ ${label}`,
        color: palette[2],
      });
    };

    const drawHand = (
      hand: HandTrackingState,
      w: number,
      h: number,
      dt: number,
      curSettings: AppSettings
    ) => {
      const isLeft = hand.channel === 'left';
      const primary = isLeft ? '#06B6D4' : '#D946EF';
      const secondary = isLeft ? '#38BDF8' : '#A855F7';
      const glow = isLeft ? 'rgba(6, 182, 212, 0.7)' : 'rgba(217, 70, 239, 0.7)';

      // Record fingertip trail when detected
      if (hand.detected && curSettings.effectsEnabled) {
        const tip = hand.indexTip;
        trails[hand.channel].push({
          x: tip.x * w,
          y: tip.y * h,
          age: 0,
        });
      }

      const maxAge = 0.25 + curSettings.trailLength * 0.75;
      const trailArr = trails[hand.channel];
      for (let i = trailArr.length - 1; i >= 0; i--) {
        trailArr[i].age += dt;
        if (trailArr[i].age > maxAge) {
          trailArr.splice(i, 1);
        }
      }

      // Render laser movement trail
      if (curSettings.effectsEnabled && trailArr.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = glow;
        ctx.shadowBlur = 14 * curSettings.effectsIntensity;
        for (let i = 1; i < trailArr.length; i++) {
          const p0 = trailArr[i - 1];
          const p1 = trailArr[i];
          const alpha = Math.max(0, 1 - p1.age / maxAge) * (0.45 + curSettings.effectsIntensity * 0.55);
          ctx.strokeStyle = isLeft
            ? `rgba(56, 189, 248, ${alpha.toFixed(3)})`
            : `rgba(217, 70, 239, ${alpha.toFixed(3)})`;
          ctx.lineWidth = (1.5 + (i / trailArr.length) * 4.5) * (0.6 + curSettings.effectsIntensity * 0.5);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (!hand.detected || hand.landmarks.length < 21) return;

      const lms: Point3D[] = hand.landmarks;
      ctx.save();
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.2;
      ctx.shadowColor = glow;
      ctx.shadowBlur = curSettings.effectsEnabled ? 10 * curSettings.effectsIntensity : 0;

      // Draw 21-landmark skeleton
      for (const [a, b] of HAND_CONNECTIONS) {
        const pa = lms[a];
        const pb = lms[b];
        if (!pa || !pb) continue;
        ctx.beginPath();
        ctx.moveTo(pa.x * w, pa.y * h);
        ctx.lineTo(pb.x * w, pb.y * h);
        ctx.stroke();
      }

      // Draw fingertip laser rays & joints
      for (let i = 0; i < lms.length; i++) {
        const pt = lms[i];
        const px = pt.x * w;
        const py = pt.y * h;
        const isTip = FINGERTIPS.has(i);

        if (isTip && curSettings.effectsEnabled && !hand.isClosedFist) {
          // Subtle neon laser line extending from fingertip toward the upper pitch rail
          const mcp = lms[Math.max(0, i - 3)];
          if (mcp) {
            const dx = pt.x - mcp.x;
            const dy = pt.y - mcp.y;
            const beamLen = (hand.isOpenPalm ? 75 : 42) * curSettings.effectsIntensity;
            const mag = Math.max(0.001, Math.hypot(dx, dy));
            const grad = ctx.createLinearGradient(
              px,
              py,
              px + (dx / mag) * beamLen,
              py + (dy / mag) * beamLen
            );
            grad.addColorStop(0, secondary);
            grad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(px, py);
            ctx.lineTo(px + (dx / mag) * beamLen, py + (dy / mag) * beamLen);
            ctx.stroke();
          }
        }

        ctx.fillStyle = isTip ? '#FFFFFF' : secondary;
        ctx.beginPath();
        ctx.arc(px, py, isTip ? 4.5 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Pinch indicator ring between thumb & index
      if (hand.isPinched) {
        const ix = hand.indexTip.x * w;
        const iy = hand.indexTip.y * h;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ix, iy, 14, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      resize();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      if (w === 0 || h === 0) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const { settings: curSettings, paused: isPaused } = stateRef.current;

      // Consume queued audio trigger events for synchronized visual bursts
      const events = pendingEventsRef.current;
      while (events.length > 0) {
        const ev = events.shift()!;
        const other: HandChannel = ev.channel === 'left' ? 'right' : 'left';
        const dualHarmony = now - lastTriggerByChannel[other] < 180;
        lastTriggerByChannel[ev.channel] = now;
        if (curSettings.effectsEnabled) {
          spawnBurst(
            ev.x * w,
            ev.y * h,
            ev.channel,
            ev.note.name,
            ev.velocity,
            dualHarmony,
            curSettings
          );
        }
      }

      if (!isPaused) {
        drawHand(handsRef.current.left, w, h, dt, curSettings);
        drawHand(handsRef.current.right, w, h, dt, curSettings);
      }

      // Draw Dual-Hand harmonic bridge arc if both hands are simultaneously active
      const leftH = handsRef.current.left;
      const rightH = handsRef.current.right;
      if (curSettings.effectsEnabled && leftH.detected && rightH.detected) {
        const lx = leftH.palmCenter.x * w;
        const ly = leftH.palmCenter.y * h;
        const rx = rightH.palmCenter.x * w;
        const ry = rightH.palmCenter.y * h;
        const grad = ctx.createLinearGradient(lx, ly, rx, ry);
        grad.addColorStop(0, 'rgba(6, 182, 212, 0.35)');
        grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.25)');
        grad.addColorStop(1, 'rgba(217, 70, 239, 0.35)');
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(rx, ry);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Update & draw shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const s = shockwaves[i];
        s.life += dt;
        const t = s.life / 0.45;
        if (t >= 1) {
          shockwaves.splice(i, 1);
          continue;
        }
        const radius = s.radius + (s.maxRadius - s.radius) * (1 - Math.pow(1 - t, 2));
        ctx.save();
        ctx.globalAlpha = (1 - t) * 0.75;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 2.5 * (1 - t);
        ctx.beginPath();
        ctx.arc(s.x, s.y, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 0.94;
        p.vy *= 0.94;
        const alpha = 1 - p.life / p.maxLife;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + alpha * 0.5), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Update & draw floating musical notes
      ctx.font = '600 15px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      for (let i = floatingNotes.length - 1; i >= 0; i--) {
        const fn = floatingNotes[i];
        fn.life += dt;
        if (fn.life >= fn.maxLife) {
          floatingNotes.splice(i, 1);
          continue;
        }
        fn.y += fn.vy * dt;
        const alpha = Math.min(1, (1 - fn.life / fn.maxLife) * 1.4);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fn.color;
        ctx.shadowColor = fn.color;
        ctx.shadowBlur = 10;
        ctx.fillText(fn.label, fn.x, fn.y);
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [handsRef, pendingEventsRef]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="neon-effects-canvas"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
};
