import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Loader2, Lock } from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import {
  ArtClassFlyerCanvas,
  THEME_OPTIONS,
} from './components/ArtClassFlyerCanvas';
import type {
  FlyerLayoutMode,
  FrameStyleId,
  HostContext,
  HostTier,
  IllustrationSceneId,
  PaperSize,
  ThemeId,
  ToastNotice,
} from './types/print';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

interface FlyerFormState extends Record<string, unknown> {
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
  paperSize: PaperSize;
  themeId: ThemeId;
}

const TOOL_SLUG = 'art-class-flyer-maker';
const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);
const SHEET_PAGE_COUNT = 1;

const LAYOUT_OPTIONS: ReadonlyArray<{ id: FlyerLayoutMode; label: string }> = [
  { id: 'full-page', label: 'Full-Page (1-Up)' },
  { id: 'half-page', label: 'Half-Page (2-Up)' },
];

const SCENE_OPTIONS: ReadonlyArray<{ id: IllustrationSceneId; label: string }> = [
  { id: 'sun-meadow', label: 'Sun & Meadow' },
  { id: 'paint-palette', label: 'Paint & Brushes' },
  { id: 'craft-garden', label: 'Craft & Easel' },
];

const FRAME_OPTIONS: ReadonlyArray<{ id: FrameStyleId; label: string }> = [
  { id: 'loopy-scallop', label: 'Loopy Ribbon' },
  { id: 'wavy-frame', label: 'Wavy Doodle' },
  { id: 'dashed-sketch', label: 'Sketch Stitch' },
];

const DEFAULT_FORM_STATE: FlyerFormState = {
  eyebrow: 'Join Us For A',
  headlineTop: 'Fun Art',
  headlineBottom: 'Class',
  scheduleDay: 'Every Saturday',
  scheduleTime: '9:00 AM - 10:00 AM',
  location: 'At The Art Club',
  highlightNote: 'Ages 6-12 · All Supplies Included',
  contactLine: 'hello@sunnyartclub.org',
  layoutMode: 'full-page',
  sceneId: 'sun-meadow',
  frameId: 'loopy-scallop',
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));
const VALID_LAYOUT_MODES = new Set<FlyerLayoutMode>(
  LAYOUT_OPTIONS.map((option) => option.id)
);
const VALID_SCENE_IDS = new Set<IllustrationSceneId>(
  SCENE_OPTIONS.map((option) => option.id)
);
const VALID_FRAME_IDS = new Set<FrameStyleId>(
  FRAME_OPTIONS.map((option) => option.id)
);

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: FlyerFormState
): FlyerFormState {
  const eyebrow =
    typeof raw.eyebrow === 'string' ? raw.eyebrow.slice(0, 32) : defaults.eyebrow;
  const headlineTop =
    typeof raw.headlineTop === 'string'
      ? raw.headlineTop.slice(0, 18)
      : defaults.headlineTop;
  const headlineBottom =
    typeof raw.headlineBottom === 'string'
      ? raw.headlineBottom.slice(0, 18)
      : defaults.headlineBottom;
  const scheduleDay =
    typeof raw.scheduleDay === 'string'
      ? raw.scheduleDay.slice(0, 28)
      : defaults.scheduleDay;
  const scheduleTime =
    typeof raw.scheduleTime === 'string'
      ? raw.scheduleTime.slice(0, 32)
      : defaults.scheduleTime;
  const location =
    typeof raw.location === 'string' ? raw.location.slice(0, 42) : defaults.location;
  const highlightNote =
    typeof raw.highlightNote === 'string'
      ? raw.highlightNote.slice(0, 46)
      : defaults.highlightNote;
  const contactLine =
    typeof raw.contactLine === 'string'
      ? raw.contactLine.slice(0, 46)
      : defaults.contactLine;

  const layoutMode: FlyerLayoutMode =
    typeof raw.layoutMode === 'string' &&
    VALID_LAYOUT_MODES.has(raw.layoutMode as FlyerLayoutMode)
      ? (raw.layoutMode as FlyerLayoutMode)
      : defaults.layoutMode;

  const sceneId: IllustrationSceneId =
    typeof raw.sceneId === 'string' &&
    VALID_SCENE_IDS.has(raw.sceneId as IllustrationSceneId)
      ? (raw.sceneId as IllustrationSceneId)
      : defaults.sceneId;

  const frameId: FrameStyleId =
    typeof raw.frameId === 'string' &&
    VALID_FRAME_IDS.has(raw.frameId as FrameStyleId)
      ? (raw.frameId as FrameStyleId)
      : defaults.frameId;

  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;

  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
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
    paperSize,
    themeId,
  };
}

function toSafeFilename(headlineTop: string, headlineBottom: string): string {
  const combined = `${headlineTop} ${headlineBottom}`.trim();
  const slug = combined
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

const INPUT_CLASS =
  'w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors';

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const {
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
    paperSize,
    themeId,
  } = formState;
  const pageCount = SHEET_PAGE_COUNT;

  const updateFormField = useCallback(
    <K extends keyof FlyerFormState>(field: K, value: FlyerFormState[K]) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleReset = useCallback(() => {
    setFormState(DEFAULT_FORM_STATE);
    showToast({
      tone: 'info',
      title: 'Workspace reset',
      detail: 'Restored default flyer details, Sun & Meadow scene, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(headlineTop, headlineBottom);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Flyer Details */}
      <section aria-labelledby="section-details" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-details" className="text-xs font-semibold text-slate-900">
            1. Flyer Details
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        {/* Eyebrow */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="flyer-eyebrow" className="text-xs font-medium text-slate-700">
              Top Eyebrow
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {eyebrow.length}/32
            </span>
          </div>
          <input
            id="flyer-eyebrow"
            type="text"
            value={eyebrow}
            maxLength={32}
            onChange={(e) => updateFormField('eyebrow', e.target.value)}
            placeholder="Join Us For A"
            className={INPUT_CLASS}
          />
        </div>

        {/* Headline Line 1 & Line 2 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="flyer-headline-top" className="text-xs font-medium text-slate-700">
                Headline Line 1
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {headlineTop.length}/18
              </span>
            </div>
            <input
              id="flyer-headline-top"
              type="text"
              value={headlineTop}
              maxLength={18}
              onChange={(e) => updateFormField('headlineTop', e.target.value)}
              placeholder="Fun Art"
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="flyer-headline-bottom" className="text-xs font-medium text-slate-700">
                Headline Line 2
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {headlineBottom.length}/18
              </span>
            </div>
            <input
              id="flyer-headline-bottom"
              type="text"
              value={headlineBottom}
              maxLength={18}
              onChange={(e) => updateFormField('headlineBottom', e.target.value)}
              placeholder="Class"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Schedule Day & Time */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="flyer-day" className="text-xs font-medium text-slate-700">
                Day / Frequency
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {scheduleDay.length}/28
              </span>
            </div>
            <input
              id="flyer-day"
              type="text"
              value={scheduleDay}
              maxLength={28}
              onChange={(e) => updateFormField('scheduleDay', e.target.value)}
              placeholder="Every Saturday"
              className={INPUT_CLASS}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="flyer-time" className="text-xs font-medium text-slate-700">
                Time
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {scheduleTime.length}/32
              </span>
            </div>
            <input
              id="flyer-time"
              type="text"
              value={scheduleTime}
              maxLength={32}
              onChange={(e) => updateFormField('scheduleTime', e.target.value)}
              placeholder="9:00 AM - 10:00 AM"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        {/* Location */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="flyer-location" className="text-xs font-medium text-slate-700">
              Location
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {location.length}/42
            </span>
          </div>
          <input
            id="flyer-location"
            type="text"
            value={location}
            maxLength={42}
            onChange={(e) => updateFormField('location', e.target.value)}
            placeholder="At The Art Club"
            className={INPUT_CLASS}
          />
        </div>

        {/* Optional Age / Fee Highlight */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="flyer-highlight" className="text-xs font-medium text-slate-700">
              Age / Fee Note <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {highlightNote.length}/46
            </span>
          </div>
          <input
            id="flyer-highlight"
            type="text"
            value={highlightNote}
            maxLength={46}
            onChange={(e) => updateFormField('highlightNote', e.target.value)}
            placeholder="Leave blank to hide"
            className={INPUT_CLASS}
          />
        </div>

        {/* Contact / Registration */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="flyer-contact" className="text-xs font-medium text-slate-700">
              Contact / Registration
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {contactLine.length}/46
            </span>
          </div>
          <input
            id="flyer-contact"
            type="text"
            value={contactLine}
            maxLength={46}
            onChange={(e) => updateFormField('contactLine', e.target.value)}
            placeholder="hello@sunnyartclub.org"
            className={INPUT_CLASS}
          />
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Layout & Artwork */}
      <section aria-labelledby="section-artwork" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-artwork" className="text-xs font-semibold text-slate-900">
            2. Layout &amp; Artwork
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            100% vector
          </span>
        </div>

        {/* Sheet Layout Mode */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">Sheet Layout</span>
          <div
            role="group"
            aria-label="Sheet layout"
            className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {LAYOUT_OPTIONS.map((option) => {
              const isSelected = layoutMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('layoutMode', option.id)}
                  className={`min-h-[34px] px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Illustration Scene */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Illustration Scene
          </span>
          <div
            role="group"
            aria-label="Illustration scene"
            className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {SCENE_OPTIONS.map((option) => {
              const isSelected = sceneId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('sceneId', option.id)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Decorative Frame */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-slate-700 block">
            Decorative Frame
          </span>
          <div
            role="group"
            aria-label="Decorative frame"
            className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl border border-slate-200/80"
          >
            {FRAME_OPTIONS.map((option) => {
              const isSelected = frameId === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => updateFormField('frameId', option.id)}
                  className={`min-h-[34px] px-2 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap truncate transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            3. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Print &amp; Paper Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 28–65 lb (105–176 gsm) matte or cardstock
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at 100% / Actual Size
          </strong>
          Disable &ldquo;Fit to Page&rdquo; in your PDF viewer so the decorative border and 36 pt
          safe margins stay evenly balanced.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Full-Page or 2-Up Handouts
          </strong>
          Use Full-Page (1-Up) for bulletin boards and studio doors, or Half-Page (2-Up) and trim
          along the dashed center line to cut paper use in half.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Ink-Saving Pastel Paper Tip
          </strong>
          Print the free Ink Saver theme on pastel pink, buttercream, or sage stock for vivid
          classroom flyers using only black ink.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle="Art Class Flyer Maker"
      toolSubtitle="Customize class details, doodle scenes, frames & themes"
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <ArtClassFlyerCanvas
          eyebrow={eyebrow}
          headlineTop={headlineTop}
          headlineBottom={headlineBottom}
          scheduleDay={scheduleDay}
          scheduleTime={scheduleTime}
          location={location}
          highlightNote={highlightNote}
          contactLine={contactLine}
          layoutMode={layoutMode}
          sceneId={sceneId}
          frameId={frameId}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
