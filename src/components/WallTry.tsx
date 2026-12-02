'use client';

import { Camera, Download, RefreshCw } from 'lucide-react';
import { useEffect, useId, useRef, useState, type PointerEvent } from 'react';

// "Sulla tua parete": the visitor's own wall photo, with the painting dragged and sized on top.
// The photo is read locally and never uploaded.
export default function WallTry({ paintingSrc, title, paintingId }: { paintingSrc: string; title: string; paintingId: number }) {
    const [photo, setPhoto] = useState<string | null>(null);
    const [position, setPosition] = useState({ x: 50, y: 42 });
    const [size, setSize] = useState(32);
    const [ratio, setRatio] = useState(1);
    const stage = useRef<HTMLDivElement>(null);
    const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);
    const input = useId();
    const sizeId = useId();

    useEffect(() => () => { if (photo) URL.revokeObjectURL(photo); }, [photo]);

    function choose(file?: File) {
        if (!file || !file.type.startsWith('image/')) return;
        setPhoto(URL.createObjectURL(file));
        setPosition({ x: 50, y: 42 });
    }

    function point(event: PointerEvent) {
        const rect = stage.current!.getBoundingClientRect();
        return { x: (event.clientX - rect.left) / rect.width * 100, y: (event.clientY - rect.top) / rect.height * 100 };
    }

    function start(event: PointerEvent<HTMLImageElement>) {
        const at = point(event);
        drag.current = { id: event.pointerId, dx: at.x - position.x, dy: at.y - position.y };
        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function move(event: PointerEvent<HTMLImageElement>) {
        if (drag.current?.id !== event.pointerId) return;
        const at = point(event);
        setPosition({ x: Math.min(100, Math.max(0, at.x - drag.current.dx)), y: Math.min(100, Math.max(0, at.y - drag.current.dy)) });
    }

    async function download() {
        const wall = stage.current?.querySelector<HTMLImageElement>('.wall-try-photo');
        const art = stage.current?.querySelector<HTMLImageElement>('.wall-try-painting');
        if (!wall || !art) return;
        const width = wall.naturalWidth, height = wall.naturalHeight;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) return;
        context.drawImage(wall, 0, 0, width, height);
        // Map the on-screen placement (relative to the displayed photo box) back to the photo's pixels.
        const box = wall.getBoundingClientRect();
        const scale = Math.min(box.width / width, box.height / height);
        const shownWidth = width * scale, shownHeight = height * scale;
        const offsetX = (box.width - shownWidth) / 2, offsetY = (box.height - shownHeight) / 2;
        const artWidth = box.width * size / 100;
        const artHeight = artWidth / ratio;
        const centreX = box.width * position.x / 100, centreY = box.height * position.y / 100;
        const left = (centreX - artWidth / 2 - offsetX) / scale, top = (centreY - artHeight / 2 - offsetY) / scale;
        context.shadowColor = 'rgba(0,0,0,.35)';
        context.shadowBlur = 18 / scale * .5;
        context.shadowOffsetY = 8 / scale * .5;
        context.drawImage(art, left, top, artWidth / scale, artHeight / scale);
        const link = document.createElement('a');
        link.download = `${title.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}-sulla-mia-parete.jpg`;
        link.href = canvas.toDataURL('image/jpeg', .9);
        link.click();
    }

    if (!photo) {
        return (
            <div className="wall-try wall-try--empty">
                <label htmlFor={input} className="gallery-primary-link">
                    <Camera aria-hidden="true" size={18} /> Scegli o scatta una foto della tua parete
                </label>
                <input id={input} type="file" accept="image/*" className="sr-only"
                    onChange={event => choose(event.currentTarget.files?.[0])} data-umami-event="prova-parete" data-umami-event-opera={paintingId} />
                <p>Vedi «{title}» a casa tua. La foto resta sul tuo dispositivo e non viene caricata.</p>
            </div>
        );
    }

    return (
        <div className="wall-try">
            <div className="wall-try-stage" ref={stage}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="wall-try-photo" src={photo} alt="La tua parete" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="wall-try-painting" src={paintingSrc} alt={`«${title}» sulla tua parete`} crossOrigin="anonymous" draggable={false}
                    onLoad={event => setRatio(event.currentTarget.naturalWidth / event.currentTarget.naturalHeight || 1)}
                    style={{ left: `${position.x}%`, top: `${position.y}%`, width: `${size}%` }}
                    onPointerDown={start} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }} />
            </div>
            <div className="wall-try-controls">
                <label htmlFor={sizeId}>Dimensione</label>
                <input id={sizeId} type="range" min={8} max={90} value={size} onChange={event => setSize(event.currentTarget.valueAsNumber)} />
                <button type="button" className="gallery-icon-button" aria-label="Scarica l’immagine" title="Scarica l’immagine" onClick={download}>
                    <Download aria-hidden="true" size={18} />
                </button>
                <label htmlFor={input} className="gallery-icon-button" aria-label="Cambia foto" title="Cambia foto">
                    <RefreshCw aria-hidden="true" size={18} />
                </label>
                <input id={input} type="file" accept="image/*" className="sr-only" onChange={event => choose(event.currentTarget.files?.[0])} />
            </div>
            <p className="wall-try-hint">Trascina il quadro dove vuoi. Le proporzioni sono indicative finché non conosci le misure dell’opera.</p>
        </div>
    );
}
