'use client';

import { SlidersHorizontal } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { defaultInterior, interiorAngle, interiorPalettes, interiorRooms, type InteriorSettings } from '@/lib/interior-settings';

export default function InteriorControls({ settings, disabled, angle, onChange, onAngleChange }: {
    settings: InteriorSettings;
    disabled: boolean;
    angle: number;
    onChange: (settings: InteriorSettings) => void;
    onAngleChange: (angle: number) => void;
}) {
    const id = useId();
    const [open, setOpen] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const controls = useRef<HTMLDivElement>(null);
    const colour = settings.wall || interiorPalettes[settings.palette].wall;

    function choose(next: InteriorSettings) {
        onChange(next);
        if (window.matchMedia('(max-width: 48rem) and (pointer: coarse)').matches) {
            setOpen(false);
            trigger.current?.focus();
        }
    }

    useEffect(() => {
        if (!open) return;
        function closeOutside(event: PointerEvent) {
            if (event.target instanceof Node && !controls.current?.contains(event.target)) setOpen(false);
        }
        document.addEventListener('pointerdown', closeOutside);
        return () => document.removeEventListener('pointerdown', closeOutside);
    }, [open]);

    return (
        <div className="interior-control" ref={controls} onKeyDown={event => {
            if (event.key !== 'Escape' || !open) return;
            event.stopPropagation();
            setOpen(false);
            trigger.current?.focus();
        }}>
            <button type="button" className="interior-trigger" ref={trigger} aria-expanded={open && !disabled}
                aria-controls={id} disabled={disabled} onClick={() => setOpen(!open)}>
                <SlidersHorizontal aria-hidden="true" size={17} /> Allestimento
            </button>
            <div className="interior-options" id={id} hidden={!open || disabled}>
                <label className="interior-field">
                    <span>Ambiente</span>
                    <select aria-label="Ambiente" value={settings.room} onChange={event => choose({ ...settings, room: event.target.value as InteriorSettings['room'] })}>
                        {Object.entries(interiorRooms).map(([key, room]) => <option key={key} value={key}>{room.name}</option>)}
                    </select>
                </label>
                <fieldset className="interior-swatches">
                    <legend>Palette parete</legend>
                    <div className="interior-swatches-row">
                        {Object.entries(interiorPalettes).map(([key, option]) => (
                            <button key={key} type="button" aria-label={option.name} title={option.name}
                                aria-pressed={!settings.wall && settings.palette === key}
                                onClick={() => choose({ ...settings, palette: key as InteriorSettings['palette'], wall: null })}>
                                <span style={{ backgroundColor: option.wall }} />
                            </button>
                        ))}
                        <input type="color" aria-label="Colore parete personalizzato" title="Colore parete personalizzato"
                            value={colour} onChange={event => onChange({ ...settings, wall: event.target.value })} />
                    </div>
                </fieldset>
                <div className="interior-options-footer">
                    <label className="artwork-room-angle">
                        Angolo
                        <input type="range" aria-label="Angolazione in gradi" min={-interiorAngle.max} max={interiorAngle.max} value={angle}
                            onChange={event => onAngleChange(event.currentTarget.valueAsNumber)} />
                    </label>
                    <button type="button" className="gallery-text-link" disabled={settings === defaultInterior && angle === interiorAngle.initial}
                        onClick={() => { onChange(defaultInterior); onAngleChange(interiorAngle.initial); }}>Ripristina</button>
                </div>
            </div>
        </div>
    );
}
