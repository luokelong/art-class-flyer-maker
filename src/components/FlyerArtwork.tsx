import React from 'react';
import type { FrameStyleId, IllustrationSceneId } from '../types/print';

export interface FlyerVectorPalette {
  pageFill: string;
  ink: string;
  inkSoft: string;
  accent: string;
  accentSoft: string;
  muted: string;
  cutLine: string;
}

function fmt(n: number): string {
  return n.toFixed(1);
}

/**
 * Generates a continuous hand-drawn cursive scallop-and-loop border path
 * matching an illustrative ribbon frame while staying strictly inside (x, y, w, h).
 */
function buildLoopyRibbonPath(
  x: number,
  y: number,
  w: number,
  h: number,
  compact: boolean
): string {
  const outH = compact ? 7.5 : 12.5;
  const inH = compact ? 5.2 : 8.5;
  const pad = outH + 2;
  const rx = x + pad;
  const ry = y + pad;
  const rw = w - pad * 2;
  const rh = h - pad * 2;

  const pitch = compact ? 30 : 45;
  const topCount = Math.max(6, Math.round(rw / pitch));
  const sideCount = Math.max(4, Math.round(rh / pitch));

  const parts: string[] = [];

  const appendEdge = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    count: number,
    seed: number,
    isFirst: boolean
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const tx = dx / len;
    const ty = dy / len;
    // Outward normal for clockwise traversal
    const nx = ty;
    const ny = -tx;
    const step = len / count;

    const pt = (s: number, n: number): [number, number] => [
      x1 + tx * s + nx * n,
      y1 + ty * s + ny * n,
    ];

    if (isFirst) {
      parts.push(`M ${fmt(x1)} ${fmt(y1)}`);
    }

    for (let i = 0; i < count; i += 1) {
      const s0 = i * step;
      const s1 = (i + 1) * step;
      const vOut = outH * (0.88 + 0.22 * Math.sin((i + seed) * 1.85));
      const vIn = inH * (0.84 + 0.24 * Math.cos((i + seed) * 2.15));

      const [c1x, c1y] = pt(s0 + step * 0.14, vOut * 1.12);
      const [c2x, c2y] = pt(s0 + step * 0.88, vOut * 1.08);
      const [e1x, e1y] = pt(s1 + step * 0.08, -1.2);
      parts.push(
        `C ${fmt(c1x)} ${fmt(c1y)}, ${fmt(c2x)} ${fmt(c2y)}, ${fmt(e1x)} ${fmt(e1y)}`
      );

      // Small cursive inward loop between scallops (including corner curl)
      const isLast = i === count - 1;
      const loopShift = isLast ? 0.06 : 0.15;
      const [c3x, c3y] = pt(s1 + step * loopShift, -vIn * 1.2);
      const [c4x, c4y] = pt(s1 - step * 0.13, -vIn * 1.18);
      const [e2x, e2y] = pt(s1, 0);
      parts.push(
        `C ${fmt(c3x)} ${fmt(c3y)}, ${fmt(c4x)} ${fmt(c4y)}, ${fmt(e2x)} ${fmt(e2y)}`
      );
    }
  };

  // Clockwise 4 sides
  appendEdge(rx, ry, rx + rw, ry, topCount, 0.4, true);
  appendEdge(rx + rw, ry, rx + rw, ry + rh, sideCount, 3.1, false);
  appendEdge(rx + rw, ry + rh, rx, ry + rh, topCount, 6.2, false);
  appendEdge(rx, ry + rh, rx, ry, sideCount, 9.5, false);
  parts.push('Z');

  return parts.join(' ');
}

/**
 * Generates an organic undulating wave rectangle path inside (x, y, w, h).
 */
function buildWavyFramePath(
  x: number,
  y: number,
  w: number,
  h: number,
  amp: number,
  waveLen: number,
  phase: number
): string {
  const inset = amp + 2;
  const rx = x + inset;
  const ry = y + inset;
  const rw = w - inset * 2;
  const rh = h - inset * 2;

  const hWaves = Math.max(8, Math.round(rw / waveLen));
  const vWaves = Math.max(6, Math.round(rh / waveLen));
  const parts: string[] = [];

  const appendWaveSide = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    waves: number,
    isFirst: boolean,
    sidePhase: number
  ) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const tx = dx / len;
    const ty = dy / len;
    const nx = ty;
    const ny = -tx;
    const step = len / waves;

    if (isFirst) {
      parts.push(`M ${fmt(x1)} ${fmt(y1)}`);
    }

    for (let i = 0; i < waves; i += 1) {
      const s0 = i * step;
      const sMid = (i + 0.5) * step;
      const s1 = (i + 1) * step;
      const sign = (i + sidePhase) % 2 === 0 ? 1 : -1;
      const cpx = x1 + tx * sMid + nx * (amp * sign);
      const cpy = y1 + ty * sMid + ny * (amp * sign);
      const ex = x1 + tx * s1;
      const ey = y1 + ty * s1;
      parts.push(`Q ${fmt(cpx)} ${fmt(cpy)}, ${fmt(ex)} ${fmt(ey)}`);
    }
  };

  appendWaveSide(rx, ry, rx + rw, ry, hWaves, true, phase);
  appendWaveSide(rx + rw, ry, rx + rw, ry + rh, vWaves, false, phase + 1);
  appendWaveSide(rx + rw, ry + rh, rx, ry + rh, hWaves, false, phase);
  appendWaveSide(rx, ry + rh, rx, ry, vWaves, false, phase + 1);
  parts.push('Z');

  return parts.join(' ');
}

function CornerStarburst({
  cx,
  cy,
  radius,
  color,
  strokeWidth,
}: {
  cx: number;
  cy: number;
  radius: number;
  color: string;
  strokeWidth: number;
}) {
  // 8 organic uneven hand-drawn rays radiating through center (like reference corners)
  const rays: Array<[number, number, number]> = [
    [-0.08, -1.04, 0.98],
    [0.64, -0.72, 0.82],
    [1.06, 0.06, 0.96],
    [0.58, 0.68, 0.78],
  ];

  return (
    <g
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      fill="none"
    >
      {rays.map(([dx, dy, oppositeScale], idx) => (
        <line
          key={idx}
          x1={cx + dx * radius}
          y1={cy + dy * radius}
          x2={cx - dx * radius * oppositeScale}
          y2={cy - dy * radius * oppositeScale}
        />
      ))}
      <circle cx={cx} cy={cy} r={strokeWidth * 1.15} fill={color} stroke="none" />
    </g>
  );
}

function CornerTwinkle({
  cx,
  cy,
  r,
  color,
  accent,
  strokeWidth,
}: {
  cx: number;
  cy: number;
  r: number;
  color: string;
  accent: string;
  strokeWidth: number;
}) {
  const inner = r * 0.24;
  const d = [
    `M ${fmt(cx)} ${fmt(cy - r)}`,
    `Q ${fmt(cx + inner * 0.6)} ${fmt(cy - inner * 0.6)}, ${fmt(cx + r)} ${fmt(cy)}`,
    `Q ${fmt(cx + inner * 0.6)} ${fmt(cy + inner * 0.6)}, ${fmt(cx)} ${fmt(cy + r)}`,
    `Q ${fmt(cx - inner * 0.6)} ${fmt(cy + inner * 0.6)}, ${fmt(cx - r)} ${fmt(cy)}`,
    `Q ${fmt(cx - inner * 0.6)} ${fmt(cy - inner * 0.6)}, ${fmt(cx)} ${fmt(cy - r)}`,
    'Z',
  ].join(' ');

  return (
    <g>
      <path
        d={d}
        fill={accent}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <circle cx={cx + r * 0.85} cy={cy - r * 0.72} r={strokeWidth * 1.1} fill={color} />
    </g>
  );
}

function CornerBotanicalDot({
  cx,
  cy,
  r,
  color,
  accent,
  strokeWidth,
}: {
  cx: number;
  cy: number;
  r: number;
  color: string;
  accent: string;
  strokeWidth: number;
}) {
  return (
    <g>
      <polygon
        points={`${fmt(cx)},${fmt(cy - r)} ${fmt(cx + r * 0.68)},${fmt(cy)} ${fmt(cx)},${fmt(cy + r)} ${fmt(cx - r * 0.68)},${fmt(cy)}`}
        fill={accent}
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <circle cx={cx} cy={cy} r={r * 0.22} fill={color} />
    </g>
  );
}

export function FlyerBorder({
  frameId,
  x,
  y,
  width,
  height,
  palette,
  compact = false,
}: {
  frameId: FrameStyleId;
  x: number;
  y: number;
  width: number;
  height: number;
  palette: FlyerVectorPalette;
  compact?: boolean;
}) {
  const cornerInset = compact ? 29 : 46;
  const corners: Array<[number, number]> = [
    [x + cornerInset, y + cornerInset],
    [x + width - cornerInset, y + cornerInset],
    [x + cornerInset, y + height - cornerInset],
    [x + width - cornerInset, y + height - cornerInset],
  ];

  if (frameId === 'wavy-frame') {
    const outerD = buildWavyFramePath(
      x,
      y,
      width,
      height,
      compact ? 4.2 : 6.2,
      compact ? 26 : 38,
      0
    );
    const innerPad = compact ? 7 : 11;
    const innerD = buildWavyFramePath(
      x + innerPad,
      y + innerPad,
      width - innerPad * 2,
      height - innerPad * 2,
      compact ? 2.4 : 3.6,
      compact ? 26 : 38,
      1
    );
    const twinkleR = compact ? 8 : 13;

    return (
      <g>
        <path
          d={outerD}
          fill="none"
          stroke={palette.ink}
          strokeWidth={compact ? 2.3 : 3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={innerD}
          fill="none"
          stroke={palette.accent}
          strokeWidth={compact ? 1.15 : 1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {corners.map(([cx, cy], idx) => (
          <CornerTwinkle
            key={idx}
            cx={cx}
            cy={cy}
            r={twinkleR}
            color={palette.ink}
            accent={palette.accentSoft}
            strokeWidth={compact ? 1.15 : 1.5}
          />
        ))}
      </g>
    );
  }

  if (frameId === 'dashed-sketch') {
    const padOuter = compact ? 4 : 6;
    const padInner = compact ? 10 : 16;
    const rOuter = compact ? 14 : 22;
    const rInner = compact ? 10 : 16;
    const dotR = compact ? 6.5 : 10.5;

    return (
      <g>
        <rect
          x={x + padOuter}
          y={y + padOuter}
          width={width - padOuter * 2}
          height={height - padOuter * 2}
          rx={rOuter}
          ry={rOuter}
          fill="none"
          stroke={palette.ink}
          strokeWidth={compact ? 2.2 : 3.2}
        />
        <rect
          x={x + padInner}
          y={y + padInner}
          width={width - padInner * 2}
          height={height - padInner * 2}
          rx={rInner}
          ry={rInner}
          fill="none"
          stroke={palette.ink}
          strokeWidth={compact ? 1.15 : 1.5}
          strokeDasharray={compact ? '5 4.5' : '7 6'}
          strokeLinecap="round"
        />
        {corners.map(([cx, cy], idx) => (
          <CornerBotanicalDot
            key={idx}
            cx={cx}
            cy={cy}
            r={dotR}
            color={palette.ink}
            accent={palette.accentSoft}
            strokeWidth={compact ? 1.15 : 1.5}
          />
        ))}
      </g>
    );
  }

  // Default: loopy-scallop (inspired directly by reference flyer)
  const loopyD = buildLoopyRibbonPath(x, y, width, height, compact);
  const burstR = compact ? 11.5 : 21;

  return (
    <g>
      <path
        d={loopyD}
        fill="none"
        stroke={palette.ink}
        strokeWidth={compact ? 2.45 : 3.7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {corners.map(([cx, cy], idx) => (
        <CornerStarburst
          key={idx}
          cx={cx}
          cy={cy}
          radius={burstR}
          color={palette.ink}
          strokeWidth={compact ? 1.0 : 1.35}
        />
      ))}
    </g>
  );
}

/**
 * Hand-drawn continuous self-intersecting 5-point doodle star.
 */
function SketchStar({
  cx,
  cy,
  r,
  rotate = 0,
  color,
  strokeWidth = 2.1,
}: {
  cx: number;
  cy: number;
  r: number;
  rotate?: number;
  color: string;
  strokeWidth?: number;
}) {
  // 5-point star order: 0 -> 2 -> 4 -> 1 -> 3 -> 0
  const order = [0, 2, 4, 1, 3];
  const pts = order.map((idx) => {
    const angle = (-90 + idx * 72) * (Math.PI / 180);
    return `${fmt(Math.cos(angle) * r)},${fmt(Math.sin(angle) * r)}`;
  });

  return (
    <g transform={`translate(${fmt(cx)}, ${fmt(cy)}) rotate(${rotate})`}>
      <polygon
        points={pts.join(' ')}
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * Five-petal hand-drawn blossom in accent color matching the reference flowers.
 */
function DoodleFlower({
  cx,
  cy,
  scale = 1,
  rotate = 0,
  accent,
  accentSoft,
}: {
  cx: number;
  cy: number;
  scale?: number;
  rotate?: number;
  accent: string;
  accentSoft: string;
}) {
  const petals = [0, 72, 144, 216, 288];
  return (
    <g transform={`translate(${fmt(cx)}, ${fmt(cy)}) rotate(${rotate}) scale(${scale})`}>
      {petals.map((deg) => (
        <ellipse
          key={deg}
          cx={0}
          cy={-10.5}
          rx={5.2}
          ry={8.6}
          transform={`rotate(${deg})`}
          fill={accentSoft}
          stroke={accent}
          strokeWidth={2.2}
        />
      ))}
      <circle cx={0} cy={0} r={4.2} fill={accent} />
    </g>
  );
}

/**
 * Leafy botanical branch rendered in pure vector strokes.
 */
function LeafySprig({
  stemPath,
  leaves,
  color,
  fill,
}: {
  stemPath: string;
  leaves: Array<{ x: number; y: number; angle: number; rx: number; ry: number }>;
  color: string;
  fill: string;
}) {
  return (
    <g stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={stemPath} fill="none" strokeWidth={2.3} />
      {leaves.map((leaf, idx) => (
        <ellipse
          key={idx}
          cx={leaf.x}
          cy={leaf.y}
          rx={leaf.rx}
          ry={leaf.ry}
          transform={`rotate(${leaf.angle}, ${fmt(leaf.x)}, ${fmt(leaf.y)})`}
          fill={fill}
        />
      ))}
    </g>
  );
}

/**
 * Scene 1 (Default): Sun & Meadow — closely faithful to the reference poster's
 * hand-drawn stars, hatched sun behind fluffy cloud, botanical sprigs, coral flowers, and grass.
 * Normalized box: 420 x 196.
 */
function SunMeadowScene({ palette }: { palette: FlyerVectorPalette }) {
  const sunCx = 316;
  const sunCy = 70;
  const sunR = 35;

  const sunRays: Array<[number, number, number, number]> = [
    [275, 58, 263, 52],
    [286, 40, 278, 28],
    [304, 30, 301, 16],
    [325, 29, 329, 15],
    [345, 38, 355, 28],
    [356, 54, 370, 48],
    [358, 72, 373, 73],
    [352, 88, 366, 94],
  ];

  // Sketchy crayon-like hatching lines clipped visually inside the upper sun dome
  const hatchLines: Array<[number, number, number, number]> = [
    [288, 56, 336, 44],
    [284, 67, 346, 52],
    [287, 78, 349, 64],
    [301, 86, 347, 76],
    [296, 45, 328, 82],
    [310, 39, 344, 78],
    [324, 41, 348, 68],
  ];

  return (
    <g>
      {/* Left sky hand-drawn stars */}
      <SketchStar cx={54} cy={38} r={11} rotate={-10} color={palette.ink} strokeWidth={2.0} />
      <SketchStar cx={108} cy={52} r={16} rotate={12} color={palette.ink} strokeWidth={2.3} />
      <SketchStar cx={166} cy={36} r={11} rotate={-6} color={palette.ink} strokeWidth={2.0} />
      <SketchStar cx={52} cy={104} r={10} rotate={18} color={palette.ink} strokeWidth={2.0} />

      {/* Hatched Sun peeking behind the cloud */}
      <g>
        <circle
          cx={sunCx}
          cy={sunCy}
          r={sunR}
          fill={palette.inkSoft}
          stroke={palette.ink}
          strokeWidth={2.8}
        />
        <g stroke={palette.ink} strokeWidth={2.2} strokeLinecap="round">
          {hatchLines.map(([x1, y1, x2, y2], idx) => (
            <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />
          ))}
        </g>
        <g stroke={palette.ink} strokeWidth={2.6} strokeLinecap="round">
          {sunRays.map(([x1, y1, x2, y2], idx) => (
            <line key={idx} x1={x1} y1={y1} x2={x2} y2={y2} />
          ))}
        </g>
      </g>

      {/* Fluffy Cloud overlapping lower sun */}
      <g>
        <path
          d="M 224 114 C 204 114, 200 94, 218 89 C 223 73, 244 70, 256 76 C 266 56, 298 54, 314 70 C 329 66, 344 76, 343 90 C 362 92, 362 114, 340 115 C 324 116, 309 110, 295 114 C 279 118, 261 112, 246 115 C 237 116, 230 115, 224 114 Z"
          fill={palette.pageFill}
          stroke={palette.ink}
          strokeWidth={3.3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M 228 109 C 244 111, 260 107, 276 110 C 296 112, 318 107, 338 110"
          fill="none"
          stroke={palette.ink}
          strokeWidth={1.3}
          strokeLinecap="round"
        />
      </g>

      {/* Center botanical bouquet — 3 leafy branches */}
      <LeafySprig
        stemPath="M 164 179 C 154 156, 126 132, 86 110"
        color={palette.ink}
        fill={palette.pageFill}
        leaves={[
          { x: 142, y: 158, angle: -24, rx: 11, ry: 4.2 },
          { x: 132, y: 140, angle: -72, rx: 11.5, ry: 4.2 },
          { x: 121, y: 144, angle: -18, rx: 11.5, ry: 4.2 },
          { x: 112, y: 124, angle: -74, rx: 11.5, ry: 4.2 },
          { x: 100, y: 128, angle: -15, rx: 11, ry: 4.1 },
          { x: 96, y: 110, angle: -65, rx: 10, ry: 3.8 },
          { x: 84, y: 109, angle: -38, rx: 10, ry: 3.8 },
        ]}
      />

      <LeafySprig
        stemPath="M 176 180 C 174 146, 166 106, 144 68"
        color={palette.ink}
        fill={palette.pageFill}
        leaves={[
          { x: 162, y: 156, angle: -30, rx: 12, ry: 4.5 },
          { x: 188, y: 152, angle: 34, rx: 12, ry: 4.5 },
          { x: 156, y: 135, angle: -26, rx: 12.5, ry: 4.5 },
          { x: 184, y: 130, angle: 30, rx: 12.5, ry: 4.5 },
          { x: 150, y: 114, angle: -24, rx: 12, ry: 4.3 },
          { x: 176, y: 108, angle: 28, rx: 12, ry: 4.3 },
          { x: 144, y: 94, angle: -22, rx: 11, ry: 4.0 },
          { x: 166, y: 88, angle: 24, rx: 11, ry: 4.0 },
          { x: 144, y: 74, angle: -72, rx: 10.5, ry: 4.0 },
        ]}
      />

      <LeafySprig
        stemPath="M 184 180 C 198 162, 214 142, 232 122"
        color={palette.ink}
        fill={palette.pageFill}
        leaves={[
          { x: 204, y: 166, angle: 12, rx: 11, ry: 4.2 },
          { x: 196, y: 150, angle: -42, rx: 11, ry: 4.1 },
          { x: 218, y: 150, angle: 14, rx: 11.5, ry: 4.1 },
          { x: 210, y: 134, angle: -38, rx: 11, ry: 4.0 },
          { x: 229, y: 134, angle: 18, rx: 10.5, ry: 3.9 },
          { x: 232, y: 121, angle: -24, rx: 10, ry: 3.8 },
        ]}
      />

      {/* Standing flower stems */}
      <g stroke={palette.ink} strokeWidth={2.4} strokeLinecap="round" fill="none">
        <path d="M 86 180 C 85 166, 86 156, 87 146" />
        <path d="M 244 181 C 244 166, 245 156, 246 144" />
        <path d="M 304 181 C 304 167, 305 158, 306 148" />
      </g>

      {/* Coral-pink flowers matching reference placement */}
      <DoodleFlower
        cx={86}
        cy={146}
        scale={0.88}
        rotate={-10}
        accent={palette.accent}
        accentSoft={palette.accentSoft}
      />
      <DoodleFlower
        cx={167}
        cy={122}
        scale={0.82}
        rotate={14}
        accent={palette.accent}
        accentSoft={palette.accentSoft}
      />
      <DoodleFlower
        cx={151}
        cy={167}
        scale={0.78}
        rotate={-18}
        accent={palette.accent}
        accentSoft={palette.accentSoft}
      />
      <DoodleFlower
        cx={197}
        cy={161}
        scale={0.82}
        rotate={22}
        accent={palette.accent}
        accentSoft={palette.accentSoft}
      />
      <DoodleFlower
        cx={246}
        cy={145}
        scale={0.95}
        rotate={8}
        accent={palette.accent}
        accentSoft={palette.accentSoft}
      />
      <DoodleFlower
        cx={306}
        cy={149}
        scale={0.92}
        rotate={-14}
        accent={palette.accent}
        accentSoft={palette.accentSoft}
      />

      {/* Playful hand-drawn grass baseline */}
      <path
        d="M 22 180 Q 32 152, 42 178 Q 48 158, 56 179 Q 64 164, 72 178 M 102 180 Q 110 158, 118 179 Q 126 167, 134 179 M 208 180 Q 218 164, 228 179 M 260 180 Q 270 162, 280 179 Q 288 166, 294 179 M 316 180 Q 324 160, 334 179 Q 344 162, 355 180 Q 363 168, 374 181"
        fill="none"
        stroke={palette.ink}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  );
}

/**
 * Scene 2: Paint & Brushes — artist palette, crossed brushes, paint tube, ink splatters, and stars.
 * Normalized box: 420 x 196.
 */
function PaintPaletteScene({ palette }: { palette: FlyerVectorPalette }) {
  return (
    <g>
      {/* Floating doodle stars */}
      <SketchStar cx={54} cy={44} r={12} rotate={-14} color={palette.ink} strokeWidth={2.0} />
      <SketchStar cx={98} cy={148} r={10} rotate={10} color={palette.accent} strokeWidth={2.0} />
      <SketchStar cx={344} cy={42} r={14} rotate={16} color={palette.ink} strokeWidth={2.2} />
      <SketchStar cx={366} cy={104} r={10} rotate={-12} color={palette.accent} strokeWidth={2.0} />

      {/* Crossed paintbrushes tucked behind the palette */}
      <g stroke={palette.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
        {/* Brush 1 (left-bottom to top-right) */}
        <path
          d="M 118 174 L 258 48 L 266 57 L 128 180 Z"
          fill={palette.pageFill}
        />
        {/* Ferrule */}
        <path d="M 254 51 L 270 37 L 278 46 L 262 60 Z" fill={palette.inkSoft} />
        {/* Bristle tip */}
        <path
          d="M 271 36 C 282 22, 297 19, 302 22 C 299 35, 290 45, 279 46 Z"
          fill={palette.accent}
          stroke={palette.ink}
        />

        {/* Brush 2 (top-left to bottom-right) */}
        <path
          d="M 134 38 L 296 156 L 289 166 L 126 48 Z"
          fill={palette.pageFill}
        />
        <path d="M 125 47 L 110 36 L 118 26 L 133 37 Z" fill={palette.inkSoft} />
        <path
          d="M 110 35 C 96 29, 86 20, 88 14 C 100 14, 112 18, 117 26 Z"
          fill={palette.accentSoft}
          stroke={palette.ink}
        />
      </g>

      {/* Artist Palette centered */}
      <g>
        <path
          d="M 208 42 C 258 40, 296 72, 292 114 C 289 144, 260 164, 224 166 C 194 168, 184 148, 172 146 C 158 144, 146 164, 128 156 C 106 146, 102 114, 114 86 C 128 54, 168 43, 208 42 Z"
          fill={palette.pageFill}
          stroke={palette.ink}
          strokeWidth={3.3}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Inner sketch highlight */}
        <path
          d="M 122 92 C 132 64, 168 52, 206 51 C 246 50, 279 74, 281 108"
          fill="none"
          stroke={palette.ink}
          strokeWidth={1.2}
          strokeDasharray="6 5"
          strokeLinecap="round"
        />
        {/* Thumb hole */}
        <ellipse
          cx={146}
          cy={124}
          rx={14}
          ry={11}
          transform="rotate(-18, 146, 124)"
          fill={palette.pageFill}
          stroke={palette.ink}
          strokeWidth={2.7}
        />

        {/* Paint dabs */}
        <ellipse
          cx={164}
          cy={76}
          rx={14}
          ry={10}
          transform="rotate(-15, 164, 76)"
          fill={palette.accent}
          stroke={palette.ink}
          strokeWidth={2.2}
        />
        <ellipse
          cx={208}
          cy={68}
          rx={14}
          ry={10}
          transform="rotate(6, 208, 68)"
          fill={palette.inkSoft}
          stroke={palette.ink}
          strokeWidth={2.2}
        />
        <ellipse
          cx={248}
          cy={82}
          rx={13}
          ry={10}
          transform="rotate(24, 248, 82)"
          fill={palette.accentSoft}
          stroke={palette.ink}
          strokeWidth={2.2}
        />
        <ellipse
          cx={260}
          cy={118}
          rx={14}
          ry={10}
          transform="rotate(-10, 260, 118)"
          fill={palette.accent}
          stroke={palette.ink}
          strokeWidth={2.2}
        />
        <ellipse
          cx={224}
          cy={142}
          rx={13}
          ry={9.5}
          transform="rotate(14, 224, 142)"
          fill={palette.inkSoft}
          stroke={palette.ink}
          strokeWidth={2.2}
        />
      </g>

      {/* Cute squeezed paint tube & curly ribbon on the right */}
      <g stroke={palette.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path
          d="M 328 140 L 368 126 L 378 152 L 336 164 Z"
          fill={palette.pageFill}
        />
        <path d="M 367 125 L 380 120 L 390 148 L 377 153 Z" fill={palette.inkSoft} />
        <rect
          x={319}
          y={146}
          width={10}
          height={14}
          rx={2}
          transform="rotate(-18, 324, 153)"
          fill={palette.accent}
        />
        <path
          d="M 318 155 C 304 164, 308 178, 290 176 C 276 174, 276 184, 260 181"
          fill="none"
          stroke={palette.accent}
          strokeWidth={4.2}
          strokeLinecap="round"
        />
      </g>

      {/* Whimsical paint splatters */}
      <g fill={palette.accent} stroke="none">
        <circle cx={72} cy={92} r={5.5} />
        <circle cx={86} cy={82} r={3} />
        <circle cx={66} cy={110} r={2.8} />
        <circle cx={322} cy={78} r={4.5} />
        <circle cx={336} cy={86} r={2.6} />
      </g>
    </g>
  );
}

/**
 * Scene 3: Craft & Easel — studio tripod easel with framed sun doodle, pencil jar, potted sprout, and sparkles.
 * Normalized box: 420 x 196.
 */
function CraftGardenScene({ palette }: { palette: FlyerVectorPalette }) {
  return (
    <g>
      {/* Floating stars & sparkles */}
      <SketchStar cx={64} cy={46} r={12} rotate={-12} color={palette.ink} strokeWidth={2.0} />
      <SketchStar cx={120} cy={30} r={9} rotate={18} color={palette.accent} strokeWidth={2.0} />
      <SketchStar cx={344} cy={42} r={13} rotate={12} color={palette.ink} strokeWidth={2.1} />
      <SketchStar cx={302} cy={28} r={8.5} rotate={-16} color={palette.accent} strokeWidth={1.9} />

      {/* Left: Ceramic studio cup holding pencils & brush */}
      <g stroke={palette.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        {/* Pencil 1 */}
        <path d="M 68 124 L 56 76 L 65 73 L 78 122 Z" fill={palette.accentSoft} />
        <polygon points="56,76 58,64 65,73" fill={palette.pageFill} />
        {/* Pencil 2 */}
        <path d="M 84 122 L 86 68 L 96 68 L 94 122 Z" fill={palette.inkSoft} />
        <polygon points="86,68 91,56 96,68" fill={palette.pageFill} />
        {/* Paintbrush */}
        <path d="M 102 124 L 116 74 L 124 77 L 110 126 Z" fill={palette.pageFill} />
        <path
          d="M 116 74 C 119 62, 128 56, 132 58 C 132 68, 127 74, 124 77 Z"
          fill={palette.accent}
        />

        {/* Cup body */}
        <path
          d="M 60 122 L 118 122 L 112 178 C 111 182, 67 182, 66 178 Z"
          fill={palette.pageFill}
          strokeWidth={2.9}
        />
        <line x1={63} y1={142} x2={115} y2={142} stroke={palette.accent} strokeWidth={2.2} />
        <line x1={65} y1={154} x2={113} y2={154} stroke={palette.accent} strokeWidth={2.2} />
      </g>

      {/* Center: Studio Tripod Easel with mini doodle painting */}
      <g stroke={palette.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
        {/* Top peg & tripod legs */}
        <line x1={210} y1={24} x2={210} y2={42} strokeWidth={3.4} />
        <line x1={184} y1={134} x2={162} y2={182} strokeWidth={3.4} />
        <line x1={236} y1={134} x2={258} y2={182} strokeWidth={3.4} />
        <line x1={210} y1={134} x2={210} y2={176} strokeWidth={2.6} />

        {/* Canvas frame */}
        <rect
          x={152}
          y={42}
          width={116}
          height={86}
          rx={5}
          fill={palette.pageFill}
          strokeWidth={3.2}
        />
        {/* Wooden easel ledge */}
        <rect
          x={142}
          y={128}
          width={136}
          height={10}
          rx={4}
          fill={palette.inkSoft}
          strokeWidth={2.6}
        />

        {/* Mini artwork inside the canvas: sun + rolling hills + flower */}
        <circle
          cx={236}
          cy={68}
          r={12}
          fill={palette.accentSoft}
          stroke={palette.accent}
          strokeWidth={2.2}
        />
        <path
          d="M 158 118 Q 186 86, 214 108 Q 238 92, 262 116 L 262 122 L 158 122 Z"
          fill={palette.inkSoft}
          stroke={palette.ink}
          strokeWidth={2.0}
        />
        <path
          d="M 176 74 C 180 65, 196 65, 199 73 C 206 73, 207 83, 198 84 L 175 84 C 167 84, 168 74, 176 74 Z"
          fill={palette.pageFill}
          stroke={palette.ink}
          strokeWidth={1.8}
        />
      </g>

      {/* Right: Potted botanical sprout & blossom */}
      <g stroke={palette.ink} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        {/* Plant stems & leaves */}
        <path d="M 328 134 C 324 114, 314 100, 304 88" fill="none" />
        <path d="M 332 134 C 334 110, 344 96, 356 84" fill="none" />
        <ellipse
          cx={304}
          cy={94}
          rx={13}
          ry={6}
          transform="rotate(-38, 304, 94)"
          fill={palette.inkSoft}
        />
        <ellipse
          cx={354}
          cy={92}
          rx={13}
          ry={6}
          transform="rotate(34, 354, 92)"
          fill={palette.inkSoft}
        />
        <ellipse
          cx={318}
          cy={112}
          rx={11}
          ry={5}
          transform="rotate(-28, 318, 112)"
          fill={palette.pageFill}
        />
        <ellipse
          cx={344}
          cy={114}
          rx={11}
          ry={5}
          transform="rotate(25, 344, 114)"
          fill={palette.pageFill}
        />

        {/* Flower perched on center sprout */}
        <path d="M 330 134 L 330 98" fill="none" />
        <DoodleFlower
          cx={330}
          cy={88}
          scale={0.78}
          rotate={6}
          accent={palette.accent}
          accentSoft={palette.accentSoft}
        />

        {/* Terracotta/Studio pot */}
        <rect
          x={302}
          y={132}
          width={56}
          height={11}
          rx={3}
          fill={palette.accentSoft}
          strokeWidth={2.6}
        />
        <path
          d="M 307 143 L 353 143 L 346 179 C 345 182, 315 182, 314 179 Z"
          fill={palette.pageFill}
          strokeWidth={2.8}
        />
      </g>

      {/* Sketch baseline ground line */}
      <path
        d="M 44 182 L 376 182"
        stroke={palette.ink}
        strokeWidth={2.0}
        strokeDasharray="10 7"
        strokeLinecap="round"
      />
    </g>
  );
}

export function FlyerIllustrationScene({
  sceneId,
  palette,
}: {
  sceneId: IllustrationSceneId;
  palette: FlyerVectorPalette;
}) {
  if (sceneId === 'paint-palette') {
    return <PaintPaletteScene palette={palette} />;
  }
  if (sceneId === 'craft-garden') {
    return <CraftGardenScene palette={palette} />;
  }
  return <SunMeadowScene palette={palette} />;
}

/**
 * Crisp pure-vector scissor glyph used along the Half-Page 2-Up cut line.
 */
export function VectorScissors({
  x,
  y,
  color,
}: {
  x: number;
  y: number;
  color: string;
}) {
  return (
    <g
      transform={`translate(${fmt(x)}, ${fmt(y)})`}
      fill="none"
      stroke={color}
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx={-5} cy={-3.2} r={2.3} />
      <circle cx={-5} cy={3.2} r={2.3} />
      <line x1={-3} y1={-1.8} x2={7} y2={2.6} />
      <line x1={-3} y1={1.8} x2={7} y2={-2.6} />
    </g>
  );
}
