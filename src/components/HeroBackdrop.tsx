import React, { useEffect, useRef } from 'react';

interface Particle {
  xFrac: number;
  yFrac: number;
  r: number;
  speed: number;
  alpha: number;
  phase: number;
}

const PARTICLES: Particle[] = Array.from({ length: 24 }, (_, idx) => ({
  xFrac: ((idx * 37 + 13) % 97) / 100,
  yFrac: ((idx * 53 + 7) % 100) / 100,
  r: 1.3 + (idx % 4) * 0.75,
  speed: 0.008 + (idx % 5) * 0.0035,
  alpha: 0.16 + (idx % 4) * 0.07,
  phase: idx * 0.7,
}));

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawScallopedSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  alpha = 1
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = alpha;

  // Ribbon tails beneath the seal
  ctx.fillStyle = 'rgba(74, 120, 176, 0.24)';
  ctx.strokeStyle = 'rgba(15, 27, 49, 0.22)';
  ctx.lineWidth = Math.max(1, radius * 0.04);

  const drawRibbon = (dir: -1 | 1) => {
    ctx.beginPath();
    ctx.moveTo(dir * radius * 0.18, radius * 0.55);
    ctx.lineTo(dir * radius * 0.62, radius * 1.55);
    ctx.lineTo(dir * radius * 0.26, radius * 1.32);
    ctx.lineTo(dir * radius * 0.04, radius * 1.58);
    ctx.lineTo(dir * radius * 0.04, radius * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  drawRibbon(-1);
  drawRibbon(1);

  // Rotating 16-point scalloped rosette
  ctx.save();
  ctx.rotate(rotation);
  const teeth = 16;
  ctx.beginPath();
  for (let i = 0; i <= teeth * 2; i++) {
    const angle = (i / (teeth * 2)) * Math.PI * 2;
    const rad = i % 2 === 0 ? radius : radius * 0.87;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  const sealGrad = ctx.createRadialGradient(0, -radius * 0.2, radius * 0.1, 0, 0, radius);
  sealGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  sealGrad.addColorStop(0.65, 'rgba(222, 234, 249, 0.92)');
  sealGrad.addColorStop(1, 'rgba(74, 120, 176, 0.42)');
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(74, 120, 176, 0.62)';
  ctx.lineWidth = Math.max(1, radius * 0.045);
  ctx.stroke();
  ctx.restore();

  // Inner concentric rings + subtle checkmark emblem
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.66, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(15, 27, 49, 0.36)';
  ctx.lineWidth = Math.max(1, radius * 0.038);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.52, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(74, 120, 176, 0.35)';
  ctx.setLineDash([radius * 0.08, radius * 0.08]);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.beginPath();
  ctx.moveTo(-radius * 0.22, radius * 0.02);
  ctx.lineTo(-radius * 0.05, radius * 0.19);
  ctx.lineTo(radius * 0.25, -radius * 0.16);
  ctx.strokeStyle = 'rgba(15, 27, 49, 0.68)';
  ctx.lineWidth = Math.max(1.4, radius * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.stroke();

  ctx.restore();
}

function cubicBezierPoint(
  t: number,
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number]
): [number, number] {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return [
    uuu * p0[0] + 3 * uu * t * p1[0] + 3 * u * tt * p2[0] + ttt * p3[0],
    uuu * p0[1] + 3 * uu * t * p1[1] + 3 * u * tt * p2[1] + ttt * p3[1],
  ];
}

/**
 * Bespoke CertiFlow Glassmorphic Backdrop:
 * Renders soft studio light caustics, layered floating glass certificate sheets,
 * a rotating geometric seal, and spreadsheet-to-certificate flow ribbons.
 */
export const HeroBackdrop: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 1280;
    let height = 720;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId: number | null = null;
    const startMs = performance.now();

    const pointer = { targetX: 0, targetY: 0, currentX: 0, currentY: 0 };
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(320, rect.width || window.innerWidth);
      height = Math.max(320, rect.height || window.innerHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };

    const drawFrame = (nowMs: number, staticMode = false) => {
      const tSec = staticMode ? 0 : (nowMs - startMs) * 0.001;

      if (!staticMode) {
        pointer.currentX += (pointer.targetX - pointer.currentX) * 0.05;
        pointer.currentY += (pointer.targetY - pointer.currentY) * 0.05;
      }

      const px = pointer.currentX * 14;
      const py = pointer.currentY * 14;

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Pale Studio Base Gradient
      const baseGrad = ctx.createLinearGradient(0, 0, width, height);
      baseGrad.addColorStop(0, '#EAF0F8');
      baseGrad.addColorStop(0.5, '#E3ECF6');
      baseGrad.addColorStop(1, '#DCE7F4');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Soft Breathing Studio Caustic Orbs
      const drawOrb = (
        cx: number,
        cy: number,
        radius: number,
        innerColor: string,
        outerColor: string
      ) => {
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        g.addColorStop(0, innerColor);
        g.addColorStop(1, outerColor);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
      };

      drawOrb(
        width * 0.52 + Math.sin(tSec * 0.35) * 28 + px * 0.4,
        height * 0.44 + Math.cos(tSec * 0.28) * 18 + py * 0.4,
        Math.max(width, height) * 0.52,
        'rgba(255, 255, 255, 0.85)',
        'rgba(255, 255, 255, 0)'
      );
      drawOrb(
        width * 0.66 + Math.cos(tSec * 0.24) * 32 - px * 0.5,
        height * 0.28 + Math.sin(tSec * 0.3) * 22 - py * 0.5,
        Math.max(width, height) * 0.38,
        'rgba(124, 181, 245, 0.24)',
        'rgba(124, 181, 245, 0)'
      );
      drawOrb(
        width * 0.34 + Math.sin(tSec * 0.22) * 24 + px * 0.3,
        height * 0.72 + Math.cos(tSec * 0.26) * 20 + py * 0.3,
        Math.max(width, height) * 0.4,
        'rgba(74, 120, 176, 0.16)',
        'rgba(74, 120, 176, 0)'
      );

      // 3. Subtle Studio Coordinate Dot Matrix
      const gridStep = Math.max(26, Math.min(38, width * 0.026));
      ctx.fillStyle = 'rgba(15, 27, 49, 0.055)';
      for (let gx = gridStep * 0.5; gx < width; gx += gridStep) {
        for (let gy = gridStep * 0.5; gy < height; gy += gridStep) {
          const dx = (gx - width * 0.5) / (width * 0.5);
          const dy = (gy - height * 0.5) / (height * 0.5);
          const distSq = dx * dx + dy * dy;
          if (distSq < 0.85) {
            ctx.beginPath();
            ctx.arc(gx, gy, 1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 4. Data-to-Certificate Flow Curves & Traveling Light Pulses
      const ribbons: Array<[number, number, number, number, number, number, number, number, number]> = [
        [-0.05, 0.68, 0.24, 0.58, 0.52, 0.38, 1.04, 0.3, 0.22],
        [-0.06, 0.76, 0.28, 0.66, 0.56, 0.47, 1.05, 0.4, 0.17],
        [0.08, 0.96, 0.36, 0.72, 0.6, 0.54, 1.03, 0.52, 0.2],
        [0.18, 0.14, 0.44, 0.34, 0.66, 0.62, 1.02, 0.78, 0.14],
      ];

      ribbons.forEach(([x0, y0, x1, y1, x2, y2, x3, y3, spd], i) => {
        const p0: [number, number] = [x0 * width, y0 * height];
        const p1: [number, number] = [x1 * width + px * 0.4, y1 * height + py * 0.4];
        const p2: [number, number] = [x2 * width - px * 0.4, y2 * height - py * 0.4];
        const p3: [number, number] = [x3 * width, y3 * height];

        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
        ctx.strokeStyle = 'rgba(74, 120, 176, 0.13)';
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Traveling luminous data node along each Bezier ribbon
        const pulseT = (tSec * spd + i * 0.27) % 1;
        const [bx, by] = cubicBezierPoint(pulseT, p0, p1, p2, p3);
        const pulseGlow = ctx.createRadialGradient(bx, by, 0, bx, by, 14);
        pulseGlow.addColorStop(0, 'rgba(74, 120, 176, 0.42)');
        pulseGlow.addColorStop(0.5, 'rgba(124, 181, 245, 0.18)');
        pulseGlow.addColorStop(1, 'rgba(124, 181, 245, 0)');
        ctx.fillStyle = pulseGlow;
        ctx.beginPath();
        ctx.arc(bx, by, 14, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });

      // 5. Central Layered Glass Certificate Plates & Rotating Seal Motif
      const scaleRef = Math.min(width / 1280, height / 900);
      const plateW = Math.max(210, 390 * scaleRef);
      const plateH = plateW * 0.7;
      const centerX = width * 0.515 + px;
      const centerY = height * 0.51 + py;

      const drawGlassPlate = (
        offsetX: number,
        offsetY: number,
        angleRad: number,
        fillTop: string,
        fillBot: string,
        borderAlpha: number,
        withOrnament: boolean
      ) => {
        ctx.save();
        ctx.translate(centerX + offsetX, centerY + offsetY);
        ctx.rotate(angleRad);

        const x = -plateW / 2;
        const y = -plateH / 2;
        const radius = Math.max(12, 22 * scaleRef);

        ctx.shadowColor = 'rgba(28, 52, 92, 0.08)';
        ctx.shadowBlur = 32 * scaleRef;
        ctx.shadowOffsetY = 14 * scaleRef;

        drawRoundedRectPath(ctx, x, y, plateW, plateH, radius);
        const cardGrad = ctx.createLinearGradient(x, y, x + plateW, y + plateH);
        cardGrad.addColorStop(0, fillTop);
        cardGrad.addColorStop(1, fillBot);
        ctx.fillStyle = cardGrad;
        ctx.fill();

        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = `rgba(255, 255, 255, ${borderAlpha})`;
        ctx.lineWidth = Math.max(1, 1.4 * scaleRef);
        ctx.stroke();

        // Outer cool steel accent hairline
        drawRoundedRectPath(ctx, x, y, plateW, plateH, radius);
        ctx.strokeStyle = 'rgba(74, 120, 176, 0.16)';
        ctx.lineWidth = Math.max(0.8, 0.9 * scaleRef);
        ctx.stroke();

        if (withOrnament) {
          // Animated soft diagonal glass sheen sweep across the front plate
          ctx.save();
          drawRoundedRectPath(ctx, x, y, plateW, plateH, radius);
          ctx.clip();

          const sheenShift = ((tSec * 0.16) % 1) * (plateW * 2.2) - plateW * 1.1;
          const sheenGrad = ctx.createLinearGradient(
            sheenShift - plateW * 0.35,
            y,
            sheenShift + plateW * 0.35,
            y + plateH
          );
          sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
          sheenGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.35)');
          sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
          ctx.fillStyle = sheenGrad;
          ctx.fillRect(x, y, plateW, plateH);
          ctx.restore();

          // Inner double certificate frame
          const pad = plateW * 0.075;
          drawRoundedRectPath(
            ctx,
            x + pad,
            y + pad,
            plateW - pad * 2,
            plateH - pad * 2,
            radius * 0.55
          );
          ctx.strokeStyle = 'rgba(74, 120, 176, 0.24)';
          ctx.lineWidth = Math.max(1, 1.1 * scaleRef);
          ctx.stroke();

          // Minimalist certificate typography silhouette bars (low contrast so foreground text dominates)
          ctx.fillStyle = 'rgba(15, 27, 49, 0.09)';
          drawRoundedRectPath(ctx, -plateW * 0.2, y + plateH * 0.19, plateW * 0.4, 5 * scaleRef, 3);
          ctx.fill();

          // Highlighted Auto-Fit recipient name pill outline
          drawRoundedRectPath(
            ctx,
            -plateW * 0.28,
            -plateH * 0.09,
            plateW * 0.56,
            plateH * 0.17,
            7 * scaleRef
          );
          ctx.fillStyle = 'rgba(74, 120, 176, 0.08)';
          ctx.fill();
          ctx.setLineDash([4 * scaleRef, 4 * scaleRef]);
          ctx.strokeStyle = 'rgba(74, 120, 176, 0.32)';
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.fillStyle = 'rgba(15, 27, 49, 0.08)';
          drawRoundedRectPath(
            ctx,
            -plateW * 0.24,
            plateH * 0.14,
            plateW * 0.48,
            4 * scaleRef,
            2
          );
          ctx.fill();

          // Subtle signature rule on bottom-left
          ctx.strokeStyle = 'rgba(15, 27, 49, 0.16)';
          ctx.beginPath();
          ctx.moveTo(x + pad * 1.6, y + plateH - pad * 1.75);
          ctx.lineTo(x + pad * 1.6 + plateW * 0.24, y + plateH - pad * 1.75);
          ctx.stroke();

          // Rotating official seal rosette on bottom-right corner
          drawScallopedSeal(
            ctx,
            x + plateW - pad * 2.15,
            y + plateH - pad * 2.1,
            plateW * 0.085,
            tSec * 0.22,
            0.85
          );
        }

        ctx.restore();
      };

      // Back stack sheets (depth layers)
      drawGlassPlate(
        -26 * scaleRef + Math.sin(tSec * 0.55 + 1.2) * 5,
        16 * scaleRef + Math.cos(tSec * 0.62 + 1.2) * 7,
        -0.085 + Math.sin(tSec * 0.35) * 0.008,
        'rgba(255, 255, 255, 0.42)',
        'rgba(230, 237, 246, 0.24)',
        0.55,
        false
      );

      drawGlassPlate(
        20 * scaleRef + Math.cos(tSec * 0.5 + 0.5) * 5,
        -12 * scaleRef + Math.sin(tSec * 0.58 + 0.5) * 7,
        0.055 + Math.cos(tSec * 0.38) * 0.008,
        'rgba(255, 255, 255, 0.54)',
        'rgba(235, 242, 250, 0.3)',
        0.7,
        false
      );

      // Front hero glass certificate sheet
      drawGlassPlate(
        Math.sin(tSec * 0.48) * 4,
        Math.cos(tSec * 0.65) * 8,
        -0.015 + Math.sin(tSec * 0.3) * 0.006,
        'rgba(255, 255, 255, 0.72)',
        'rgba(242, 247, 254, 0.42)',
        0.88,
        true
      );

      // 6. Soft Floating Ambient Particles
      PARTICLES.forEach((p) => {
        const yOffset = staticMode ? 0 : (tSec * p.speed) % 1;
        const cy = ((p.yFrac - yOffset + 1) % 1) * height;
        const cx = p.xFrac * width + Math.sin(tSec * 0.7 + p.phase) * 14;
        ctx.beginPath();
        ctx.arc(cx, cy, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(74, 120, 176, ${p.alpha})`;
        ctx.fill();
      });

      ctx.restore();
    };

    const tick = (now: number) => {
      drawFrame(now, false);
      rafId = window.requestAnimationFrame(tick);
    };

    const startOrPause = () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      if (motionQuery.matches) {
        drawFrame(performance.now(), true);
        return;
      }
      if (!document.hidden) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      pointer.targetX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      pointer.targetY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };

    const onVisibilityChange = () => {
      startOrPause();
    };

    resize();
    startOrPause();

    const ro = new ResizeObserver(() => {
      resize();
      if (motionQuery.matches) drawFrame(performance.now(), true);
    });
    ro.observe(canvas);

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery.addEventListener('change', startOrPause);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery.removeEventListener('change', startOrPause);
    };
  }, []);

  return <canvas ref={canvasRef} className="bg" aria-hidden="true" />;
};
