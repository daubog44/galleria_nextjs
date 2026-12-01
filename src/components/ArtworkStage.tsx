'use client';

import { Box, Image as ImageIcon, Minus, Plus, Sofa } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { createArtworkRoom } from './artwork-room';

type ArtworkRoom = ReturnType<typeof createArtworkRoom>;
type Dimensions = { width: number; height: number };
const initialAngle = 12;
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

function RoomPreview({
    textureUrl, dimensions, title, onUnavailable,
}: {
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    onUnavailable: () => void;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const roomRef = useRef<ArtworkRoom | null>(null);
    const [ready, setReady] = useState(false);
    const [zoom, setZoom] = useState(1);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        let disposed = false;

        const image = new window.Image();
        image.crossOrigin = 'anonymous';
        image.src = textureUrl;
        const onContextLost = (event: Event) => {
            event.preventDefault();
            onUnavailable();
        };
        canvas.addEventListener('webglcontextlost', onContextLost);

        void Promise.all([import('./artwork-room'), image.decode()]).then(([engine]) => {
            if (disposed) return;
            roomRef.current = engine.createArtworkRoom(canvas, image, dimensions, initialAngle);
            setReady(true);
        }).catch(() => {
            if (!disposed) onUnavailable();
        });

        return () => {
            disposed = true;
            canvas.removeEventListener('webglcontextlost', onContextLost);
            roomRef.current?.dispose();
            roomRef.current = null;
        };
    }, [textureUrl, dimensions, onUnavailable]);

    return (
        <div className="artwork-room-preview">
            <div className="artwork-room-viewport">
                <canvas
                    ref={canvasRef}
                    role="img"
                    aria-label={`Anteprima di «${title}» appeso alla parete sopra una madia`}
                />
                {!ready && <p className="artwork-room-loading" role="status">Caricamento dell’anteprima 3D…</p>}
            </div>
            <div className="artwork-room-controls">
                <label className="artwork-room-angle">
                    Angolazione
                    <input
                        type="range"
                        aria-label="Angolazione in gradi"
                        min={-28}
                        max={28}
                        defaultValue={initialAngle}
                        disabled={!ready}
                        onChange={event => roomRef.current?.setAngle(event.currentTarget.valueAsNumber)}
                    />
                </label>
                <ZoomControls value={zoom} disabled={!ready} onChange={value => {
                    roomRef.current?.setZoom(value);
                    setZoom(value);
                }} />
                <p className="artwork-room-scale">{dimensions
                    ? `Misure di catalogo · ${dimensions.width} × ${dimensions.height} cm`
                    : 'Dimensioni indicative'}</p>
            </div>
        </div>
    );
}

export default function ArtworkStage({
    imageUrl, textureUrl, dimensions, title, paintingId, children,
}: {
    imageUrl: string;
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    paintingId: number;
    children: ReactNode;
}) {
    const [view, setView] = useState<'photo' | 'interior' | '3d'>('photo');
    const [unavailable, setUnavailable] = useState(false);
    const scale = dimensions && dimensions.width <= 170 && dimensions.height <= 120 ? dimensions : null;

    function showView(next: typeof view) {
        setUnavailable(false);
        setView(next);
    }

    const showFallback = useCallback(() => {
        setView('photo');
        setUnavailable(true);
    }, []);

    return (
        <div className={view === 'interior' ? 'artwork-stage artwork-stage--interior' : 'artwork-stage'}>
            <div className="artwork-view-switch" role="group" aria-label="Visualizzazione dell’opera">
                <button type="button" aria-pressed={view === 'photo'} onClick={() => showView('photo')}>
                    <ImageIcon aria-hidden="true" size={17} /> Foto
                </button>
                <button type="button" aria-pressed={view === 'interior'} onClick={() => showView('interior')}>
                    <Sofa aria-hidden="true" size={17} /> Ambientata
                </button>
                <button
                    type="button"
                    aria-label="In un interno 3D"
                    aria-pressed={view === '3d'}
                    onClick={() => showView('3d')}
                    data-umami-event="anteprima-3d"
                    data-umami-event-opera={paintingId}
                >
                    <Box aria-hidden="true" size={17} /> Vista 3D
                </button>
            </div>
            <div className="artwork-visual">
                {view === '3d' ? (
                    <RoomPreview textureUrl={textureUrl} dimensions={dimensions} title={title} onUnavailable={showFallback} />
                ) : view === 'interior' ? (
                    <figure className="artwork-room-preview">
                        <div className="artwork-interior-viewport">
                            <div className="artwork-interior-photo">
                                <Image src="/studio-preview.webp" alt="" fill sizes="(max-width: 800px) 100vw, 65vw" className="object-contain" />
                                <div className="artwork-interior-work" style={scale ? {
                                    width: `${scale.width * .78 / 1.8}%`,
                                    height: `${scale.height * .78 / (1.8 * .75)}%`,
                                } : undefined}>
                                    <Image src={imageUrl} alt={`«${title}» in un interno simulato`} fill sizes="(max-width: 800px) 36vw, 30vw" className="object-contain" />
                                </div>
                            </div>
                        </div>
                        <figcaption className="artwork-room-controls artwork-interior-caption">
                            Interno simulato · {scale ? 'Proporzioni basate sulle misure di catalogo' : 'Proporzioni indicative'}
                        </figcaption>
                    </figure>
                ) : <PhotoPreview>{children}</PhotoPreview>}
            </div>
            {unavailable && <p className="artwork-room-message" role="status">Anteprima 3D non disponibile. Puoi continuare a vedere la foto dell’opera.</p>}
        </div>
    );
}
