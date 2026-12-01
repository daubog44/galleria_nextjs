'use client';

import { Box, Image as ImageIcon } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { createArtworkRoom } from './artwork-room';

type ArtworkRoom = ReturnType<typeof createArtworkRoom>;
type Dimensions = { width: number; height: number };
const initialAngle = 12;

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
                <p>{dimensions ? 'Misure di catalogo' : 'Dimensioni indicative'}</p>
            </div>
        </div>
    );
}

export default function ArtworkStage({
    textureUrl, dimensions, title, paintingId, children,
}: {
    textureUrl: string;
    dimensions: Dimensions | null;
    title: string;
    paintingId: number;
    children: ReactNode;
}) {
    const [roomActive, setRoomActive] = useState(false);
    const [unavailable, setUnavailable] = useState(false);

    function showPhoto() {
        setRoomActive(false);
        setUnavailable(false);
    }

    function showRoom() {
        setUnavailable(false);
        setRoomActive(true);
    }

    const showFallback = useCallback(() => {
        setRoomActive(false);
        setUnavailable(true);
    }, []);

    return (
        <div className="artwork-stage">
            <div className="artwork-view-switch" role="group" aria-label="Visualizzazione dell’opera">
                <button type="button" aria-pressed={!roomActive} onClick={showPhoto}>
                    <ImageIcon aria-hidden="true" size={17} /> Foto
                </button>
                <button
                    type="button"
                    aria-pressed={roomActive}
                    onClick={showRoom}
                    data-umami-event="anteprima-3d"
                    data-umami-event-opera={paintingId}
                >
                    <Box aria-hidden="true" size={17} /> In un interno 3D
                </button>
            </div>
            <div className="artwork-visual">
                {roomActive ? (
                    <RoomPreview textureUrl={textureUrl} dimensions={dimensions} title={title} onUnavailable={showFallback} />
                ) : children}
            </div>
            {unavailable && <p className="artwork-room-message" role="status">Anteprima 3D non disponibile. Puoi continuare a vedere la foto dell’opera.</p>}
        </div>
    );
}
