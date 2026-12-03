'use client';

import { Box, ChevronLeft, ChevronRight, Frame, Image as ImageIcon, Maximize2, Minimize2, Minus, Plus } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { startTransition, useCallback, useEffect, useEffectEvent, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { defaultInterior, interiorAngle, interiorRooms, type Dimensions, type InteriorSettings } from '@/lib/interior-settings';
import { formatArtworkMeasurements } from '@/lib/painting-commerce';
import InteriorControls from './InteriorControls';
import WallTry from './WallTry';
import InkLoader from './InkLoader';
import { primeArtworkFacts, releaseArtworkFacts, showArtworkFacts, type ArtworkFacts, type ArtworkScope } from '@/lib/shown-artwork';
import { warmRoom, warmRoomWhenIdle } from '@/lib/warm-room';
import type { createArtworkRoom } from './artwork-room';

type ArtworkRoom = Awaited<ReturnType<typeof createArtworkRoom>>;
const maxZoom = 3;
const zoomStep = .5;

function ZoomControls({ value, onChange, disabled = false }: {
    value: number;
    onChange: (value: number) => void;
    disabled?: boolean;
}) {
    return (
        <div className="artwork-zoom-controls" role="group" aria-label="Zoom">
            <button type="button" aria-label="Riduci zoom" disabled={disabled || value <= 1} onClick={() => onChange(Math.max(1, value - zoomStep))}>
                <Minus aria-hidden="true" size={18} />
            </button>
            <button type="button" aria-label={`Ripristina zoom da ${Math.round(value * 100)}% a 100%`} disabled={disabled} onClick={() => onChange(1)}>
                {Math.round(value * 100)}%
            </button>
            <button type="button" aria-label="Aumenta zoom" disabled={disabled || value >= maxZoom} onClick={() => onChange(Math.min(maxZoom, value + zoomStep))}>
                <Plus aria-hidden="true" size={18} />
            </button>
            <output className="sr-only" aria-live="polite">Zoom {Math.round(value * 100)}%</output>
        </div>
    );
}


const swipeHintKey = 'gallery-swipe-learned';
// Room between two photos of the strip, in pixels; the same as --slide-gap in the CSS.
const slideGap = 24;

// Fingers on the screen, wherever they went down. A page arriving in the middle of a swipe rebuilds the photo:
// the new one picks the swipe up from here instead of losing it.
const fingers = new Map<number, { x: number; y: number }>();
if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', event => { if (event.pointerType !== 'mouse') fingers.set(event.pointerId, { x: event.clientX, y: event.clientY }); }, true);
    for (const type of ['pointerup', 'pointercancel'] as const) document.addEventListener(type, event => fingers.delete(event.pointerId), true);
}
// Until when a swipe is still carrying the strip. The next page waits for it, so it never arrives mid-gesture.
// The trackpad gesture lives here too: a page arriving during its momentum must not count it twice.
const gesture = { landingUntil: 0, wheel: { total: 0, used: false, until: 0 } };
const gestureBusy = () => fingers.size > 0 || performance.now() < Math.max(gesture.landingUntil, gesture.wheel.until);

// How the strip moved to the work now in the middle. `landed`: a swipe already carried it there.
type Motion = { from: 'prev' | 'next'; landed: boolean; n: number } | null;

// A photo of the strip other than the page's own: the preloaded photo over its tiny blurred version.
function Slide({ work, slot }: { work: Work; slot: number }) {
    const [loaded, setLoaded] = useState(false);
    const image = work.image!;
    return (
        <span className="artwork-slide artwork-pending" aria-hidden={slot !== 0 || undefined} data-loaded={loaded || undefined}
            style={{ '--slot': slot, ...(image.blur ? { '--pending-blur': `url("${image.blur}")` } : {}) } as React.CSSProperties}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="artwork-image artwork-image--pending" alt={slot === 0 ? work.title : ''} decoding="async" draggable={false}
                // Already downloaded: on screen from the first frame, without fading in.
                ref={element => { if (element?.complete && element.naturalWidth && element.parentElement) element.parentElement.dataset.loaded = ''; }}
                src={image.src} srcSet={image.srcSet} sizes={image.sizes}
                onLoad={() => setLoaded(true)} onError={() => setLoaded(true)} />
            {slot === 0 && !loaded && <InkLoader label="Carico la foto…" className="ink-loader--photo" />}
        </span>
    );
}

// The photo, as a strip: the works before and after wait just outside the frame, so a swipe drags the next one in.
function PhotoPreview({ children, ownSlot, slides, centreKey, onSwipe, neighbours, fullscreen, onFullscreen, motion }: {
    children: ReactNode;
    // Where the page's own photo sits in the strip (-1, 0, 1), or null when it is out of reach.
    ownSlot: number | null;
    // The other photos of the strip.
    slides: { slot: number; work: Work }[];
    // The work in the middle: zoom starts again for each one.
    centreKey: string;
    onSwipe?: (direction: 'prev' | 'next', landed: boolean) => void;
    neighbours?: { prev: boolean; next: boolean };
    fullscreen: boolean;
    onFullscreen: () => void;
    motion: Motion;
}) {
    const [zoom, setZoom] = useState(1);
    const [zoomFor, setZoomFor] = useState(centreKey);
    if (zoomFor !== centreKey) {
        // Every work starts whole, not zoomed.
        setZoomFor(centreKey);
        setZoom(1);
    }
    const viewport = useRef<HTMLDivElement>(null);
    const media = useRef<HTMLDivElement>(null);
    const centre = useRef({ x: .5, y: .5 });
    // A touch that moves sideways drags the strip; one that moves up or down scrolls the page.
    const swipe = useRef<{ id: number; x: number; y: number; axis: 'x' | 'y' | null; dx: number; vx: number; t: number; lx: number } | null>(null);
    // A swipe carrying the next photo to the middle; a new touch finishes it at once.
    const landing = useRef<{ direction: 'prev' | 'next'; timer: ReturnType<typeof setTimeout> } | null>(null);
    // On touch screens a hint shows the swipe until the visitor has used it once.
    const [hint, setHint] = useState(false);

    useEffect(() => {
        if (!onSwipe || !neighbours || (!neighbours.prev && !neighbours.next) || !matchMedia('(pointer: coarse)').matches) return;
        try { if (localStorage.getItem(swipeHintKey)) return; } catch { /* storage blocked: still show the hint */ }
        const show = setTimeout(() => setHint(true), 0);
        const hide = setTimeout(() => setHint(false), 4500);
        return () => { clearTimeout(show); clearTimeout(hide); };
    }, [onSwipe, neighbours]);

    useEffect(() => () => { if (landing.current) clearTimeout(landing.current.timer); }, []);

    function slide(offset: number, animate: boolean) {
        const element = media.current;
        if (!element) return;
        element.style.transition = animate ? 'translate .24s cubic-bezier(.2, .7, .3, 1)' : 'none';
        element.style.translate = offset ? `${offset}px 0` : '';
    }

    function land() {
        const current = landing.current;
        if (!current) return;
        clearTimeout(current.timer);
        landing.current = null;
        onSwipe?.(current.direction, true);
    }

    function endSwipe(event: PointerEvent<HTMLDivElement>, cancelled = false) {
        const start = swipe.current;
        swipe.current = null;
        if (!start || start.id !== event.pointerId || start.axis !== 'x') return;
        const direction = start.dx < 0 ? 'next' : 'prev';
        const element = media.current;
        const width = element?.parentElement?.clientWidth || 400;
        // A quarter of the photo, or a quick flick in the same direction, moves on; anything else springs back.
        const recent = event.timeStamp - start.t < 90;
        const flung = recent && Math.abs(start.vx) > .35 && Math.sign(start.vx) === Math.sign(start.dx) && Math.abs(start.dx) > 16;
        if (cancelled || zoom !== 1 || !neighbours?.[direction] || (Math.abs(start.dx) < width * .25 && !flung)) {
            gesture.landingUntil = performance.now() + 260;
            return slide(0, true);
        }
        try { localStorage.setItem(swipeHintKey, '1'); } catch { /* the hint simply shows again */ }
        setHint(false);
        if (!element) return onSwipe?.(direction, false);
        // The strip glides on at the speed of the finger, until the next photo is in the middle.
        const target = (direction === 'next' ? -1 : 1) * (width + slideGap);
        const duration = Math.round(Math.min(320, Math.max(150, Math.abs(target - start.dx) / Math.max(Math.abs(start.vx), 1.3))));
        element.style.transition = `translate ${duration}ms cubic-bezier(.25, .8, .35, 1)`;
        element.style.translate = `${target}px 0`;
        gesture.landingUntil = performance.now() + duration + 80;
        landing.current = { direction, timer: setTimeout(land, duration) };
    }

    // The strip settles on the new work: after a swipe it is already there; after an arrow or a key it slides in.
    useLayoutEffect(() => {
        const element = media.current;
        if (!element || !motion) return;
        element.style.transition = 'none';
        element.style.translate = '';
        if (motion.landed || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
        const width = (element.parentElement?.clientWidth || 400) + slideGap;
        element.style.translate = `${motion.from === 'next' ? width : -width}px 0`;
        void element.offsetWidth;
        element.style.transition = 'translate .34s cubic-bezier(.2, .7, .2, 1)';
        element.style.translate = '';
    }, [motion]);

    useLayoutEffect(() => {
        const element = viewport.current;
        if (!element) return;
        element.scrollLeft = centre.current.x * element.scrollWidth - element.clientWidth / 2;
        element.scrollTop = centre.current.y * element.scrollHeight - element.clientHeight / 2;
    }, [zoom]);

    // Trackpads: a sideways two-finger swipe moves to the next work, once per gesture.
    const swipeByWheel = useEffectEvent((direction: 'prev' | 'next') => {
        if (zoom === 1 && neighbours?.[direction]) onSwipe?.(direction, false);
    });
    const canSwipe = !!onSwipe;
    useEffect(() => {
        const element = viewport.current;
        if (!element || !canSwipe) return;
        function onWheel(event: WheelEvent) {
            if (element!.hasAttribute('data-zoomed') || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
            // Also keeps the browser from going back a page.
            event.preventDefault();
            const wheel = gesture.wheel, now = performance.now();
            // The gesture ends when the wheel has been quiet for a moment, momentum included.
            if (now > wheel.until) { wheel.total = 0; wheel.used = false; }
            wheel.until = now + 220;
            if (wheel.used) return;
            wheel.total += event.deltaX;
            if (Math.abs(wheel.total) < 50) return;
            wheel.used = true;
            swipeByWheel(wheel.total > 0 ? 'next' : 'prev');
        }
        element.addEventListener('wheel', onWheel, { passive: false });
        return () => element.removeEventListener('wheel', onWheel);
    }, [canSwipe]);

    // Zooms around a point of the screen (the fingers or the tap), or around the centre for the buttons.
    function changeZoom(value: number, focus?: { x: number; y: number }) {
        const next = Math.min(maxZoom, Math.max(1, value));
        const element = viewport.current;
        if (element && element.scrollWidth && element.scrollHeight) {
            const rect = element.getBoundingClientRect();
            const fx = focus ? focus.x - rect.left : element.clientWidth / 2;
            const fy = focus ? focus.y - rect.top : element.clientHeight / 2;
            // The detail under the focus stays under it after zooming.
            const px = (element.scrollLeft + fx) / element.scrollWidth, py = (element.scrollTop + fy) / element.scrollHeight;
            const width = element.clientWidth * next, height = element.clientHeight * next;
            centre.current = { x: (px * width - fx + element.clientWidth / 2) / width, y: (py * height - fy + element.clientHeight / 2) / height };
        }
        setZoom(next);
    }

    // Two fingers zoom the photo; a double tap zooms in on a detail and back out.
    const touches = useRef(new Map<number, { x: number; y: number }>());
    const pinch = useRef<{ distance: number; zoom: number } | null>(null);
    const tap = useRef<{ x: number; y: number; at: number; moved: boolean } | null>(null);
    const lastTap = useRef<{ x: number; y: number; at: number } | null>(null);
    const lastPointer = useRef('mouse');
    const spread = () => {
        const [a, b] = [...touches.current.values()];
        return { distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, centre: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } };
    };

    function pointerDown(event: PointerEvent<HTMLDivElement>) {
        lastPointer.current = event.pointerType;
        if (event.pointerType === 'mouse') return;
        land();
        touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        if (touches.current.size === 2) {
            // A second finger turns the swipe into a pinch.
            if (swipe.current?.axis === 'x') slide(0, true);
            swipe.current = null;
            tap.current = null;
            pinch.current = { distance: spread().distance, zoom };
            return;
        }
        if (touches.current.size > 2) return;
        tap.current = { x: event.clientX, y: event.clientY, at: Date.now(), moved: false };
        if (zoom === 1 && onSwipe && event.isPrimary) {
            swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, dx: 0, vx: 0, t: event.timeStamp, lx: event.clientX };
        }
    }

    function pointerUp(event: PointerEvent<HTMLDivElement>, cancelled = false) {
        touches.current.delete(event.pointerId);
        if (pinch.current) {
            if (touches.current.size < 2) {
                pinch.current = null;
                // Almost back to the whole photo: snap to it.
                if (zoom < 1.1) changeZoom(1);
            }
            return;
        }
        const start = tap.current;
        tap.current = null;
        if (!cancelled && start && !start.moved && Date.now() - start.at < 300 && event.pointerType !== 'mouse') {
            const previous = lastTap.current;
            if (previous && Date.now() - previous.at < 320 && Math.hypot(previous.x - event.clientX, previous.y - event.clientY) < 30) {
                lastTap.current = null;
                swipe.current = null;
                changeZoom(zoom > 1 ? 1 : 2, { x: event.clientX, y: event.clientY });
                return;
            }
            lastTap.current = { x: event.clientX, y: event.clientY, at: Date.now() };
        }
        endSwipe(event, cancelled);
    }

    // Zoomed in, only the photo in the middle.
    const shownSlides = zoom === 1 ? slides : slides.filter(item => item.slot === 0);
    const placedOwn = zoom === 1 || ownSlot === 0 ? ownSlot : null;

    return (
        <div className="artwork-room-preview">
            <div className="artwork-photo-viewport" ref={viewport} tabIndex={zoom > 1 ? 0 : undefined} data-zoomed={zoom > 1 || undefined}
                onPointerDown={pointerDown}
                onPointerMove={event => {
                    if (touches.current.has(event.pointerId)) touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
                    if (tap.current && Math.hypot(event.clientX - tap.current.x, event.clientY - tap.current.y) > 10) tap.current.moved = true;
                    if (pinch.current && touches.current.size >= 2) {
                        const { distance, centre: focus } = spread();
                        changeZoom(pinch.current.zoom * distance / pinch.current.distance, focus);
                        return;
                    }
                    const finger = fingers.get(event.pointerId);
                    if (!swipe.current && finger && zoom === 1 && onSwipe && event.isPrimary && !touches.current.size) {
                        // The finger went down on the photo of the previous page.
                        swipe.current = { id: event.pointerId, x: finger.x, y: finger.y, axis: null, dx: 0, vx: 0, t: event.timeStamp, lx: event.clientX };
                    }
                    const start = swipe.current;
                    if (!start || start.id !== event.pointerId) return;
                    const dx = event.clientX - start.x, dy = event.clientY - start.y;
                    const elapsed = event.timeStamp - start.t;
                    if (elapsed > 0) start.vx = start.vx * .5 + (event.clientX - start.lx) / elapsed * .5;
                    start.t = event.timeStamp;
                    start.lx = event.clientX;
                    if (!start.axis) {
                        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
                        start.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
                        if (start.axis === 'y') { swipe.current = null; return; }
                        setHint(false);
                    }
                    start.dx = dx;
                    // The strip follows the finger; at the first or last work it resists.
                    slide(neighbours?.[dx < 0 ? 'next' : 'prev'] ? dx : dx * .25, false);
                }}
                onPointerUp={event => pointerUp(event)}
                onPointerCancel={event => pointerUp(event, true)}
                onDoubleClick={event => { if (lastPointer.current === 'mouse') changeZoom(zoom > 1 ? 1 : 2, { x: event.clientX, y: event.clientY }); }}
                aria-label={zoom > 1 ? 'Foto ingrandita. Scorri per esplorare i dettagli.' : undefined}>
                <div className="artwork-photo-media" ref={media} data-nudge={hint || undefined}
                    style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
                    <div className="artwork-slide artwork-slide--own" data-off={placedOwn === null || undefined} aria-hidden={placedOwn !== 0 || undefined}
                        style={{ '--slot': placedOwn ?? 0 } as React.CSSProperties}>
                        {children}
                    </div>
                    {shownSlides.map(({ slot, work }) => <Slide key={work.href} work={work} slot={slot} />)}
                </div>
            </div>
            {hint && (
                <p className="artwork-swipe-hint" aria-hidden="true">
                    <ChevronLeft size={16} /> Scorri per cambiare opera <ChevronRight size={16} />
                </p>
            )}
            <div className="artwork-room-controls artwork-photo-controls">
                <ZoomControls value={zoom} onChange={changeZoom} />
                <button type="button" className="artwork-fullscreen-button" onClick={onFullscreen} aria-pressed={fullscreen}
                    aria-label={fullscreen ? 'Esci da schermo intero' : 'Guarda a schermo intero'} title={fullscreen ? 'Esci da schermo intero (Esc)' : 'Schermo intero'}>
                    {fullscreen ? <Minimize2 aria-hidden="true" size={18} /> : <Maximize2 aria-hidden="true" size={18} />}
                </button>
            </div>
        </div>
    );
}

function RoomPreview({ textureUrl, dimensions, title, settings, onSettingsChange }: {
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    settings: InteriorSettings;
    onSettingsChange: (settings: InteriorSettings) => void;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const roomRef = useRef<ArtworkRoom | null>(null);
    const drag = useRef<{ id: number; x: number; angle: number } | null>(null);
    const [status, setStatus] = useState<'loading' | 'fallback' | ArtworkRoom['backend']>('loading');
    // Phones start closer to the painting; the room is still one tap away with the zoom controls.
    const [zoom, setZoom] = useState(() => matchMedia('(max-width: 47.99rem)').matches ? 1.5 : 1);
    const [angle, setAngle] = useState<number>(interiorAngle.initial);
    const [initialSettings] = useState(settings);
    const initialZoom = useRef(zoom);
    const hint = useId();

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const controller = new AbortController();
        const { signal } = controller;

        const image = new window.Image();
        image.crossOrigin = 'anonymous';
        image.src = textureUrl;
        const showFallback = () => {
            if (signal.aborted) return;
            controller.abort();
            roomRef.current?.dispose();
            roomRef.current = null;
            setStatus('fallback');
        };

        void Promise.all([import('./artwork-room'), image.decode()]).then(async ([engine]) => {
            if (signal.aborted) return;
            const room = await engine.createArtworkRoom(canvas, image, dimensions, initialSettings, signal, showFallback);
            if (signal.aborted) {
                room.dispose();
                return;
            }
            roomRef.current = room;
            room.setZoom(initialZoom.current);
            setStatus(room.backend);
        }).catch(showFallback);

        return () => {
            controller.abort();
            roomRef.current?.dispose();
            roomRef.current = null;
        };
    }, [textureUrl, dimensions, initialSettings]);

    useEffect(() => {
        roomRef.current?.configure(settings);
    }, [settings]);

    function changeAngle(value: number) {
        const next = Math.max(-interiorAngle.max, Math.min(interiorAngle.max, Math.round(value)));
        roomRef.current?.setAngle(next);
        setAngle(next);
    }

    function startDrag(event: PointerEvent<HTMLCanvasElement>) {
        if (!roomRef.current || event.button !== 0 || !event.isPrimary) return;
        drag.current = { id: event.pointerId, x: event.clientX, angle };
        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function moveDrag(event: PointerEvent<HTMLCanvasElement>) {
        const start = drag.current;
        if (start?.id === event.pointerId) changeAngle(start.angle - (event.clientX - start.x) / 5);
    }

    const loading = status === 'loading';
    const ready = status === 'webgpu' || status === 'webgl2';
    return (
        <div className="artwork-room-preview artwork-scene">
            {status !== 'fallback' && <div className="artwork-scene-toolbar">
                <InteriorControls settings={settings} disabled={!ready} angle={angle}
                    onChange={onSettingsChange} onAngleChange={changeAngle} />
                <ZoomControls value={zoom} disabled={!ready} onChange={value => {
                    roomRef.current?.setZoom(value);
                    setZoom(value);
                }} />
            </div>}
            <div className="artwork-room-viewport" data-ready={ready} data-renderer={ready ? status : undefined}>
                {/* While the room compiles: the wall colour of the scene and an ink cylinder drawing itself, then the scene fades in. */}
                {loading && (
                    <div className="room-loading" role="status">
                        <svg viewBox="0 0 120 120" aria-hidden="true" focusable="false">
                            <path className="room-loading-body" d="M30 34 L30 88 A30 11 0 0 0 90 88 L90 34" pathLength={1} />
                            <ellipse className="room-loading-cap" cx="60" cy="34" rx="30" ry="11" pathLength={1} />
                        </svg>
                        <span>Preparo la stanza 3D…</span>
                    </div>
                )}
                {status === 'fallback' && <p className="artwork-room-loading" role="status">Vista 3D non disponibile. Seleziona Foto per vedere l’opera.</p>}
                <canvas
                    ref={canvasRef}
                    role="img"
                    aria-hidden={!ready}
                    aria-label={`«${title}» nell’interno «${interiorRooms[settings.room].name}»`}
                    aria-describedby={ready ? hint : undefined}
                    onPointerDown={startDrag}
                    onPointerMove={moveDrag}
                    onLostPointerCapture={() => { drag.current = null; }}
                />
            </div>
            {ready && <p className="artwork-room-scale" id={hint}>
                {dimensions ? formatArtworkMeasurements(dimensions) : 'Proporzioni indicative'}
                <span className="sr-only">. Trascina orizzontalmente per cambiare angolo.</span>
            </p>}
        </div>
    );
}

type Neighbour = {
    href: string;
    title: string;
    image?: { src: string; srcSet?: string; sizes: string; blur?: string };
    // The work's colours for the room around the photo, as CSS variables.
    tint?: Record<string, string>;
    // What the details panel says about it.
    facts?: ArtworkFacts;
} | null;
type Work = NonNullable<Neighbour>;

type StageNavigation = {
    prev: Neighbour; next: Neighbour; preload?: Neighbour[]; ahead?: Neighbour[]; behind?: Neighbour[];
    current?: Work; position: number; total: number; replace: boolean;
};

// The work `offset` steps away from the page's work, within the window the page brought.
function windowWork(navigation: StageNavigation, offset: number): Neighbour | undefined {
    if (offset === 0) return navigation.current;
    const side = offset > 0 ? navigation.ahead ?? [navigation.next] : navigation.behind ?? [navigation.prev];
    return side[Math.abs(offset) - 1] ?? undefined;
}

// Every work seen so far, by its place in the catalogue. Each page adds the window around its own work,
// so the strip goes on while the next page is still on its way.
function catalogueWith(previous: Map<number, Work>, navigation: StageNavigation | undefined) {
    const catalogue = new Map(previous);
    if (!navigation) return catalogue;
    for (let offset = -6; offset <= 6; offset++) {
        const work = windowWork(navigation, offset);
        if (work) catalogue.set(navigation.position + offset, work);
    }
    return catalogue;
}

// A plain click moves at once along the strip; a click with a modifier still opens the link as usual.
function followLink(event: React.MouseEvent<HTMLAnchorElement>, move: () => void) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    move();
}

// Preloads the photos and pages around the current work, so the carousel moves without waiting.
// Downloads live across artworks: moving on keeps the ones still in the window and cancels the rest.
const warming = new Map<string, HTMLImageElement>();
let fullscreenWanted = false;

function warmWindow(works: Neighbour[], prefetch: (href: string) => void) {
    const wanted = works.filter((work): work is Work => !!work?.image);
    const keep = new Set(wanted.map(work => work.image!.src));
    for (const [src, image] of warming) {
        if (keep.has(src)) continue;
        if (!image.complete) { image.src = ''; image.srcset = ''; }
        warming.delete(src);
    }
    const timers = wanted.map((work, index) => setTimeout(() => {
        prefetch(work.href);
        if (warming.has(work.image!.src)) return;
        const image = new window.Image();
        // The two adjacent works first, the rest at low priority a moment later.
        image.fetchPriority = index < 2 ? 'auto' : 'low';
        image.decoding = 'async';
        image.sizes = work.image!.sizes;
        if (work.image!.srcSet) image.srcset = work.image!.srcSet;
        image.src = work.image!.src;
        warming.set(work.image!.src, image);
    }, index < 2 ? 0 : 400 + index * 150));
    return () => timers.forEach(clearTimeout);
}

// The strip outlives its page: each new page rebuilds the stage, which picks up the strip where it was.
type StripState = { catalogue: Map<number, Work>; shown: Shown; requested: string[]; anchor?: string };
const strips = new Map<ArtworkScope, StripState>();
const mountedStrips = new Map<ArtworkScope, number>();

function resumeStrip(scope: ArtworkScope, navigation: StageNavigation | undefined): StripState {
    const state = stripFor(scope, navigation);
    // The details panel renders right after the stage: it must know the work on screen from its first frame.
    const away = state.shown.pos !== (navigation?.position ?? 0);
    primeArtworkFacts(scope, away ? state.catalogue.get(state.shown.pos)?.facts ?? null : null, state);
    return state;
}

function stripFor(scope: ArtworkScope, navigation: StageNavigation | undefined): StripState {
    const saved = strips.get(scope);
    const ownPos = navigation?.position ?? 0, ownHref = navigation?.current?.href;
    const catalogue = catalogueWith(saved?.catalogue ?? new Map(), navigation);
    const fresh: Shown = { pos: ownPos, motion: null, handoff: false };
    if (!saved || !ownHref) return { catalogue, shown: fresh, requested: [], anchor: ownHref };
    if (saved.anchor === ownHref) return { ...saved, catalogue };
    // The page the strip asked for: the work on screen stays, wherever the visitor has got to meanwhile.
    const index = saved.requested.indexOf(ownHref);
    if (index >= 0) {
        return { catalogue, anchor: ownHref, requested: saved.requested.slice(index + 1),
            shown: { pos: saved.shown.pos, motion: null, handoff: saved.shown.pos === ownPos && !!navigation?.current?.image } };
    }
    // Any other page (back button, a related work): its own work, from the preloaded photo while its own loads.
    return { catalogue, anchor: ownHref, requested: [], shown: { ...fresh, handoff: !!navigation?.current?.image } };
}

// The work on screen, by its place in the catalogue. `handoff`: it is the page's own work, but the page's photo
// is not ready to paint yet, so the preloaded one stays in the middle until it is.
type Shown = { pos: number; motion: Motion; handoff: boolean };

export default function ArtworkStage({ textureUrl, dimensions, title, paintingId, ratio, navigation, children }: {
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    paintingId: number;
    ratio?: number;
    navigation?: StageNavigation;
    children: ReactNode;
}) {
    const router = useRouter();
    const scope: ArtworkScope = navigation?.replace ? 'modal' : 'page';
    const ownPos = navigation?.position ?? 0;
    const ownHref = navigation?.current?.href;
    const [resumed] = useState(() => resumeStrip(scope, navigation));
    const [catalogue, setCatalogue] = useState(resumed.catalogue);
    const [catalogueOf, setCatalogueOf] = useState(navigation);
    const [shown, setShown] = useState<Shown>(resumed.shown);
    // Pages the strip asked for and still waiting for. Any other page arriving (back button, a related work) starts over there.
    const [requested, setRequested] = useState<string[]>(resumed.requested);
    const [anchor, setAnchor] = useState(ownHref);
    const [view, setView] = useState<'photo' | '3d' | 'wall'>('photo');
    // Back on this page's own address from elsewhere (the back button brings a kept page back): its own work again.
    const pathname = usePathname();
    const [seenPath, setSeenPath] = useState(pathname);
    if (seenPath !== pathname) {
        setSeenPath(pathname);
        if (pathname === ownHref && shown.pos !== ownPos) setShown({ pos: ownPos, motion: null, handoff: false });
    }
    if (catalogueOf !== navigation) {
        setCatalogueOf(navigation);
        setCatalogue(previous => catalogueWith(previous, navigation));
    }
    if (anchor !== ownHref) {
        // A new page arrived. The visitor may have moved on meanwhile: the strip stays where it is.
        setAnchor(ownHref);
        const index = ownHref ? requested.indexOf(ownHref) : -1;
        setRequested(index < 0 ? [] : requested.slice(index + 1));
        if (index >= 0) setShown(current => ({ ...current, handoff: current.pos === ownPos }));
        else {
            setShown({ pos: ownPos, motion: null, handoff: !!navigation?.current?.image });
            setView('photo');
        }
    }
    // Kept for the next page, which rebuilds this stage.
    useEffect(() => { strips.set(scope, { catalogue, shown, requested, anchor }); });
    useEffect(() => {
        mountedStrips.set(scope, (mountedStrips.get(scope) ?? 0) + 1);
        return () => {
            mountedStrips.set(scope, (mountedStrips.get(scope) ?? 1) - 1);
            // Closed, not replaced by the next page: the next opening starts afresh.
            setTimeout(() => { if (!mountedStrips.get(scope)) strips.delete(scope); }, 0);
        };
    }, [scope]);
    const [settings, setSettings] = useState(defaultInterior);
    const viewport = useId();
    const stageRef = useRef<HTMLDivElement>(null);
    const visualRef = useRef<HTMLDivElement>(null);
    // Full screen survives moving between artworks: the page itself goes full screen and the photo covers it.
    // On iPhone, where pages cannot go full screen, the photo covers the window.
    // Hydration always starts out of full screen: the flag is only set after a click in this window.
    const [fullscreen, setFullscreen] = useState(() => fullscreenWanted);

    useEffect(() => {
        return () => {
            // Leaving the artworks (closing the dialog or the page) ends full screen; the next artwork keeps it.
            setTimeout(() => {
                if (location.pathname.startsWith('/opera/') || !fullscreenWanted) return;
                fullscreenWanted = false;
                if (document.fullscreenElement) void document.exitFullscreen();
            }, 0);
        };
    }, []);

    useEffect(() => {
        function sync() {
            if (document.fullscreenElement) return;
            // The browser left full screen (Esc or its own control): the photo goes back into the dialog too.
            fullscreenWanted = false;
            setFullscreen(false);
        }
        document.addEventListener('fullscreenchange', sync);
        return () => document.removeEventListener('fullscreenchange', sync);
    }, []);

    // Without the browser's full screen, Esc leaves the window-filling photo without closing the dialog behind it.
    useEffect(() => {
        if (!fullscreen) return;
        function onKey(event: KeyboardEvent) {
            if (event.key !== 'Escape' || document.fullscreenElement) return;
            event.preventDefault();
            event.stopPropagation();
            fullscreenWanted = false;
            setFullscreen(false);
        }
        window.addEventListener('keydown', onKey, true);
        return () => window.removeEventListener('keydown', onKey, true);
    }, [fullscreen]);

    const toggleFullscreen = useCallback(() => {
        if (fullscreen) {
            fullscreenWanted = false;
            setFullscreen(false);
            if (document.fullscreenElement) void document.exitFullscreen();
            return;
        }
        fullscreenWanted = true;
        setFullscreen(true);
        if (document.fullscreenEnabled && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    }, [fullscreen]);

    // Everything under the full screen photo leaves the keyboard and screen readers' reach until it closes.
    useEffect(() => {
        const visual = visualRef.current;
        if (!fullscreen || !visual) return;
        const made: Element[] = [];
        for (let node: Element | null = visual; node && node !== document.body; node = node.parentElement) {
            for (const sibling of node.parentElement?.children ?? []) {
                if (sibling === node || sibling.hasAttribute('inert') || ['SCRIPT', 'STYLE', 'LINK'].includes(sibling.tagName)) continue;
                sibling.setAttribute('inert', '');
                made.push(sibling);
            }
        }
        return () => made.forEach(element => element.removeAttribute('inert'));
    }, [fullscreen]);

    useEffect(() => warmRoomWhenIdle(), []);

    const shownWork = catalogue.get(shown.pos);
    const away = shown.pos !== ownPos;

    // The details panel follows the work on screen, before the frame is painted.
    const factsOwner = resumed;
    useLayoutEffect(() => { showArtworkFacts(scope, away ? shownWork?.facts ?? null : null, factsOwner); }, [scope, away, shownWork, factsOwner]);
    useLayoutEffect(() => () => releaseArtworkFacts(scope, factsOwner), [scope, factsOwner]);

    // Preloads the photos and pages around the work on screen.
    useEffect(() => {
        if (!navigation) return;
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        if (connection?.saveData) return;
        let cancel: (() => void) | undefined;
        const around = [1, -1, 2, 3, -2].map(offset => catalogue.get(shown.pos + offset) ?? null);
        const timer = setTimeout(() => { cancel = warmWindow(around, href => router.prefetch(href)); }, 150);
        return () => { clearTimeout(timer); cancel?.(); };
    }, [navigation, router, shown.pos, catalogue]);

    const open = useCallback((href: string) => {
        setRequested(list => [...list, href]);
        startTransition(() => {
            if (navigation?.replace) router.replace(href, { scroll: false });
            else router.push(href);
        });
    }, [navigation?.replace, router]);

    // The page of the work on screen follows in the background, after a short pause (at once near the end of
    // what the strip knows). Its arrival changes nothing on screen.
    const targetHref = away ? shownWork?.href : undefined;
    const waitingFor = requested.at(-1);
    useEffect(() => {
        if (!targetHref || waitingFor === targetHref) return;
        const near = Math.abs(shown.pos - ownPos) >= 4;
        let timer: ReturnType<typeof setTimeout>;
        const later = (delay: number) => {
            timer = setTimeout(() => {
                // Not while a finger is on the screen or a swipe is still gliding, unless the strip is running out of works.
                if (gestureBusy() && !near) return later(120);
                open(targetHref);
            }, delay);
        };
        later(near ? 0 : 400);
        return () => clearTimeout(timer);
    }, [targetHref, waitingFor, shown.pos, ownPos, open]);

    // The page's own photo takes over from the preloaded one once it can paint, in the same frame.
    useEffect(() => {
        if (!shown.handoff) return;
        let done = false;
        const finish = () => {
            if (done) return;
            done = true;
            setShown(current => current.handoff ? { ...current, handoff: false } : current);
        };
        const image = stageRef.current?.querySelector<HTMLImageElement>('.artwork-slide--own img.artwork-image:not(.artwork-image--preview)');
        const fallback = setTimeout(finish, 8000);
        if (!image) void Promise.resolve().then(finish);
        else {
            const ready = () => image.decode().catch(() => undefined).then(finish);
            if (image.complete) void ready();
            else {
                image.addEventListener('load', ready, { once: true });
                image.addEventListener('error', finish, { once: true });
            }
        }
        return () => { done = true; clearTimeout(fallback); };
    }, [shown.handoff, anchor]);

    const go = useCallback((direction: 'prev' | 'next', landed = false) => {
        setShown(current => {
            const pos = current.pos + (direction === 'next' ? 1 : -1);
            if (!catalogue.has(pos)) return current;
            return { pos, handoff: false, motion: { from: direction, landed, n: (current.motion?.n ?? 0) + 1 } };
        });
        setView('photo');
    }, [catalogue]);

    const prevWork = catalogue.get(shown.pos - 1), nextWork = catalogue.get(shown.pos + 1);
    const hasPrev = !!prevWork, hasNext = !!nextWork;
    const neighbours = useMemo(() => ({ prev: hasPrev, next: hasNext }), [hasPrev, hasNext]);

    // The strip: the work on screen and the one on each side. The page's own photo keeps its place in it,
    // except while its preloaded copy is still standing in for it.
    let ownSlot: number | null = null;
    const slides: { slot: number; work: Work }[] = [];
    for (const slot of [-1, 0, 1]) {
        const pos = shown.pos + slot;
        if (pos === ownPos && !(slot === 0 && shown.handoff)) { ownSlot = slot; continue; }
        const work = catalogue.get(pos);
        if (work?.image) slides.push({ slot, work });
    }

    // ← and → move between artworks, unless the visitor is typing or another dialog is on top.
    useEffect(() => {
        if (!navigation) return;
        function onKey(event: KeyboardEvent) {
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            const target = event.target as HTMLElement | null;
            if (target?.closest('input, textarea, select, [contenteditable="true"], .artwork-photo-viewport[data-zoomed]')) return;
            const openDialog = document.querySelector('dialog[open]');
            if (navigation?.replace ? !openDialog?.contains(stageRef.current) : openDialog) return;
            event.preventDefault();
            go(event.key === 'ArrowLeft' ? 'prev' : 'next');
        }
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [navigation, go]);

    // The room takes the colours of the work on screen at once, not when its page arrives.
    const tint = away ? shownWork?.tint : undefined;

    return (
        <div className="artwork-stage-shell" data-interior={view !== 'photo'}
            style={ratio ? { '--artwork-ratio': ratio.toFixed(3) } as React.CSSProperties : undefined}>
            <div className="artwork-stage" ref={stageRef} style={tint as React.CSSProperties | undefined}>
                <div className="artwork-view-switch" role="group" aria-label="Visualizzazione dell’opera">
                    <button type="button" aria-pressed={view === 'photo'} aria-controls={viewport} onClick={() => setView('photo')}>
                        <ImageIcon aria-hidden="true" size={17} /> Foto
                    </button>
                    <button type="button" aria-pressed={view === '3d'} aria-controls={viewport} onClick={() => setView('3d')}
                        onPointerEnter={warmRoom} onPointerDown={warmRoom} onFocus={warmRoom} disabled={away}
                        data-umami-event="anteprima-3d" data-umami-event-opera={paintingId}>
                        <Box aria-hidden="true" size={17} /> Vista 3D
                    </button>
                    <button type="button" aria-pressed={view === 'wall'} aria-controls={viewport} onClick={() => setView('wall')} disabled={away}
                        data-umami-event="parete-apri" data-umami-event-opera={paintingId}>
                        <Frame aria-hidden="true" size={17} /> La tua parete
                    </button>
                </div>
                <div className="artwork-visual" id={viewport} ref={visualRef} data-fullscreen={fullscreen || undefined}>
                    {view === '3d' ? <RoomPreview textureUrl={textureUrl} dimensions={dimensions} title={title} settings={settings} onSettingsChange={setSettings} />
                        : view === 'wall' ? <WallTry key={paintingId} paintingSrc={textureUrl} title={title} paintingId={paintingId} dimensions={dimensions} />
                        : <PhotoPreview onSwipe={navigation ? go : undefined} neighbours={neighbours} fullscreen={fullscreen} onFullscreen={toggleFullscreen}
                            ownSlot={ownSlot} slides={slides} centreKey={shownWork?.href ?? String(shown.pos)} motion={shown.motion}>{children}</PhotoPreview>}
                    {view === 'photo' && navigation && (
                        <nav className="artwork-pager" aria-label="Opere vicine">
                            {prevWork && (
                                <Link href={prevWork.href} replace={navigation.replace} scroll={!navigation.replace} className="artwork-pager-link artwork-pager-link--prev"
                                    aria-label={`Opera precedente: ${prevWork.title}`} title={prevWork.title} onClick={event => followLink(event, () => go('prev'))}>
                                    <ChevronLeft aria-hidden="true" size={22} />
                                </Link>
                            )}
                            {nextWork && (
                                <Link href={nextWork.href} replace={navigation.replace} scroll={!navigation.replace} className="artwork-pager-link artwork-pager-link--next"
                                    aria-label={`Opera successiva: ${nextWork.title}`} title={nextWork.title} onClick={event => followLink(event, () => go('next'))}>
                                    <ChevronRight aria-hidden="true" size={22} />
                                </Link>
                            )}
                            <span className="artwork-pager-count">
                                <ChevronLeft aria-hidden="true" size={14} data-off={!prevWork || undefined} />
                                {shown.pos} di {navigation.total}
                                <ChevronRight aria-hidden="true" size={14} data-off={!nextWork || undefined} />
                            </span>
                        </nav>
                    )}
                </div>
            </div>
        </div>
    );
}
