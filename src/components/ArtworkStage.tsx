'use client';

import { Box, ChevronLeft, ChevronRight, Frame, Image as ImageIcon, Maximize2, Minimize2, Minus, Plus } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { defaultInterior, interiorAngle, interiorRooms, type Dimensions, type InteriorSettings } from '@/lib/interior-settings';
import { formatArtworkMeasurements } from '@/lib/painting-commerce';
import InteriorControls from './InteriorControls';
import WallTry from './WallTry';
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
            <button type="button" aria-label="Riduci zoom" disabled={disabled || value === 1} onClick={() => onChange(value - zoomStep)}>
                <Minus aria-hidden="true" size={18} />
            </button>
            <button type="button" aria-label={`Ripristina zoom da ${value * 100}% a 100%`} disabled={disabled} onClick={() => onChange(1)}>
                {value * 100}%
            </button>
            <button type="button" aria-label="Aumenta zoom" disabled={disabled || value === maxZoom} onClick={() => onChange(value + zoomStep)}>
                <Plus aria-hidden="true" size={18} />
            </button>
            <output className="sr-only" aria-live="polite">Zoom {value * 100}%</output>
        </div>
    );
}

const swipeHintKey = 'gallery-swipe-learned';

function PhotoPreview({ children, onSwipe, neighbours, fullscreen, onFullscreen }: {
    children: ReactNode;
    onSwipe?: (direction: 'prev' | 'next') => void;
    neighbours?: { prev: boolean; next: boolean };
    fullscreen: boolean;
    onFullscreen: () => void;
}) {
    const [zoom, setZoom] = useState(1);
    const viewport = useRef<HTMLDivElement>(null);
    const media = useRef<HTMLDivElement>(null);
    const centre = useRef({ x: .5, y: .5 });
    // A touch that moves sideways drags the photo; one that moves up or down scrolls the page.
    const swipe = useRef<{ id: number; x: number; y: number; axis: 'x' | 'y' | null; dx: number } | null>(null);
    // On touch screens a hint shows the swipe until the visitor has used it once.
    const [hint, setHint] = useState(false);

    useEffect(() => {
        if (!onSwipe || !neighbours || (!neighbours.prev && !neighbours.next) || !matchMedia('(pointer: coarse)').matches) return;
        try { if (localStorage.getItem(swipeHintKey)) return; } catch { /* storage blocked: still show the hint */ }
        setHint(true);
        const timer = setTimeout(() => setHint(false), 4500);
        return () => clearTimeout(timer);
    }, [onSwipe, neighbours]);

    function slide(offset: number, animate: boolean) {
        const element = media.current;
        if (!element) return;
        element.style.transition = animate ? 'translate .22s ease-out, opacity .22s ease-out' : 'none';
        element.style.translate = offset ? `${offset}px 0` : '';
        element.style.opacity = '';
    }

    function endSwipe(event: PointerEvent<HTMLDivElement>, cancelled = false) {
        const start = swipe.current;
        swipe.current = null;
        if (!start || start.id !== event.pointerId || start.axis !== 'x') return;
        const direction = start.dx < 0 ? 'next' : 'prev';
        // A clear sideways swipe towards an existing work moves there; anything else springs back.
        if (cancelled || zoom !== 1 || Math.abs(start.dx) < 60 || !neighbours?.[direction]) return slide(0, true);
        try { localStorage.setItem(swipeHintKey, '1'); } catch { /* the hint simply shows again */ }
        setHint(false);
        const element = media.current;
        if (element) {
            const width = element.parentElement?.clientWidth || 400;
            element.style.transition = 'translate .18s ease-in, opacity .18s ease-in';
            element.style.translate = `${direction === 'next' ? -width : width}px 0`;
            element.style.opacity = '0';
            // The next artwork replaces this one; if it does not (a slow network), the photo comes back.
            setTimeout(() => { if (media.current === element) slide(0, true); }, 1500);
        }
        onSwipe?.(direction);
    }

    useLayoutEffect(() => {
        const element = viewport.current;
        if (!element) return;
        element.scrollLeft = centre.current.x * element.scrollWidth - element.clientWidth / 2;
        element.scrollTop = centre.current.y * element.scrollHeight - element.clientHeight / 2;
    }, [zoom]);

    function changeZoom(value: number) {
        const element = viewport.current;
        if (element && element.scrollWidth && element.scrollHeight) {
            centre.current = {
                x: (element.scrollLeft + element.clientWidth / 2) / element.scrollWidth,
                y: (element.scrollTop + element.clientHeight / 2) / element.scrollHeight,
            };
        }
        setZoom(value);
    }

    return (
        <div className="artwork-room-preview">
            <div className="artwork-photo-viewport" ref={viewport} tabIndex={zoom > 1 ? 0 : undefined} data-zoomed={zoom > 1 || undefined}
                onPointerDown={event => {
                    if (zoom === 1 && onSwipe && event.pointerType !== 'mouse' && event.isPrimary) swipe.current = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, dx: 0 };
                }}
                onPointerMove={event => {
                    const start = swipe.current;
                    if (!start || start.id !== event.pointerId) return;
                    const dx = event.clientX - start.x, dy = event.clientY - start.y;
                    if (!start.axis) {
                        if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
                        start.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
                        if (start.axis === 'y') { swipe.current = null; return; }
                        setHint(false);
                    }
                    start.dx = dx;
                    // The photo follows the finger; at the first or last work it resists.
                    slide(neighbours?.[dx < 0 ? 'next' : 'prev'] ? dx : dx * .25, false);
                }}
                onPointerUp={event => endSwipe(event)}
                onPointerCancel={event => endSwipe(event, true)}
                aria-label={zoom > 1 ? 'Foto ingrandita. Scorri per esplorare i dettagli.' : undefined}>
                <div className="artwork-photo-media" ref={media} data-nudge={hint || undefined} style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
                    {children}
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

type Neighbour = { href: string; title: string; image?: { src: string; srcSet?: string; sizes: string } } | null;

// Preloads the photos and pages around the current work, so the carousel moves without waiting.
// Downloads live across artworks: moving on keeps the ones still in the window and cancels the rest.
const warming = new Map<string, HTMLImageElement>();
let fullscreenWanted = false;

function warmWindow(works: Neighbour[], prefetch: (href: string) => void) {
    const wanted = works.filter((work): work is NonNullable<Neighbour> => !!work?.image);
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

export default function ArtworkStage({ textureUrl, dimensions, title, paintingId, ratio, navigation, children }: {
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    paintingId: number;
    ratio?: number;
    navigation?: { prev: Neighbour; next: Neighbour; preload?: Neighbour[]; position: number; total: number; replace: boolean };
    children: ReactNode;
}) {
    const router = useRouter();
    const [view, setView] = useState<'photo' | '3d' | 'wall'>('photo');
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
                if (!fullscreenWanted || location.pathname.startsWith('/opera/')) return;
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

    useEffect(() => {
        if (!navigation) return;
        const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
        if (connection?.saveData) return;
        let cancel: (() => void) | undefined;
        // A short pause first: flicking through quickly should not start downloads at every stop.
        const timer = setTimeout(() => {
            cancel = warmWindow(navigation.preload ?? [navigation.next, navigation.prev], href => router.prefetch(href));
        }, 250);
        return () => { clearTimeout(timer); cancel?.(); };
    }, [navigation, router]);

    const go = useCallback((direction: 'prev' | 'next') => {
        const target = navigation?.[direction];
        if (!target) return;
        if (navigation.replace) router.replace(target.href, { scroll: false });
        else router.push(target.href);
    }, [navigation, router]);

    const hasPrev = !!navigation?.prev, hasNext = !!navigation?.next;
    const neighbours = useMemo(() => ({ prev: hasPrev, next: hasNext }), [hasPrev, hasNext]);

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

    return (
        <div className="artwork-stage-shell" data-interior={view !== 'photo'}
            style={ratio ? { '--artwork-ratio': ratio.toFixed(3) } as React.CSSProperties : undefined}>
            <div className="artwork-stage" ref={stageRef}>
                <div className="artwork-view-switch" role="group" aria-label="Visualizzazione dell’opera">
                    <button type="button" aria-pressed={view === 'photo'} aria-controls={viewport} onClick={() => setView('photo')}>
                        <ImageIcon aria-hidden="true" size={17} /> Foto
                    </button>
                    <button type="button" aria-pressed={view === '3d'} aria-controls={viewport} onClick={() => setView('3d')}
                        onPointerEnter={warmRoom} onPointerDown={warmRoom} onFocus={warmRoom}
                        data-umami-event="anteprima-3d" data-umami-event-opera={paintingId}>
                        <Box aria-hidden="true" size={17} /> Vista 3D
                    </button>
                    <button type="button" aria-pressed={view === 'wall'} aria-controls={viewport} onClick={() => setView('wall')}
                        data-umami-event="parete-apri" data-umami-event-opera={paintingId}>
                        <Frame aria-hidden="true" size={17} /> La tua parete
                    </button>
                </div>
                <div className="artwork-visual" id={viewport} ref={visualRef} data-fullscreen={fullscreen || undefined}>
                    {view === '3d' ? <RoomPreview textureUrl={textureUrl} dimensions={dimensions} title={title} settings={settings} onSettingsChange={setSettings} />
                        : view === 'wall' ? <WallTry paintingSrc={textureUrl} title={title} paintingId={paintingId} />
                        : <PhotoPreview onSwipe={navigation ? go : undefined} neighbours={neighbours} fullscreen={fullscreen} onFullscreen={toggleFullscreen}>{children}</PhotoPreview>}
                    {view === 'photo' && navigation && (
                        <nav className="artwork-pager" aria-label="Opere vicine">
                            {navigation.prev && (
                                <Link href={navigation.prev.href} replace={navigation.replace} scroll={!navigation.replace} className="artwork-pager-link artwork-pager-link--prev"
                                    aria-label={`Opera precedente: ${navigation.prev.title}`} title={navigation.prev.title}>
                                    <ChevronLeft aria-hidden="true" size={22} />
                                </Link>
                            )}
                            {navigation.next && (
                                <Link href={navigation.next.href} replace={navigation.replace} scroll={!navigation.replace} className="artwork-pager-link artwork-pager-link--next"
                                    aria-label={`Opera successiva: ${navigation.next.title}`} title={navigation.next.title}>
                                    <ChevronRight aria-hidden="true" size={22} />
                                </Link>
                            )}
                            <span className="artwork-pager-count">
                                <ChevronLeft aria-hidden="true" size={14} data-off={!navigation.prev || undefined} />
                                {navigation.position} di {navigation.total}
                                <ChevronRight aria-hidden="true" size={14} data-off={!navigation.next || undefined} />
                            </span>
                        </nav>
                    )}
                </div>
            </div>
        </div>
    );
}
