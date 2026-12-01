'use client';

import { Box, Image as ImageIcon, Minus, Plus } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { defaultInterior, interiorRooms, paintingInRoom, roomImage, type Dimensions, type InteriorRoom, type InteriorSettings } from '@/lib/interior-settings';
import { formatArtworkMeasurements } from '@/lib/painting-commerce';
import InteriorControls from './InteriorControls';
import type { createArtworkRoom } from './artwork-room';

type ArtworkRoom = Awaited<ReturnType<typeof createArtworkRoom>>;
const maxAngle = 10;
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

function StillInterior({ textureUrl, dimensions, title, room }: {
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    room: InteriorRoom;
}) {
    const placement = paintingInRoom(room, dimensions, 1);
    return (
        <div className="artwork-interior-viewport">
            <div className="artwork-interior-photo">
                <Image src={roomImage(room)} alt="" fill unoptimized className="object-cover" />
                <div className="artwork-interior-work" style={{
                    width: `${placement.width / placement.roomWidth * 100}%`,
                    height: `${placement.height / placement.roomHeight * 100}%`,
                    top: `${placement.centre * 100}%`,
                    left: `${placement.x * 100}%`,
                }}>
                    <Image src={textureUrl} alt={`«${title}» in un interno simulato`} fill unoptimized className={dimensions ? 'object-fill' : 'object-contain'} />
                </div>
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
    const [zoom, setZoom] = useState(1);
    const [angle, setAngle] = useState(0);
    const [initialSettings] = useState(settings);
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
        const next = Math.max(-maxAngle, Math.min(maxAngle, Math.round(value)));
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
        if (start?.id === event.pointerId) changeAngle(start.angle - (event.clientX - start.x) / 8);
    }

    const loading = status === 'loading';
    const ready = status === 'webgpu' || status === 'webgl2';
    return (
        <div className="artwork-room-preview artwork-scene">
            <div className="artwork-scene-toolbar">
                <InteriorControls settings={settings} disabled={!ready} angle={angle} maxAngle={maxAngle}
                    onChange={onSettingsChange} onAngleChange={changeAngle} />
                <ZoomControls value={zoom} disabled={!ready} onChange={value => {
                    roomRef.current?.setZoom(value);
                    setZoom(value);
                }} />
            </div>
            <div className="artwork-room-viewport" data-ready={ready} data-renderer={ready ? status : undefined}>
                {loading && <p className="artwork-room-loading" role="status">Caricamento della vista 3D…</p>}
                {status === 'fallback' && <StillInterior textureUrl={textureUrl} dimensions={dimensions} title={title} room={settings.room} />}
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
            {!loading && <p className="artwork-room-scale" id={hint}>
                {status === 'fallback' && <span>Anteprima fissa · </span>}
                {dimensions ? formatArtworkMeasurements(dimensions) : 'Proporzioni indicative'}
                {ready && <span className="sr-only">. Trascina orizzontalmente per cambiare angolo.</span>}
            </p>}
        </div>
    );
}

export default function ArtworkStage({ textureUrl, dimensions, title, paintingId, children }: {
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    paintingId: number;
    children: ReactNode;
}) {
    const [view, setView] = useState<'photo' | '3d'>('photo');
    const [settings, setSettings] = useState(defaultInterior);
    const viewport = useId();

    return (
        <div className="artwork-stage-shell" data-interior={view === '3d'}>
            <div className="artwork-stage">
                <div className="artwork-view-switch" role="group" aria-label="Visualizzazione dell’opera">
                    <button type="button" aria-pressed={view === 'photo'} aria-controls={viewport} onClick={() => setView('photo')}>
                        <ImageIcon aria-hidden="true" size={17} /> Foto
                    </button>
                    <button type="button" aria-pressed={view === '3d'} aria-controls={viewport} onClick={() => setView('3d')}
                        data-umami-event="anteprima-3d" data-umami-event-opera={paintingId}>
                        <Box aria-hidden="true" size={17} /> Vista 3D
                    </button>
                </div>
                <div className="artwork-visual" id={viewport}>
                    {view === '3d' ? <RoomPreview textureUrl={textureUrl} dimensions={dimensions} title={title} settings={settings} onSettingsChange={setSettings} />
                        : <PhotoPreview>{children}</PhotoPreview>}
                </div>
            </div>
        </div>
    );
}
