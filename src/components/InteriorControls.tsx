'use client';

import { useId, type FormEvent } from 'react';
import { defaultInterior, interiorPalettes, interiorRooms, type Dimensions, type InteriorSettings } from '@/lib/interior-settings';

export default function InteriorControls({ settings, dimensions, disabled, onChange }: {
    settings: InteriorSettings;
    dimensions: Dimensions | null;
    disabled: boolean;
    onChange: (settings: InteriorSettings) => void;
}) {
    const id = useId();
    const palette = interiorPalettes[settings.palette];
    const colour = settings.wall || palette.wall;

    function applyMeasurements(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const width = Number(form.get('width'));
        const height = Number(form.get('height'));
        if (width >= 1 && width <= 300 && height >= 1 && height <= 300) {
            onChange({ ...settings, measurements: { width, height } });
        }
    }

    return (
        <section className="interior-options" aria-labelledby={id}>
            <div className="interior-heading">
                <h3 id={id}>Allestimento</h3>
                <button type="button" className="gallery-text-link" disabled={disabled || settings === defaultInterior}
                    onClick={() => onChange(defaultInterior)}>Ripristina</button>
            </div>
            <fieldset className="interior-fields" disabled={disabled} aria-label="Ambiente e colori">
                <div className="interior-field">
                    <label htmlFor={`${id}-room`}>Ambiente</label>
                    <select id={`${id}-room`} value={settings.room} onChange={event => onChange({ ...settings, room: event.target.value as InteriorSettings['room'] })}>
                        {Object.entries(interiorRooms).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
                    </select>
                </div>
                <div className="interior-field">
                    <label htmlFor={`${id}-palette`}>Palette</label>
                    <select id={`${id}-palette`} value={settings.palette} onChange={event => onChange({ ...settings, palette: event.target.value as InteriorSettings['palette'], wall: null })}>
                        {Object.entries(interiorPalettes).map(([key, option]) => <option key={key} value={key}>{option.name}</option>)}
                    </select>
                </div>
                <div className="interior-field">
                    <label htmlFor={`${id}-wall`}>Colore parete</label>
                    <span className="interior-colour-control">
                        <input id={`${id}-wall`} type="color" value={colour} onChange={event => onChange({ ...settings, wall: event.target.value })} />
                        <span aria-hidden="true">{colour.toUpperCase()}</span>
                    </span>
                </div>
            </fieldset>
            {!dimensions && (
                <details className="interior-measurements">
                    <summary>Misure per l’anteprima</summary>
                    <form onSubmit={applyMeasurements}>
                        <fieldset className="interior-fields" disabled={disabled} aria-label="Misure del quadro">
                            <label className="interior-field">
                                <span>Larghezza (cm)</span>
                                <input name="width" type="number" min={1} max={300} step="any"
                                    key={settings.measurements?.width || 'width'} defaultValue={settings.measurements?.width} required />
                            </label>
                            <label className="interior-field">
                                <span>Altezza (cm)</span>
                                <input name="height" type="number" min={1} max={300} step="any"
                                    key={settings.measurements?.height || 'height'} defaultValue={settings.measurements?.height} required />
                            </label>
                            <button type="submit" className="gallery-text-link">Applica misure</button>
                        </fieldset>
                    </form>
                </details>
            )}
        </section>
    );
}
