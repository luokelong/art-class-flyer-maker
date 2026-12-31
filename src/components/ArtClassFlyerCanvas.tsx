import React from 'react';
import type {
  FlyerLayoutMode,
  FrameStyleId,
  HostTier,
  IllustrationSceneId,
  PaperConfig,
  ThemeId,
  ThemeOption,
} from '../types/print';
import {
  FlyerBorder,
  FlyerIllustrationScene,
  VectorScissors,
  type FlyerVectorPalette,
} from './FlyerArtwork';

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'ink-saver',
    name: 'Ink Saver',
    description: 'Crisp black & white linework for low-ink printing',
    isPro: false,
    swatchClasses: ['bg-[#FFFFFF]', 'bg-[#18181B]', 'bg-[#71717A]'],
  },
  {
    id: 'blush-cobalt',
    name: 'Blush & Cobalt',
    description: 'Pastel blush pink with bold cobalt & coral accents',
    isPro: true,
    swatchClasses: ['bg-[#FFD9EC]', 'bg-[#3A5AE8]', 'bg-[#F16D8E]'],
  },
  {
    id: 'sunny-sky',
    name: 'Sunny Sky',
    description: 'Warm buttercream paper with indigo & tangerine ink',
    isPro: true,
    swatchClasses: ['bg-[#FFF5D6]', 'bg-[#2746B5]', 'bg-[#EE6C4D]'],
  },
  {
    id: 'sage-terracotta',
    name: 'Sage & Terracotta',
    description: 'Soft botanical sage with forest teal & terracotta',
    isPro: true,
    swatchClasses: ['bg-[#EAF2E6]', 'bg-[#1F4E52]', 'bg-[#D96B43]'],
  },
];

const THEME_PALETTES: Record<ThemeId, FlyerVectorPalette> = {
  'ink-saver': {
    pageFill: '#FFFFFF',
    ink: '#18181B',
    inkSoft: '#E4E4E7',
    accent: '#52525B',
    accentSoft: '#F4F4F5',
    muted: '#71717A',
    cutLine: '#A1A1AA',
  },
  'blush-cobalt': {
    pageFill: '#FFD9EC',
    ink: '#3A5AE8',
    inkSoft: '#96ABFA',
    accent: '#EC6A8C',
    accentSoft: '#FFEBF3',
    muted: '#5D73C9',
    cutLine: '#8D9BE2',
  },
  'sunny-sky': {
    pageFill: '#FFF5D6',
    ink: '#2746B5',
    inkSoft: '#9BB1F2',
    accent: '#E86842',
    accentSoft: '#FFF0E2',
    muted: '#586BA8',
    cutLine: '#9FA8C8',
  },
  'sage-terracotta': {
    pageFill: '#EAF2E6',
    ink: '#1F4E52',
    inkSoft: '#9AC0BF',
    accent: '#D66742',
    accentSoft: '#F9EAE3',
    muted: '#4C7274',
    cutLine: '#8DA9A6',
  },
};

const DISPLAY_FONT = '"Helvetica", Arial, sans-serif';

function fitFontSize(
  text: string,
  baseSize: number,
  maxCharsAtBase: number,
  minSize: number
): number {
  const len = text.trim().length;
  if (len <= maxCharsAtBase) {
    return baseSize;
  }
  const scaled = (baseSize * maxCharsAtBase) / len;
  return Math.max(minSize, Math.round(scaled * 10) / 10);
}

function clampDisplay(text: string, maxChars: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= maxChars) {
    return trimmed;
  }
  return `${trimmed.slice(0, maxChars - 3).trimEnd()}...`;
}

export interface ArtClassFlyerCanvasProps {
  eyebrow: string;
  headlineTop: string;
  headlineBottom: string;
  scheduleDay: string;
  scheduleTime: string;
  location: string;
  highlightNote: string;
  contactLine: string;
  layoutMode: FlyerLayoutMode;
  sceneId: IllustrationSceneId;
  frameId: FrameStyleId;
  paper: PaperConfig;
  themeId: ThemeId;
  hostTier?: HostTier;
  sheetWidthClass?: string;
  onRegisterSvg: (pageIndex: number, el: SVGSVGElement | null) => void;
}

function FullPageFlyer({
  eyebrow,
  headlineTop,
  headlineBottom,
  scheduleDay,
  scheduleTime,
  location,
  highlightNote,
  contactLine,
  sceneId,
  frameId,
  paper,
  palette,
}: {
  eyebrow: string;
  headlineTop: string;
  headlineBottom: string;
  scheduleDay: string;
  scheduleTime: string;
  location: string;
  highlightNote: string;
  contactLine: string;
  sceneId: IllustrationSceneId;
  frameId: FrameStyleId;
  paper: PaperConfig;
  palette: FlyerVectorPalette;
}) {
  const { widthPt, heightPt, marginPt } = paper;
  const innerX = marginPt;
  const innerY = marginPt;
  const innerW = widthPt - marginPt * 2;
  const innerH = heightPt - marginPt * 2;
  const centerX = widthPt / 2;

  const isA4 = paper.id === 'a4';
  const verticalStretch = isA4 ? 1.05 : 1;

  const eyebrowText = clampDisplay(eyebrow, 32).toUpperCase();
  const topLine = clampDisplay(headlineTop, 18).toUpperCase();
  const bottomLine = clampDisplay(headlineBottom, 18).toUpperCase();
  const dayText = clampDisplay(scheduleDay, 28).toUpperCase();
  const timeText = clampDisplay(scheduleTime, 32).toUpperCase();
  const locationText = clampDisplay(location, 42).toUpperCase();
  const noteText = clampDisplay(highlightNote, 46);
  const contactText = clampDisplay(contactLine, 46).toUpperCase();

  const hasBottomLine = bottomLine.length > 0;
  const hasHighlight = noteText.length > 0;

  const eyebrowSize = fitFontSize(eyebrowText, 19, 18, 12);
  const topSize = fitFontSize(topLine, isA4 ? 68 : 72, 8, 34);
  const bottomSize = fitFontSize(bottomLine, isA4 ? 68 : 72, 8, 34);
  const daySize = fitFontSize(dayText, 30, 16, 17);
  const timeSize = fitFontSize(timeText, 24, 19, 14);
  const locationSize = fitFontSize(locationText, 16.5, 24, 11.5);
  const noteSize = fitFontSize(noteText, 13.5, 34, 10.5);
  const contactSize = fitFontSize(contactText, 15.5, 24, 11);

  const eyebrowY = innerY + Math.round(74 * verticalStretch);
  const topHeadlineY = hasBottomLine
    ? innerY + Math.round(162 * verticalStretch)
    : innerY + Math.round(192 * verticalStretch);
  const bottomHeadlineY = innerY + Math.round(234 * verticalStretch);

  // Scale normalized 420 x 196 scene neatly into center band
  const sceneScale = isA4 ? 0.96 : 0.98;
  const sceneW = 420 * sceneScale;
  const sceneX = centerX - sceneW / 2;
  const sceneY = innerY + Math.round(268 * verticalStretch);

  const dayY = innerY + Math.round(506 * verticalStretch);
  const timeY = dayY + Math.round(37 * verticalStretch);
  const locationY = timeY + Math.round(35 * verticalStretch);
  const noteY = locationY + Math.round(31 * verticalStretch);
  const contactY = hasHighlight
    ? noteY + Math.round(34 * verticalStretch)
    : locationY + Math.round(44 * verticalStretch);

  return (
    <g>
      <FlyerBorder
        frameId={frameId}
        x={innerX}
        y={innerY}
        width={innerW}
        height={innerH}
        palette={palette}
      />

      {/* Eyebrow */}
      {eyebrowText ? (
        <text
          x={centerX}
          y={eyebrowY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={eyebrowSize}
          fontWeight={700}
          letterSpacing={1.8}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {eyebrowText}
        </text>
      ) : null}

      {/* Hero Headline (expressive slightly tilted poster lettering) */}
      {topLine ? (
        <text
          x={centerX}
          y={topHeadlineY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={topSize}
          fontWeight={700}
          fontStyle="italic"
          letterSpacing={1.2}
          textAnchor="middle"
          dominantBaseline="alphabetic"
          transform={`rotate(-1.8, ${centerX}, ${topHeadlineY})`}
        >
          {topLine}
        </text>
      ) : null}

      {hasBottomLine ? (
        <text
          x={centerX}
          y={bottomHeadlineY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={bottomSize}
          fontWeight={700}
          fontStyle="italic"
          letterSpacing={1.2}
          textAnchor="middle"
          dominantBaseline="alphabetic"
          transform={`rotate(-1.8, ${centerX}, ${bottomHeadlineY})`}
        >
          {bottomLine}
        </text>
      ) : null}

      {/* Centerpiece Hand-Drawn Vector Illustration */}
      <g transform={`translate(${sceneX.toFixed(1)}, ${sceneY.toFixed(1)}) scale(${sceneScale})`}>
        <FlyerIllustrationScene sceneId={sceneId} palette={palette} />
      </g>

      {/* Schedule Day */}
      {dayText ? (
        <text
          x={centerX}
          y={dayY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={daySize}
          fontWeight={700}
          fontStyle="italic"
          letterSpacing={0.8}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {dayText}
        </text>
      ) : null}

      {/* Time Range */}
      {timeText ? (
        <text
          x={centerX}
          y={timeY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={timeSize}
          fontWeight={700}
          letterSpacing={0.6}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {timeText}
        </text>
      ) : null}

      {/* Location */}
      {locationText ? (
        <text
          x={centerX}
          y={locationY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={locationSize}
          fontWeight={700}
          letterSpacing={1.4}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {locationText}
        </text>
      ) : null}

      {/* Optional Age / Fee Highlight */}
      {hasHighlight ? (
        <text
          x={centerX}
          y={noteY}
          fill={palette.accent}
          fontFamily={DISPLAY_FONT}
          fontSize={noteSize}
          fontWeight={700}
          letterSpacing={0.6}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {`·  ${noteText}  ·`}
        </text>
      ) : null}

      {/* Bottom Contact / Registration */}
      {contactText ? (
        <text
          x={centerX}
          y={contactY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={contactSize}
          fontWeight={700}
          letterSpacing={1.1}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {contactText}
        </text>
      ) : null}
    </g>
  );
}

/**
 * Upright Half-Page (2-Up) Handout card rendered inside a half-sheet zone.
 * Balanced two-column interior: vector illustration on the left, bold flyer typography on the right.
 */
function HalfPageFlyerCard({
  cardX,
  cardY,
  cardW,
  cardH,
  eyebrow,
  headlineTop,
  headlineBottom,
  scheduleDay,
  scheduleTime,
  location,
  highlightNote,
  contactLine,
  sceneId,
  frameId,
  palette,
}: {
  cardX: number;
  cardY: number;
  cardW: number;
  cardH: number;
  eyebrow: string;
  headlineTop: string;
  headlineBottom: string;
  scheduleDay: string;
  scheduleTime: string;
  location: string;
  highlightNote: string;
  contactLine: string;
  sceneId: IllustrationSceneId;
  frameId: FrameStyleId;
  palette: FlyerVectorPalette;
}) {
  const eyebrowText = clampDisplay(eyebrow, 32).toUpperCase();
  const topLine = clampDisplay(headlineTop, 18).toUpperCase();
  const bottomLine = clampDisplay(headlineBottom, 18).toUpperCase();
  const dayText = clampDisplay(scheduleDay, 28).toUpperCase();
  const timeText = clampDisplay(scheduleTime, 32).toUpperCase();
  const locationText = clampDisplay(location, 42).toUpperCase();
  const noteText = clampDisplay(highlightNote, 46);
  const contactText = clampDisplay(contactLine, 46).toUpperCase();

  const hasBottomLine = bottomLine.length > 0;
  const hasHighlight = noteText.length > 0;

  // Inner usable zone inside the compact frame
  const padX = 28;
  const padY = 26;
  const contentX = cardX + padX;
  const contentW = cardW - padX * 2;
  const contentY = cardY + padY;
  const contentH = cardH - padY * 2;

  // Left column: illustration + optional highlight note
  const leftColW = contentW * 0.45;
  const leftCenterX = contentX + leftColW / 2;
  const sceneScale = Math.min((leftColW - 8) / 420, (contentH - 64) / 196);
  const scaledW = 420 * sceneScale;
  const scaledH = 196 * sceneScale;
  const sceneX = leftCenterX - scaledW / 2;
  const sceneY = contentY + (contentH - scaledH) / 2 - (hasHighlight ? 12 : 0);

  // Right column: typography stack centered vertically
  const rightColX = contentX + leftColW + 10;
  const rightColW = contentW - leftColW - 10;
  const rightCenterX = rightColX + rightColW / 2;

  const eyebrowSize = fitFontSize(eyebrowText, 11.5, 20, 8.5);
  const topSize = fitFontSize(topLine, 35, 8, 18);
  const bottomSize = fitFontSize(bottomLine, 35, 8, 18);
  const daySize = fitFontSize(dayText, 17, 16, 11);
  const timeSize = fitFontSize(timeText, 14, 19, 9.5);
  const locationSize = fitFontSize(locationText, 11, 24, 8.5);
  const noteSize = fitFontSize(noteText, 9.5, 32, 7.5);
  const contactSize = fitFontSize(contactText, 10.5, 25, 8);

  const stackTop = contentY + 38;
  const topHeadlineY = hasBottomLine ? stackTop + 44 : stackTop + 56;
  const bottomHeadlineY = stackTop + 80;
  const dayY = stackTop + 126;
  const timeY = dayY + 23;
  const locationY = timeY + 22;
  const contactY = locationY + 25;

  return (
    <g>
      <FlyerBorder
        frameId={frameId}
        x={cardX}
        y={cardY}
        width={cardW}
        height={cardH}
        palette={palette}
        compact
      />

      {/* Left Illustration Column */}
      <g transform={`translate(${sceneX.toFixed(1)}, ${sceneY.toFixed(1)}) scale(${sceneScale.toFixed(3)})`}>
        <FlyerIllustrationScene sceneId={sceneId} palette={palette} />
      </g>

      {hasHighlight ? (
        <text
          x={leftCenterX}
          y={sceneY + scaledH + 28}
          fill={palette.accent}
          fontFamily={DISPLAY_FONT}
          fontSize={noteSize}
          fontWeight={700}
          letterSpacing={0.4}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {`· ${noteText} ·`}
        </text>
      ) : null}

      {/* Right Typography Column */}
      {eyebrowText ? (
        <text
          x={rightCenterX}
          y={stackTop}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={eyebrowSize}
          fontWeight={700}
          letterSpacing={1.4}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {eyebrowText}
        </text>
      ) : null}

      {topLine ? (
        <text
          x={rightCenterX}
          y={topHeadlineY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={topSize}
          fontWeight={700}
          fontStyle="italic"
          letterSpacing={0.8}
          textAnchor="middle"
          dominantBaseline="alphabetic"
          transform={`rotate(-1.6, ${rightCenterX.toFixed(1)}, ${topHeadlineY.toFixed(1)})`}
        >
          {topLine}
        </text>
      ) : null}

      {hasBottomLine ? (
        <text
          x={rightCenterX}
          y={bottomHeadlineY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={bottomSize}
          fontWeight={700}
          fontStyle="italic"
          letterSpacing={0.8}
          textAnchor="middle"
          dominantBaseline="alphabetic"
          transform={`rotate(-1.6, ${rightCenterX.toFixed(1)}, ${bottomHeadlineY.toFixed(1)})`}
        >
          {bottomLine}
        </text>
      ) : null}

      {dayText ? (
        <text
          x={rightCenterX}
          y={dayY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={daySize}
          fontWeight={700}
          fontStyle="italic"
          letterSpacing={0.5}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {dayText}
        </text>
      ) : null}

      {timeText ? (
        <text
          x={rightCenterX}
          y={timeY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={timeSize}
          fontWeight={700}
          letterSpacing={0.4}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {timeText}
        </text>
      ) : null}

      {locationText ? (
        <text
          x={rightCenterX}
          y={locationY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={locationSize}
          fontWeight={700}
          letterSpacing={1.0}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {locationText}
        </text>
      ) : null}

      {contactText ? (
        <text
          x={rightCenterX}
          y={contactY}
          fill={palette.ink}
          fontFamily={DISPLAY_FONT}
          fontSize={contactSize}
          fontWeight={700}
          letterSpacing={0.8}
          textAnchor="middle"
          dominantBaseline="alphabetic"
        >
          {contactText}
        </text>
      ) : null}
    </g>
  );
}

export function ArtClassFlyerCanvas({
  eyebrow,
  headlineTop,
  headlineBottom,
  scheduleDay,
  scheduleTime,
  location,
  highlightNote,
  contactLine,
  layoutMode,
  sceneId,
  frameId,
  paper,
  themeId,
  hostTier = 'free',
  sheetWidthClass = 'sheet-fit-letter',
  onRegisterSvg,
}: ArtClassFlyerCanvasProps) {
  const palette = THEME_PALETTES[themeId];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  // Conditional watermark rule: ONLY on Free themes when hostTier !== 'pro'. Never on Pro themes.
  const showFreeWatermark = hostTier !== 'pro' && !activeTheme.isPro;

  const { widthPt, heightPt, marginPt } = paper;
  const centerX = widthPt / 2;
  const halfY = heightPt / 2;
  const aspectClass =
    paper.id === 'a4' ? 'aspect-[595.28/841.89]' : 'aspect-[612/792]';

  const cardInsetX = marginPt;
  const cardW = widthPt - marginPt * 2;
  const topCardY = marginPt;
  const cardGap = 24;
  const halfCardH = halfY - marginPt - cardGap / 2;
  const bottomCardY = halfY + cardGap / 2;

  const ariaLabel = [headlineTop, headlineBottom]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ') || 'Art Class Flyer';

  return (
    <div
      className={`print-sheet-frame mx-auto shrink-0 overflow-hidden ${aspectClass} ${sheetWidthClass} bg-white shadow-[0_12px_32px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)] ring-1 ring-slate-900/8`}
    >
      <svg
        ref={(el) => onRegisterSvg(0, el)}
        xmlns="http://www.w3.org/2000/svg"
        width={widthPt}
        height={heightPt}
        viewBox={`0 0 ${widthPt} ${heightPt}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-auto block"
        role="img"
        aria-label={`${ariaLabel} - ${layoutMode === 'half-page' ? 'Half-Page 2-Up Handouts' : 'Full-Page Flyer'}`}
      >
        {/* Full-bleed flat sheet background */}
        <rect x={0} y={0} width={widthPt} height={heightPt} fill={palette.pageFill} />

        {layoutMode === 'half-page' ? (
          <g>
            {/* Top Half-Page Handout */}
            <HalfPageFlyerCard
              cardX={cardInsetX}
              cardY={topCardY}
              cardW={cardW}
              cardH={halfCardH}
              eyebrow={eyebrow}
              headlineTop={headlineTop}
              headlineBottom={headlineBottom}
              scheduleDay={scheduleDay}
              scheduleTime={scheduleTime}
              location={location}
              highlightNote={highlightNote}
              contactLine={contactLine}
              sceneId={sceneId}
              frameId={frameId}
              palette={palette}
            />

            {/* Dashed Horizontal Cut Guide + Tiny Vector Scissors */}
            <line
              x1={marginPt + 16}
              y1={halfY}
              x2={widthPt - marginPt}
              y2={halfY}
              stroke={palette.cutLine}
              strokeWidth={1}
              strokeDasharray="5 4"
              strokeLinecap="round"
            />
            <VectorScissors x={marginPt + 4} y={halfY} color={palette.cutLine} />

            {/* Bottom Half-Page Handout */}
            <HalfPageFlyerCard
              cardX={cardInsetX}
              cardY={bottomCardY}
              cardW={cardW}
              cardH={halfCardH}
              eyebrow={eyebrow}
              headlineTop={headlineTop}
              headlineBottom={headlineBottom}
              scheduleDay={scheduleDay}
              scheduleTime={scheduleTime}
              location={location}
              highlightNote={highlightNote}
              contactLine={contactLine}
              sceneId={sceneId}
              frameId={frameId}
              palette={palette}
            />
          </g>
        ) : (
          <FullPageFlyer
            eyebrow={eyebrow}
            headlineTop={headlineTop}
            headlineBottom={headlineBottom}
            scheduleDay={scheduleDay}
            scheduleTime={scheduleTime}
            location={location}
            highlightNote={highlightNote}
            contactLine={contactLine}
            sceneId={sceneId}
            frameId={frameId}
            paper={paper}
            palette={palette}
          />
        )}

        {/* Conditional Free-Tier Centered Footer Watermark (Never rendered on Pro themes or Pro tier) */}
        {showFreeWatermark ? (
          <text
            x={centerX}
            y={heightPt - 14}
            fill="#888888"
            fontFamily={DISPLAY_FONT}
            fontSize={8}
            fontWeight={400}
            letterSpacing={0.4}
            textAnchor="middle"
            dominantBaseline="alphabetic"
          >
            PrintReadyTool.com
          </text>
        ) : null}
      </svg>
    </div>
  );
}
