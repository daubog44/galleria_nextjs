'use client';

import { Box, Frame, Image as ImageIcon, Minus, Plus } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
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

function PhotoPreview({ children }: { children: ReactNode }) {
    const [zoom, setZoom] = useState(1);
    const viewport = useRef<HTMLDivElement>(null);
    const centre = useRef({ x: .5, y: .5 });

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
            <div className="artwork-photo-viewport" ref={viewport} tabIndex={zoom > 1 ? 0 : undefined}
                aria-label={zoom > 1 ? 'Foto ingrandita. Scorri per esplorare i dettagli.' : undefined}>
                <div className="artwork-photo-media" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}>
                    {children}
                </div>
            </div>
            <div className="artwork-room-controls artwork-photo-controls">
                <ZoomControls value={zoom} onChange={changeZoom} />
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

export default function ArtworkStage({ textureUrl, dimensions, title, paintingId, ratio, children }: {
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    paintingId: number;
    ratio?: number;
    children: ReactNode;
}) {
    const [view, setView] = useState<'photo' | '3d' | 'wall'>('photo');
    const [settings, setSettings] = useState(defaultInterior);
    const viewport = useId();

    useEffect(() => warmRoomWhenIdle(), []);

    return (
        <div className="artwork-stage-shell" data-interior={view !== 'photo'}
            style={ratio ? { '--artwork-ratio': ratio.toFixed(3) } as React.CSSProperties : undefined}>
            <div className="artwork-stage">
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
                <div className="artwork-visual" id={viewport}>
                    {view === '3d' ? <RoomPreview textureUrl={textureUrl} dimensions={dimensions} title={title} settings={settings} onSettingsChange={setSettings} />
                        : view === 'wall' ? <WallTry paintingSrc={textureUrl} title={title} paintingId={paintingId} />
                        : <PhotoPreview>{children}</PhotoPreview>}
                </div>
            </div>
        </div>
    );
}
