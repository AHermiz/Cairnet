'use client';

import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, X } from 'lucide-react';
import { mark } from '@/lib/tokens';
import { SlotContext } from '@/lib/slot';
import { useEntrance } from '@/lib/useEntrance';
import Photo from './Photo';
import './ServiceFolder.css';

/**
 * One service as a folder. Clicking it brings the whole folder to the front of the
 * page with its files fanned out (FolderFront); clicking a file pulls it out and
 * grows it into a reading card.
 *
 * Built from Kedhareswer Naidu's Glassmorphism Folder Cards on 21st.dev (MIT),
 * picked by A on 2026-11-02 to make the service cards livelier. The mechanics are
 * the reference's: a back panel with a tab, files in the pocket, a glass front
 * hinged at its bottom edge, a lean toward the pointer, and an entrance where the
 * folder assembles itself. What is different, and why:
 *
 * 1. **The front holds the card's copy, so it is in normal flow.** The reference
 *    scales a fixed 340 x 272 stage, which is fine for a label and useless for a
 *    paragraph. Here the front is measured and both folder outlines are drawn for
 *    the size it came out at, so the text wraps like any other text and the
 *    folder grows to fit it. Nothing is absolutely sized, so there is no layout
 *    shift when React arrives: before it does, the folder is a plain rounded
 *    card with the right height.
 * 2. **The files open.** In the reference a file is a button with nowhere to go.
 *    Here it opens a `<dialog>`, which brings focus trapping, Escape and the
 *    inert page behind it for free, and the card rises out of the folder's
 *    pocket and drops back onto its file (pocketFlight, Web Animations API, no
 *    animation library).
 * 3. **The entrance is CSS and the content is visible by default.** The same
 *    contract as `Reveal` and the hero: the folder is drawn finished, and only a
 *    document that is visible, with motion allowed, hides it to assemble it.
 * 4. **Brand pieces.** The brand's one corner radius instead of 22px, tier colours
 *    instead of generated marble, Poppins instead of the system stack, and no
 *    "+ add a file" key, because a visitor has nothing to add.
 */

export type FolderBlock = { p: string } | { heading?: string; list: string[] };
export type FolderFile = { name: string; meta?: string; blocks: FolderBlock[] };

type Props = {
  name: string;
  promise: string;
  /** The description, always on the front. */
  closed: ReactNode;
  /** What opening adds under it. */
  open: ReactNode;
  /** The same, drawn for white paper: the phone's reading card is always paper,
   *  so a dark folder's button needs its light-ground version there. Defaults
   *  to `open`, which is right for a folder that is already light. */
  paperOpen?: ReactNode;
  toggleLabel: string;
  files: FolderFile[];
  tone?: 'dark' | 'light';
  /** The Statement family's edge blaze, which marks the front door. */
  blaze?: boolean;
  /** Stagger between folders, in ms. */
  delay?: number;
  /** A photograph on the back panel, by its name in public/media. */
  photo?: string;
  /** Where the print's 4:3 crop falls. */
  photoPosition?: string;
};

// Outline geometry, in px. The tab shapes are the reference's, kept at their
// absolute size so they read the same at any width.
const HEAD = 104; // room above the folder for the fanned files
const PEEK = 74; // how far the back rises above the front
const R = mark.radius;

/** The back panel: a body with a tab on the right. */
function backPath(w: number, h: number) {
  return `M0 ${34 + R}A${R} ${R} 0 0 1 ${R} 34L146 34C170 34 172 0 198 0L${w - R} 0A${R} ${R} 0 0 1 ${w} ${R}L${w} ${h - R}A${R} ${R} 0 0 1 ${w - R} ${h}L${R} ${h}A${R} ${R} 0 0 1 0 ${h - R}Z`;
}

/** The glass front: a body with a lower tab on the left. */
function frontPath(w: number, h: number) {
  return `M0 ${R}A${R} ${R} 0 0 1 ${R} 0L118 0C144 0 146 32 172 32L${w - R} 32A${R} ${R} 0 0 1 ${w} ${32 + R}L${w} ${h - R}A${R} ${R} 0 0 1 ${w - R} ${h}L${R} ${h}A${R} ${R} 0 0 1 0 ${h - R}Z`;
}

/** -1 to 1 across the fan, 0 for a single file. */
const fanSlot = (i: number, n: number) => (n <= 1 ? 0 : (i / (n - 1)) * 2 - 1);

/** A small fixed jitter per file, so the stack looks handled rather than ruled. */
function jitter(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000 - 0.5;
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * A reading card's way in and out of its folder (A, 2026-11-20), shared by the
 * file reader on a computer and the whole-folder card on a phone.
 *
 * Going back, the card shrinks into the exact shape of the file it came from
 * (its width, height and tilt) just above it, then drops straight down onto
 * that file, sliding behind the glass as it goes. Opening is the same thing
 * backwards.
 *
 * **The glass is the folder's real outline, tab and all.** The card draws above
 * everything, so "behind the glass" is a clip, not real layering. The first
 * version cut along one straight line at the glass's lower edge, but the front
 * has a raised tab on the left, so over the tab the card's bottom showed in
 * front of the folder (A, 2026-11-20). The cut now follows the same curve the
 * front is drawn with (frontPath).
 *
 * A cut along a curve on a moving, turning card can't be left to the browser to
 * blend between two shapes, so the flight is worked out frame by frame here:
 * every few milliseconds, where the card is and which part of it is above the
 * glass. Measured against the card at rest, so call it while the card has no
 * transform. The card's transform-origin must be its top left.
 */
function pocketFlight(card: HTMLElement, file: HTMLElement, front: HTMLElement, print: HTMLElement | null) {
  const c = card.getBoundingClientRect();
  const f = front.getBoundingClientRect();
  if (!c.width || !c.height || !file.offsetWidth || !front.offsetWidth) return null;

  // Where something really is, tilt included: the page's own position of its
  // two top corners, read off two empty markers placed in them.
  const mark = (el: HTMLElement, side: 'left' | 'right') => {
    const m = document.createElement('span');
    m.style.cssText = `position:absolute;top:0;${side}:0;width:0;height:0`;
    el.appendChild(m);
    const r = m.getBoundingClientRect();
    m.remove();
    return r;
  };
  const tl = mark(file, 'left');
  const tr = mark(file, 'right');
  const dx = tr.left - tl.left;
  const dy = tr.top - tl.top;
  const fw = Math.hypot(dx, dy);
  if (!fw) return null;
  const angle = Math.atan2(dy, dx); // radians
  const k = fw / c.width; // one even scale: the card is the file's width
  const fh = (file.offsetHeight * fw) / file.offsetWidth; // the file's height on screen
  const crop = fh / k; // the same, in the card's own pixels

  // The glass's top edge on screen, from frontPath: level with the front's top
  // over the tab, a curve down, then 32px lower to the right.
  const sc = f.width / front.offsetWidth;
  const bez = (t: number, a: number, b: number, c2: number, d: number) =>
    (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t ** 2 * c2 + t ** 3 * d;
  const edge: [number, number][] = [[-5000, 0]];
  for (let x = -40; x < 118; x += 16) edge.push([x, 0]);
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    edge.push([bez(t, 118, 144, 146, 172), bez(t, 0, 0, 32, 32)]);
  }
  for (let x = 188; x < front.offsetWidth + 40; x += 16) edge.push([x, 32]);
  edge.push([front.offsetWidth + 5000, 32]);
  const glassPts = edge.map(([x, y]) => [f.left + x * sc, f.top + y * sc] as const);
  const glassAt = (x: number) => {
    for (let i = 1; i < glassPts.length; i++) {
      const [x0, y0] = glassPts[i - 1];
      const [x1, y1] = glassPts[i];
      if (x <= x1) return x1 === x0 ? y1 : y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
    }
    return glassPts[glassPts.length - 1][1];
  };

  // The photograph tucked in the front of a shut folder is in front of the
  // files too, so the card goes behind it as well: over the print, the edge to
  // hide below is the print's top. An open folder has slid it away.
  let printAt: ((x: number) => number) | null = null;
  const printXs: number[] = [];
  if (print && print.offsetWidth && Number(getComputedStyle(print).opacity) > 0.5) {
    const pl = mark(print, 'left');
    const pr = mark(print, 'right');
    if (pr.left > pl.left) {
      printAt = (x) =>
        x < pl.left || x > pr.left ? Infinity : pl.top + ((pr.top - pl.top) * (x - pl.left)) / (pr.left - pl.left);
      printXs.push(pl.left - 0.5, pl.left, pr.left, pr.left + 0.5);
      for (let x = pl.left + 16; x < pr.left; x += 16) printXs.push(x);
    }
  }
  const edgeAt = (x: number) => Math.min(glassAt(x), printAt ? printAt(x) : Infinity);
  const glass = [...glassPts.map(([x]) => x), ...printXs]
    .sort((a, b) => a - b)
    .map((x) => [x, edgeAt(x)] as const);

  // A pose: where the card's top-left corner is on screen, its turn, its scale,
  // and how much of its height shows (the rest is cropped off its bottom).
  type Pose = { x: number; y: number; a: number; k: number; b: number };
  const PAD = 80; // room for the card's shadow inside the clip
  const rest: Pose = { x: c.left, y: c.top, a: 0, k: 1, b: c.height + PAD };
  const onFile: Pose = { x: tl.left, y: tl.top, a: angle, k, b: crop };

  // Just above the file, high enough that none of it is behind the glass yet,
  // and never so close that the drop can't be seen.
  const GAP = 6;
  const down = [-Math.sin(angle) * fh, Math.cos(angle) * fh];
  const bottoms = [
    [tl.left + down[0], tl.top + down[1]],
    [tr.left + down[0], tr.top + down[1]],
  ];
  // Checked along the whole bottom edge, since the tab and the print rise above
  // the glass.
  const clear: number[] = [];
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = bottoms[0][0] + (bottoms[1][0] - bottoms[0][0]) * t;
    const y = bottoms[0][1] + (bottoms[1][1] - bottoms[0][1]) * t;
    clear.push(y - (edgeAt(x) - GAP));
  }
  const lift = Math.max(28, ...clear);
  const above: Pose = { ...onFile, y: onFile.y - lift };

  const lerp = (p: Pose, q: Pose, t: number): Pose => ({
    x: p.x + (q.x - p.x) * t,
    y: p.y + (q.y - p.y) * t,
    a: p.a + (q.a - p.a) * t,
    k: p.k + (q.k - p.k) * t,
    b: p.b + (q.b - p.b) * t,
  });

  // The pose as a keyframe. With `behindGlass`, the part of the card below the
  // glass's edge is cut away too: the edge, taken into the card's own turned and
  // scaled pixels, becomes the bottom of the clip wherever it is higher than
  // the crop.
  const frame = (p: Pose, behindGlass: boolean) => {
    const cos = Math.cos(-p.a);
    const sin = Math.sin(-p.a);
    const local = ([vx, vy]: readonly [number, number]) => {
      const ux = (vx - p.x) / p.k;
      const uy = (vy - p.y) / p.k;
      return [ux * cos - uy * sin, ux * sin + uy * cos];
    };
    const bottom = glass
      .slice()
      .reverse()
      .map((v) => {
        const [lx, ly] = local(v);
        return `${lx.toFixed(1)}px ${(behindGlass ? Math.min(ly, p.b) : p.b).toFixed(1)}px`;
      });
    const right = local(glass[glass.length - 1])[0];
    const left = local(glass[0])[0];
    return {
      transform: `translate(${(p.x - c.left).toFixed(1)}px, ${(p.y - c.top).toFixed(1)}px) rotate(${p.a.toFixed(5)}rad) scale(${p.k.toFixed(4)})`,
      clipPath: `polygon(${left.toFixed(1)}px ${-PAD - 5000}px, ${right.toFixed(1)}px ${-PAD - 5000}px, ${bottom.join(', ')})`,
    };
  };

  // Each stretch sampled with its own easing, so the cut stays on the glass the
  // whole way.
  const leg = (p: Pose, q: Pose, ease: (t: number) => number, steps: number, behindGlass: boolean) =>
    Array.from({ length: steps + 1 }, (_, i) => frame(lerp(p, q, ease(i / steps)), behindGlass));
  const timed = (legs: { frames: ReturnType<typeof frame>[]; share: number }[]) => {
    const out: (ReturnType<typeof frame> & { offset: number })[] = [];
    let start = 0;
    legs.forEach(({ frames, share }, li) => {
      frames.forEach((fr, i) => {
        if (li > 0 && i === 0) return; // the joint is the last leg's end
        out.push({ ...fr, offset: Math.min(1, start + (share * i) / (frames.length - 1)) });
      });
      start += share;
    });
    return out;
  };

  return {
    // Off the file and up, then out to full size.
    open: timed([
      { frames: leg(onFile, above, cubicBezier(0.2, 0, 0, 1), 10, true), share: 0.38 },
      { frames: leg(above, rest, cubicBezier(0.22, 1, 0.36, 1), 18, false), share: 0.62 },
    ]),
    // Down to the file's shape just above it, then onto it, behind the glass.
    close: timed([
      { frames: leg(rest, above, cubicBezier(0.4, 0, 0.2, 1), 18, false), share: 0.62 },
      { frames: leg(above, onFile, cubicBezier(0.5, 0, 0.9, 0.6), 10, true), share: 0.38 },
    ]),
  };
}

/** A CSS cubic-bezier easing as a function, for sampling a flight by hand. */
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const at = (t: number, a: number, b: number) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
  return (x: number) => {
    if (x <= 0 || x >= 1) return x;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (at(mid, x1, x2) < x) lo = mid;
      else hi = mid;
    }
    return at((lo + hi) / 2, y1, y2);
  };
}

type Flight = NonNullable<ReturnType<typeof pocketFlight>>;

/** Off the file, then up to full size. */
function flyOut(card: HTMLElement | null, path: Flight) {
  return card?.animate(path.open, { duration: 640 });
}

/** Down to the file's shape, then onto it. Resolves when it has landed. */
async function flyIn(card: HTMLElement | null, path: Flight) {
  await card?.animate(path.close, { duration: 620, fill: 'forwards' }).finished.catch(() => undefined);
}

/** The blur behind a reading card, faded rather than switched. */
function fadeBackdrop(dialog: HTMLDialogElement | null, from: number, to: number, duration: number) {
  try {
    dialog?.animate([{ opacity: from }, { opacity: to }], {
      duration,
      easing: 'ease-out',
      fill: 'forwards',
      pseudoElement: '::backdrop',
    });
  } catch {
    // a browser that cannot animate ::backdrop just shows it
  }
}

/** The folder catches the card: the file lifts a little and settles. */
function catchFile(file: HTMLElement | null | undefined) {
  file?.animate([{ translate: '0 0' }, { translate: '0 -9px' }, { translate: '0 0' }], {
    duration: 420,
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    composite: 'add',
  });
}

/** The size the folder's copy came out at, so both outlines can be drawn to fit. */
function useFolderSize(ref: RefObject<HTMLElement>) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const write = () => setSize({ w: el.offsetWidth, h: el.offsetHeight });
    write();
    const ro = new ResizeObserver(write);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return {
    backClip: size ? `path('${backPath(size.w, size.h)}')` : undefined,
    frontClip: size ? `path('${frontPath(size.w, size.h - PEEK)}')` : undefined,
  };
}

/** The plus and the words on the folder's button. */
function ToggleFace({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-3 text-base font-bold">
      <span aria-hidden className="relative h-4 w-4 shrink-0">
        <span className="sf-glyph absolute left-0 top-[7px] h-[2px] w-4 rounded-brand" />
        <span className="sf-glyph absolute left-[7px] top-0 h-4 w-[2px] rounded-brand" />
      </span>
      {label}
    </span>
  );
}

/** The photograph, as a print held in the pocket with a paper clip (A, 2026-11-03).
 *  It hangs over the top edge of the glass so all of it shows, lifts on hover, and
 *  slides aside when the folder opens so it never covers the files. */
function Print({ photo, position }: { photo: string; position?: string }) {
  return (
    <div aria-hidden className="sf-print">
      <Photo name={photo} position={position} sizes="200px" className="h-full w-full" />
      <svg className="sf-clip" viewBox="0 0 20 52" aria-hidden>
        <path d="M6 44V12a5 5 0 0 1 10 0v34a7 7 0 0 1-14 0V16" />
      </svg>
    </div>
  );
}

/** The files in the pocket. Without `onPick` they are only drawn: the folder in
 *  the row shows paper, and the files are opened from the folder at the front. */
function Files({ files, label, onPick }: { files: FolderFile[]; label: string; onPick?: (i: number) => void }) {
  const ref = useRef<HTMLUListElement>(null);
  const live = Boolean(onPick);
  useEffect(() => {
    ref.current?.toggleAttribute('inert', !live);
  }, [live]);
  return (
    <ul ref={ref} className="sf-files" aria-label={label}>
      {files.map((file, i) => (
        <li key={file.name} className="contents">
          <button
            type="button"
            data-sf-file={i}
            className="sf-sheet"
            style={
              {
                '--sf-slot': fanSlot(i, files.length),
                '--sf-depth': files.length - 1 - i,
                '--sf-jx': `${(jitter(file.name) * 10).toFixed(2)}px`,
                '--sf-jr': `${(jitter(file.name + '~') * 3.2).toFixed(2)}deg`,
                zIndex: i + 1,
              } as CSSProperties
            }
            onClick={() => onPick?.(i)}
          >
            <span className="sf-sheet-head">
              {/* Files are in the order the work happens; the number says so. */}
              <span className="sf-sheet-num">{String(i + 1).padStart(2, '0')}</span>
              <span className="sf-sheet-name">{file.name}</span>
              {file.meta ? <span className="sf-sheet-meta">{file.meta}</span> : null}
            </span>
            <span aria-hidden className="sf-lines">
              <i style={{ width: '86%' }} />
              <i style={{ width: '92%' }} />
              <i style={{ width: '64%' }} />
              <i style={{ width: '78%' }} />
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function ServiceFolder({
  name,
  promise,
  closed,
  open: openContent,
  paperOpen,
  toggleLabel,
  files,
  tone = 'dark',
  blaze = false,
  delay = 0,
  photo,
  photoPosition,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const { backClip, frontClip } = useFolderSize(bodyRef);

  // Entrance: drawn finished, hidden only once we know it may animate.
  const mayAnimate = useEntrance();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!mayAnimate || seen) return;
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return setSeen(true);
    let t = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        t = window.setTimeout(() => setSeen(true), delay);
      },
      { rootMargin: '0px 0px -80px 0px' },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, [mayAnimate, seen, delay]);

  // The lean. Written straight to CSS variables on animation frames, never
  // through React state, and only for a mouse: a finger has no hover to lean on.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let raf = 0;
    let px = 0;
    let py = 0;
    const write = () => {
      raf = 0;
      el.style.setProperty('--sf-px', px.toFixed(3));
      el.style.setProperty('--sf-py', py.toFixed(3));
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      px = ((e.clientX - r.left) / r.width) * 2 - 1;
      py = ((e.clientY - r.top) / r.height) * 2 - 1;
      raf ||= requestAnimationFrame(write);
    };
    const leave = () => {
      px = 0;
      py = 0;
      raf ||= requestAnimationFrame(write);
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      cancelAnimationFrame(raf);
    };
  }, []);

  // On a computer, opening brings the whole folder to the front of the page
  // (FolderFront). At phone width it opens everything in one reading card.
  const { dormant, compact, summoned, summonedByKey, hold } = useContext(SlotContext);
  const [paging, setPaging] = useState(false);
  const [fronting, setFronting] = useState(false);
  const byKey = useRef(false); // opened from the keyboard
  useEffect(() => {
    if (dormant) setPaging(false);
  }, [dormant]);
  useEffect(() => {
    if (compact) setFronting(false);
  }, [compact]);

  // A folder clicked at the side of the row opens too, from where it was.
  useEffect(() => {
    if (!summoned) return;
    byKey.current = summonedByKey;
    setFronting(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summoned]);

  // The whole front is the button, like the card it replaced.
  function onFrontClick(e: MouseEvent<HTMLElement>) {
    if ((e.target as HTMLElement).closest('a')) return;
    hold();
    byKey.current = e.detail === 0;
    if (compact) setPaging(true);
    else setFronting(true);
  }

  return (
    <div
      ref={rootRef}
      className="sf-root"
      data-tone={tone}
      data-fronted={fronting || undefined}
      data-pending={(mayAnimate && !seen) || undefined}
      style={{ paddingTop: HEAD } as CSSProperties}
    >
      <div ref={bodyRef} className="sf-tilt" style={{ paddingTop: PEEK }}>
        <div aria-hidden className="sf-shadow" />
        <div aria-hidden className="sf-back" style={{ clipPath: backClip }} />

        {photo ? <Print photo={photo} position={photoPosition} /> : null}

        <article className="sf-front" style={{ clipPath: frontClip }} onClick={onFrontClick}>
          <div aria-hidden className="sf-tint" />
          <div aria-hidden className="sf-spec" />
          {blaze ? <span aria-hidden className="sf-blaze" /> : null}

          <div className="sf-copy">
            <h3 className="sf-name text-xl font-bold tracking-title">{name}</h3>
            <p className="sf-promise mt-2 text-cta font-bold leading-snug">{promise}</p>

            <div className="sf-face mt-4">{closed}</div>

            <button
              ref={toggleRef}
              type="button"
              aria-haspopup="dialog"
              className="sf-toggle mt-6 block rounded-brand"
            >
              <ToggleFace label={toggleLabel} />
            </button>
          </div>
        </article>

        <Files files={files} label={`${name}, what’s included`} />
      </div>

      {fronting ? (
        <FolderFront
          rowRef={rootRef}
          onClose={(keyed) => {
            setFronting(false);
            // Focus goes back to the button for a keyboard. After a mouse it would
            // only leave a ring on it and the files standing up.
            if (keyed || byKey.current) toggleRef.current?.focus({ preventScroll: true });
          }}
          name={name}
          promise={promise}
          closed={closed}
          open={openContent}
          files={files}
          tone={tone}
          blaze={blaze}
          photo={photo}
          photoPosition={photoPosition}
          toggleLabel={toggleLabel}
        />
      ) : null}

      <FolderPage
        shown={paging}
        onClose={() => {
          setPaging(false);
          toggleRef.current?.focus({ preventScroll: true });
        }}
        rootRef={rootRef}
        name={name}
        promise={promise}
        closed={closed}
        open={paperOpen ?? openContent}
        files={files}
        filesLabel={toggleLabel}
      />
    </div>
  );
}

/**
 * The folder at the front of the page, on a computer (A, 2026-12-31).
 *
 * It used to open where it stood in the row, which made it taller than most
 * laptop screens, so the files or the copy ran off the edge. Now a click lifts
 * the folder off the row to the middle of the window with the page blurred
 * behind, and the whole of it is always in view: the files, the copy and the
 * button. It is wider than in the row and sets its copy in two columns, so it is
 * short enough for a laptop; on a window shorter still it is scaled down to fit.
 *
 * **It moves as one folder, both ways** (A, 2026-12-31). The first version shrank
 * and faded back to its place, which looked like a picture of a folder rather than
 * a folder. Now, going home, the files drop into the pocket and the photo clips
 * back on, then the folder itself narrows to its shape in the row, its outline
 * redrawn on every frame, while its name slides down to where it sits there. It
 * lands exactly on the folder in the row and is swapped for it. Opening is the
 * same move backwards. A spring drives it, so closing it part way through opening
 * turns it round from where it is. See `draw`.
 *
 * A line above the files says they can be opened, and once the folder has landed
 * they each give one small lift, front to back.
 *
 * It is a modal `<dialog>` like the reading cards, drawn into the body because a
 * folder clicked at the side is still inert in its slot when this opens. The
 * file reader opens on top of it and its card flies out of this folder.
 */
function FolderFront({
  rowRef,
  onClose,
  name,
  promise,
  closed,
  open,
  files,
  tone,
  blaze,
  photo,
  photoPosition,
  toggleLabel,
}: {
  /** The folder in the row, which this lifts off and lands back on. */
  rowRef: RefObject<HTMLDivElement>;
  /** `keyed`: the keyboard was used to move about in it. */
  onClose: (keyed: boolean) => void;
} & Pick<
  Props,
  'name' | 'promise' | 'closed' | 'open' | 'files' | 'tone' | 'blaze' | 'photo' | 'photoPosition' | 'toggleLabel'
>) {
  const ref = useRef<HTMLDialogElement>(null);
  const fitRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const keyed = useRef(false);
  const titleId = useId();
  const [fanned, setFanned] = useState(false);
  const [lifted, setLifted] = useState(false);
  const [reading, setReading] = useState<number | null>(null);

  /** The move: where it is between the row (0) and the front (1), and how fast. */
  const move = useRef({
    p: 0,
    v: 0,
    raf: 0,
    timer: 0,
    /** Its place at the front, measured with nothing applied. */
    rest: null as null | { cx: number; cy: number; w: number; h: number; scale: number },
    /** How the folder in the row was leaning toward the mouse when clicked. */
    leanX: 0,
    leanY: 0,
    lean: 0,
  });

  const part = (q: string) => rootRef.current?.querySelector<HTMLElement>(q) ?? null;

  /** Both outlines, redrawn for the size the folder is now. */
  function outline() {
    const body = bodyRef.current;
    const back = part('.sf-back');
    const front = part('.sf-front');
    if (!body || !back || !front) return;
    const w = body.offsetWidth;
    const h = body.offsetHeight;
    back.style.clipPath = `path('${backPath(w, h)}')`;
    front.style.clipPath = `path('${frontPath(w, h - PEEK)}')`;
  }

  /** The folder's place in the row right now. Read live, because one clicked at
   *  the side is still on its way to the middle. */
  function home() {
    const root = rowRef.current;
    const tilt = root?.querySelector<HTMLElement>('.sf-tilt');
    if (!root || !tilt || !root.offsetHeight) return null;
    const r = root.getBoundingClientRect();
    const scale = r.height / root.offsetHeight;
    // The slot's turn round the row, from its transform as it is this frame.
    const slot = root.closest('.sc-slot');
    const m = slot ? new DOMMatrix(getComputedStyle(slot).transform) : null;
    return {
      cx: r.left + r.width / 2,
      cy: r.top + (tilt.offsetTop + tilt.offsetHeight / 2) * scale,
      w: tilt.offsetWidth,
      h: tilt.offsetHeight,
      scale,
      turn: m ? Math.atan2(-m.m13, m.m11) : 0,
    };
  }

  /** Draw the folder part way between the row and the front. */
  function draw(p: number) {
    const m = move.current;
    const from = home();
    const to = m.rest;
    const body = bodyRef.current;
    const front = part('.sf-front');
    const copy = part('.sf-copy');
    const ghost = part('.sf-ghost');
    if (!from || !to || !body || !front || !copy || !ghost) return;

    const mix = (a: number, b: number) => a + (b - a) * p;
    const ramp = (a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));
    const w = mix(from.w, to.w);
    const h = mix(from.h, to.h);
    const scale = mix(from.scale, to.scale);
    // Everything here sits inside the box scaled to fit the window, so what is
    // wanted on screen is divided back through that scale.
    const x = (mix(from.cx, to.cx) - (w * scale) / 2 - (to.cx - (to.w * to.scale) / 2)) / to.scale;
    const y = (mix(from.cy, to.cy) - (h * scale) / 2 - (to.cy - (to.h * to.scale) / 2)) / to.scale;
    // The lean only ever eases off, so it never comes back on the way home.
    m.lean = Math.min(m.lean, 1 - p);
    const rx = m.leanX * m.lean;
    const ry = m.leanY * m.lean + (from.turn * 180 * (1 - p)) / Math.PI;

    body.style.width = `${w}px`;
    front.style.height = `${h - PEEK}px`;
    body.style.transform =
      `translate(${x}px, ${y}px) scale(${scale / to.scale}) translate(${w / 2}px, ${h / 2}px) ` +
      `perspective(1600px) rotateX(${rx}deg) rotateY(${ry}deg) translate(${-w / 2}px, ${-h / 2}px)`;
    outline();

    // The name and promise are the same words in both shapes, so they slide. The
    // rest of the copy is set differently in each, so it changes over on the way.
    ghost.style.width = `${from.w}px`;
    copy.style.width = `${to.w}px`;
    const drop = parseFloat(getComputedStyle(ghost).paddingTop) - parseFloat(getComputedStyle(copy).paddingTop);
    const slide = `translateY(${mix(drop, 0)}px)`;
    copy.style.transform = slide;
    const mark = part('.sf-blaze');
    if (mark) mark.style.transform = slide;
    const wide = String(ramp(0.4, 0.85));
    copy.querySelectorAll<HTMLElement>('[data-sf-wide]').forEach((el) => (el.style.opacity = wide));
    ghost.style.opacity = String(1 - ramp(0.1, 0.5));
    if (barRef.current) barRef.current.style.opacity = String(ramp(0.6, 1));
  }

  /** At the front and still: take every drawn style off, so it is plain layout. */
  function settle() {
    const root = rootRef.current;
    if (!root) return;
    root.style.height = '';
    [bodyRef.current, part('.sf-front'), part('.sf-copy'), part('.sf-blaze')].forEach((el) => {
      if (el) el.style.width = el.style.height = el.style.transform = '';
    });
    root.querySelectorAll<HTMLElement>('[data-sf-wide]').forEach((el) => (el.style.opacity = ''));
    const ghost = part('.sf-ghost');
    if (ghost) ghost.style.opacity = '0';
    if (barRef.current) barRef.current.style.opacity = '';
    outline();
  }

  /** Measure its place at the front, and hold the box's height so the folder can
   *  change shape inside it without the box moving. */
  function measure() {
    const body = bodyRef.current;
    const root = rootRef.current;
    if (!body || !root || !body.offsetWidth) return;
    const r = body.getBoundingClientRect();
    move.current.rest = {
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      w: body.offsetWidth,
      h: body.offsetHeight,
      scale: r.width / body.offsetWidth,
    };
    root.style.height = `${root.offsetHeight}px`;
  }

  /** Spring to the row (0) or the front (1) from wherever it is, without
   *  overshooting: a folder put down does not bounce. */
  function spring(target: 0 | 1, seconds: number, done: () => void) {
    const m = move.current;
    cancelAnimationFrame(m.raf);
    const k = (2 * Math.PI) / seconds;
    let prev = performance.now();
    const tick = (now: number) => {
      // Real time, however few frames a slow computer draws: it may skip, but it
      // never drags.
      let dt = Math.min(1, Math.max(0, (now - prev) / 1000));
      prev = now;
      for (; dt > 0; dt -= 0.004) {
        const step = Math.min(dt, 0.004);
        m.v += (k * k * (target - m.p) - 2 * k * m.v) * step;
        m.p += m.v * step;
      }
      if (Math.abs(target - m.p) < 0.003 && Math.abs(m.v) < 0.05) {
        m.p = target;
        m.v = 0;
        draw(target);
        done();
        return;
      }
      draw(m.p);
      m.raf = requestAnimationFrame(tick);
    };
    m.raf = requestAnimationFrame(tick);
  }

  useLayoutEffect(() => {
    const dialog = ref.current;
    const fit = fitRef.current;
    const body = bodyRef.current;
    const row = rowRef.current;
    if (!dialog || !fit || !body || !row) return;
    const m = move.current;
    if (!dialog.open) dialog.showModal();
    // Focus starts on the folder itself, so no control wears a ring before the
    // reader has pressed a key.
    dialog.focus({ preventScroll: true });

    // Whole folder in frame, whatever the window.
    const write = () => {
      const room = Math.min((window.innerHeight - 32) / fit.offsetHeight, (window.innerWidth - 32) / fit.offsetWidth);
      fit.style.transform = room < 1 ? `scale(${room.toFixed(4)})` : '';
    };
    write();
    outline();
    const ro = new ResizeObserver(() => {
      write();
      if (!m.raf) outline();
    });
    ro.observe(fit);
    ro.observe(body);
    window.addEventListener('resize', write);

    const timers: number[] = [];
    if (reducedMotion()) setFanned(true);
    else {
      // Start as the folder in the row looks: leaning to the mouse, files up.
      setLifted(row.matches(':hover, :focus-within'));
      m.leanX = parseFloat(row.style.getPropertyValue('--sf-py') || '0') * -2.5;
      m.leanY = parseFloat(row.style.getPropertyValue('--sf-px') || '0') * 3;
      m.lean = 1;
      m.p = m.v = 0;
      measure();
      draw(0);
      spring(1, 0.52, () => {
        m.raf = 0;
        settle();
      });
      fadeBackdrop(dialog, 0, 1, 420);
      timers.push(window.setTimeout(() => setFanned(true), 140));
      files.forEach((_, i) =>
        timers.push(
          window.setTimeout(
            () => !closing.current && catchFile(part(`[data-sf-file="${files.length - 1 - i}"]`)),
            1300 + i * 110,
          ),
        ),
      );
    }

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', write);
      timers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(m.timer);
      cancelAnimationFrame(m.raf);
      m.raf = 0;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Files in, then home, then gone. `now` skips the move. */
  function close(now = false) {
    const dialog = ref.current;
    const m = move.current;
    if (!dialog || closing.current) return;
    closing.current = true;
    const leave = () => {
      dialog.close();
      onClose(keyed.current);
    };
    if (now || reducedMotion()) return leave();
    dialog.focus({ preventScroll: true });
    // The row's folder waits flat, so there is no lean to land on.
    rowRef.current?.style.setProperty('--sf-px', '0');
    rowRef.current?.style.setProperty('--sf-py', '0');
    setLifted(false);
    setFanned(false);
    // Still arriving: turn round from where it is. At rest: let the files start
    // down first, so the folder is shutting before it leaves.
    const wait = m.raf ? 0 : 110;
    if (!m.raf) measure();
    fadeBackdrop(dialog, Math.min(1, m.p), 0, wait + 460);
    m.timer = window.setTimeout(() => spring(0, 0.52, leave), wait);
  }

  return createPortal(
    <>
      <dialog
        ref={ref}
        className="sf-stage"
        tabIndex={-1}
        aria-labelledby={titleId}
        onKeyDown={(e) => {
          if (e.key === 'Tab') keyed.current = true;
        }}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          const el = e.target as HTMLElement;
          // A link down this page closes the folder at once, or the page would
          // scroll behind it.
          if (el.closest('a')?.getAttribute('href')?.startsWith('#')) close(true);
          else if (!el.closest('.sf-front, .sf-sheet, .sf-stage-bar')) close();
        }}
      >
        <div ref={fitRef} className="sf-stage-fit">
          <div ref={barRef} className="sf-stage-bar">
            <p className="sf-stage-hint text-sm font-bold tracking-label">
              <ArrowDown aria-hidden className="h-4 w-4" strokeWidth={2.5} />
              <span>
                <span className="sf-if-mouse">Click</span>
                <span className="sf-if-touch">Tap</span> any file to read it
              </span>
            </p>
            <button type="button" onClick={() => close()} aria-label={`Close ${name}`} className="sf-stage-close">
              <X aria-hidden className="h-5 w-5" strokeWidth={2.25} />
            </button>
          </div>

          <div
            ref={rootRef}
            className="sf-root"
            data-tone={tone}
            data-open={fanned || undefined}
            data-lifted={lifted || undefined}
            style={{ paddingTop: HEAD }}
          >
            <div ref={bodyRef} className="sf-tilt" style={{ paddingTop: PEEK }}>
              <div aria-hidden className="sf-shadow" />
              <div aria-hidden className="sf-back" />
              {photo ? <Print photo={photo} position={photoPosition} /> : null}
              {/* Before the front in the DOM: the hint is about them, so they
                  come first in tab order. z-index keeps them behind the glass. */}
              <Files files={files} label={`${name}, what’s included`} onPick={setReading} />
              <div className="sf-front">
                <div aria-hidden className="sf-tint" />
                <div aria-hidden className="sf-spec" />
                {blaze ? <span aria-hidden className="sf-blaze" /> : null}
                <div className="sf-copy">
                  <div>
                    <h2 id={titleId} className="sf-name text-xl font-bold tracking-title">
                      {name}
                    </h2>
                    <p className="sf-promise mt-2 text-cta font-bold leading-snug">{promise}</p>
                    <div data-sf-wide className="sf-face mt-4">
                      {closed}
                    </div>
                  </div>
                  <div data-sf-wide className="sf-face">
                    {open}
                  </div>
                </div>
                {/* The copy as the row sets it, seen only while the folder moves.
                    Its name and promise hold their space: the real ones slide. */}
                <div aria-hidden className="sf-ghost" style={{ opacity: 0 }}>
                  <div className="invisible">
                    <p className="text-xl font-bold tracking-title">{name}</p>
                    <p className="mt-2 text-cta font-bold leading-snug">{promise}</p>
                  </div>
                  <div className="sf-face mt-4">{closed}</div>
                  <div className="sf-toggle mt-6">
                    <ToggleFace label={toggleLabel} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </dialog>

      <FileReader
        folder={name}
        files={files}
        index={reading}
        tone={tone ?? 'dark'}
        onClose={() => setReading(null)}
        rootRef={rootRef}
      />
    </>,
    document.body,
  );
}

/**
 * The whole folder in one reading card, for phones (A, 2026-11-20).
 *
 * On a phone the folder's front is already longer than the screen, and reading
 * the rest meant opening it, then each of three files in turn. Here a tap opens
 * one card with all of it, top to bottom: the name and promise, the description,
 * every file under its own number and name, and last the same closing words and
 * button the open folder ends on.
 *
 * It is made to match the computer's reading card, at A's request: white paper,
 * a little smaller than the screen, with the page blurred around it, so it still
 * reads as something pulled out of the folder. The card scrolls inside itself; close is pinned
 * to its top. It is always paper, whatever the folder's tone, so a dark folder's
 * button arrives here in its light-ground version (`paperOpen`).
 *
 * It is a modal `<dialog>`, like the file reader: focus is trapped, Escape
 * closes it, a tap on the blurred page closes it, and the page behind is inert.
 * Every word is the folder's existing copy.
 *
 * **It comes out of the folder's pocket and goes back into it** (A,
 * 2026-11-20). Opening, the card rises out of the pocket where the files peek
 * above the glass, file-sized, and grows to full size. Closing is the same in
 * reverse: it shrinks, evenly and still showing its words, to the size of a
 * file just above the pocket, then slips down into it, hidden from the glass's
 * edge down as it goes, and the top file in the folder gives a small bump as it
 * lands. The blur fades with it rather than switching off. The first version
 * blanked the card, squashed it onto the whole folder and vanished, which A
 * found harsh.
 *
 * The card draws above everything, so "behind the glass" is a clip at the
 * glass's top edge, not real layering. All of it is the Web Animations API, no
 * library, and none of it runs under prefers-reduced-motion.
 */
function FolderPage({
  shown,
  onClose,
  rootRef,
  name,
  promise,
  closed,
  open,
  files,
  filesLabel,
}: {
  shown: boolean;
  onClose: () => void;
  rootRef: RefObject<HTMLDivElement>;
  name: string;
  promise: string;
  closed: ReactNode;
  open: ReactNode;
  files: FolderFile[];
  filesLabel: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closing = useRef(false);
  const titleId = useId();

  /** The card's way in and out of the folder, onto its top file. */
  function flight() {
    const root = rootRef.current;
    const card = cardRef.current;
    const file = root?.querySelector<HTMLElement>('[data-sf-file="0"]');
    const front = root?.querySelector<HTMLElement>('.sf-front');
    const print = root?.querySelector<HTMLElement>('.sf-print') ?? null;
    return card && file && front ? pocketFlight(card, file, front, print) : null;
  }

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!shown || !dialog || dialog.open) return;
    dialog.showModal();
    // Focus goes to Close. Left to itself the browser focuses the first thing it
    // can, and a scrolling card counts, so the whole card took the focus ring.
    closeRef.current?.focus({ preventScroll: true });
    if (cardRef.current) cardRef.current.scrollTop = 0;
    if (reducedMotion()) return;
    const path = flight();
    if (!path) return;
    flyOut(cardRef.current, path);
    fadeBackdrop(dialog, 0, 1, 420);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  /** Back onto its file in the folder, then close. `now` skips the flight. */
  async function close(now = false) {
    const dialog = ref.current;
    if (!dialog || !dialog.open || closing.current) return;
    closing.current = true;
    const path = now || reducedMotion() ? null : flight();
    if (path) {
      fadeBackdrop(dialog, 1, 0, 600);
      await flyIn(cardRef.current, path);
    }
    dialog.close();
    // The card's flight and the blur's fade, ::backdrop included, so the next
    // opening starts clean.
    dialog.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    closing.current = false;
    onClose();
    // The folder catches it.
    if (path) catchFile(rootRef.current?.querySelector<HTMLElement>('[data-sf-file="0"]'));
  }

  return (
    <dialog
      ref={ref}
      className="sf-page"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        // A tap on the blurred page lands on the dialog itself.
        if (e.target === ref.current) close();
      }}
      onClickCapture={(e) => {
        // A link to somewhere else on the page closes the card at once, or it
        // would scroll the site behind a card that still covers it.
        const link = (e.target as HTMLElement).closest('a');
        if (link && link.getAttribute('href')?.startsWith('#')) close(true);
      }}
    >
      <div ref={cardRef} className="sf-page-card">
        <div className="sf-page-inner">
          <div className="sf-page-bar">
            <p className="sf-page-kicker text-sm font-bold tracking-label">{filesLabel}</p>
            <button
              ref={closeRef}
              type="button"
              onClick={() => close()}
              aria-label="Close"
              className="sf-page-close grid h-11 w-11 shrink-0 place-items-center rounded-brand"
            >
              <X aria-hidden className="h-5 w-5" strokeWidth={2.25} />
            </button>
          </div>

          <div className="sf-page-body">
            <h2 id={titleId} className="sf-name text-2xl font-bold tracking-title">
              {name}
            </h2>
            <p className="sf-promise mt-2 text-cta font-bold leading-snug">{promise}</p>
            <div className="sf-face mt-5">{closed}</div>

            <ol className="mt-10 space-y-9">
              {files.map((file, i) => (
                <li key={file.name}>
                  <p className="sf-page-num text-sm font-bold tracking-label tabular-nums">
                    {String(i + 1).padStart(2, '0')}
                  </p>
                  <h3 className="sf-name mt-1 text-xl font-bold tracking-title">{file.name}</h3>
                  {file.meta ? <p className="sf-face mt-1 text-sm">{file.meta}</p> : null}
                  <div className="mt-4 space-y-4">
                    {file.blocks.map((block, k) =>
                      'p' in block ? (
                        <p key={k} className="sf-face text-base leading-body">
                          {block.p}
                        </p>
                      ) : (
                        <div key={k}>
                          {block.heading ? (
                            <p className="sf-name mb-3 text-base font-bold">{block.heading}</p>
                          ) : null}
                          <ul className="space-y-3">
                            {block.list.map((line) => (
                              <li key={line} className="sf-face flex gap-3 text-base leading-body">
                                <span
                                  aria-hidden
                                  className="sf-page-dash mt-[0.55em] h-[3px] w-4 shrink-0 rounded-brand"
                                />
                                {line}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ),
                    )}
                  </div>
                </li>
              ))}
            </ol>

            <div className="sf-face sf-page-close-copy mt-10">{open}</div>
          </div>
        </div>
      </div>
    </dialog>
  );
}

/**
 * The reading card. One `<dialog>` per folder, opened modally so focus is
 * trapped, Escape closes it and the page behind is inert. It rises out of the
 * folder's pocket over the file that was clicked, and on close drops back into
 * the pocket behind the glass, the same flight as the phone's card (A,
 * 2026-11-20). It used to grow straight out of the file and shrink back onto it.
 */
function FileReader({
  folder,
  files,
  index,
  tone,
  onClose,
  rootRef,
}: {
  folder: string;
  files: FolderFile[];
  index: number | null;
  tone: 'dark' | 'light';
  onClose: () => void;
  rootRef: RefObject<HTMLDivElement>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  const titleId = useId();
  const [shown, setShown] = useState<number | null>(null);
  const file = shown === null ? null : files[shown];

  const sheet = (i: number) =>
    rootRef.current?.querySelector<HTMLElement>(`[data-sf-file="${i}"]`) ?? null;

  /** The card's way in and out of the folder, onto the file it is. The same
   *  flight as the phone's whole-folder card (pocketFlight). */
  function flight(i: number) {
    const card = cardRef.current;
    const file = sheet(i);
    const front = rootRef.current?.querySelector<HTMLElement>('.sf-front');
    const print = rootRef.current?.querySelector<HTMLElement>('.sf-print') ?? null;
    return card && file && front ? pocketFlight(card, file, front, print) : null;
  }

  useEffect(() => {
    if (index === null) return;
    setShown(index);
  }, [index]);

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (shown === null || !dialog || dialog.open) return;
    dialog.showModal();
    // Off its file in the folder, as the file it is (A, 2026-11-20).
    const path = reducedMotion() ? null : flight(shown);
    if (path) {
      flyOut(cardRef.current, path);
      fadeBackdrop(dialog, 0, 1, 420);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  async function close() {
    const dialog = ref.current;
    if (!dialog || closing.current || shown === null) return;
    closing.current = true;
    // Back onto its file in the folder, as the file it is.
    const path = reducedMotion() ? null : flight(shown);
    if (path) {
      fadeBackdrop(dialog, 1, 0, 600);
      await flyIn(cardRef.current, path);
    }
    const back = sheet(shown);
    dialog.close();
    // The flight and the blur's fade, ::backdrop included, so the next opening
    // starts clean.
    dialog.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    if (path) catchFile(back);
    closing.current = false;
    setShown(null);
    onClose();
    back?.focus();
  }

  return (
    <dialog
      ref={ref}
      className="sf-reader"
      data-tone={tone}
      aria-labelledby={file ? titleId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        // A click on the backdrop lands on the dialog itself.
        if (e.target === ref.current) close();
      }}
    >
      <div ref={cardRef} className="sf-reader-card">
        {file ? (
          <div className="sf-reader-body">
            <div className="flex items-start justify-between gap-6">
              <div>
                <p className="text-sm font-bold tracking-label text-slate">
                  {folder}
                  <span className="tabular-nums"> · {String((shown ?? 0) + 1).padStart(2, '0')}</span>
                </p>
                <h4 id={titleId} className="mt-1 text-xl font-bold tracking-title text-charcoal">
                  {file.name}
                </h4>
                {file.meta ? <p className="mt-1 text-sm text-slate">{file.meta}</p> : null}
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="-mr-2 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-brand text-charcoal transition-colors duration-200 ease-state hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-charcoal"
              >
                <X aria-hidden className="h-5 w-5" strokeWidth={2.25} />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              {file.blocks.map((block, i) =>
                'p' in block ? (
                  <p key={i} className="text-base leading-body text-charcoal">
                    {block.p}
                  </p>
                ) : (
                  <div key={i}>
                    {block.heading ? (
                      <p className="mb-3 text-base font-bold text-charcoal">{block.heading}</p>
                    ) : null}
                    <ul className="space-y-3">
                      {block.list.map((line) => (
                        <li key={line} className="flex gap-3 text-base leading-body text-charcoal">
                          <span aria-hidden className="mt-[0.55em] h-[3px] w-4 shrink-0 rounded-brand bg-stone" />
                          {line}
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
              )}
            </div>
          </div>
        ) : null}
      </div>
    </dialog>
  );
}
