'use client';

import { useActionState } from 'react';
import { saveAppearance } from './actions';
import { accentChoices, frameChoices, type Appearance } from '@/lib/appearance';

const toggles: { key: keyof Appearance; label: string; hint: string; group: 'galleria' | 'home' }[] = [
    { key: 'wall', label: 'Parete di galleria', hint: 'Su desktop: intonaco, ombre da quadro appeso e cartellini da museo; la luce segue il mouse.', group: 'galleria' },
    { key: 'swatches', label: 'Strisce con i colori del quadro', hint: 'Sotto il titolo di ogni opera.', group: 'galleria' },
    { key: 'colourFilter', label: 'Cerca per colore', hint: 'Le chip Rossi, Blu… sopra la galleria.', group: 'galleria' },
    { key: 'heroShapes', label: 'Cilindri animati attorno al titolo', hint: 'Si disegnano a inchiostro e si riempiono di colore.', group: 'home' },
    { key: 'paintedTitle', label: 'Titolo dipinto', hint: 'Il titolo si riempie dei colori della prima opera.', group: 'home' },
    { key: 'promise', label: 'Riga «Opere originali, trattativa diretta»', hint: 'Sotto il titolo, con il link a Come acquistare.', group: 'home' },
    { key: 'quotes', label: 'Citazioni di Cézanne, Klee, Kandinskij', hint: 'In home, biografia e pagina acquista.', group: 'home' },
];

export default function AppearanceForm({ appearance }: { appearance: Appearance }) {
    const [state, action, pending] = useActionState(async (_: unknown, data: FormData) => saveAppearance(data), null);

    return (
        <form action={action} className="appearance-form">
            <fieldset>
                <legend>Colori e tema</legend>
                <div className="appearance-accents">
                    {(Object.keys(accentChoices) as Appearance['accent'][]).map(key => (
                        <label key={key} className="appearance-accent">
                            <input type="radio" name="accent" value={key} defaultChecked={appearance.accent === key} />
                            <span style={{ '--swatch': accentChoices[key].light } as React.CSSProperties} aria-hidden="true" />
                            {accentChoices[key].name}
                        </label>
                    ))}
                </div>
                <label className="appearance-select">Tema predefinito
                    <select name="theme" defaultValue={appearance.theme}>
                        <option value="system">Come il dispositivo del visitatore</option>
                        <option value="light">Chiaro</option>
                        <option value="dark">Scuro</option>
                    </select>
                </label>
            </fieldset>

            <fieldset>
                <legend>Galleria</legend>
                <label className="appearance-select">Colonne su schermi grandi
                    <select name="columns" defaultValue={appearance.columns}>
                        <option value={2}>2 colonne, opere più grandi</option>
                        <option value={3}>3 colonne</option>
                        <option value={4}>4 colonne, più opere a colpo d’occhio</option>
                    </select>
                </label>
                <label className="appearance-select">Cornici delle opere
                    <select name="frames" defaultValue={appearance.frames}>
                        {(Object.keys(frameChoices) as Appearance['frames'][]).map(key => <option key={key} value={key}>{frameChoices[key]}</option>)}
                    </select>
                </label>
                {toggles.filter(toggle => toggle.group === 'galleria').map(toggle => (
                    <label key={toggle.key} className="appearance-toggle">
                        <input type="checkbox" name={toggle.key} defaultChecked={Boolean(appearance[toggle.key])} />
                        <span><strong>{toggle.label}</strong><small>{toggle.hint}</small></span>
                    </label>
                ))}
            </fieldset>

            <fieldset>
                <legend>Home</legend>
                {toggles.filter(toggle => toggle.group === 'home').map(toggle => (
                    <label key={toggle.key} className="appearance-toggle">
                        <input type="checkbox" name={toggle.key} defaultChecked={Boolean(appearance[toggle.key])} />
                        <span><strong>{toggle.label}</strong><small>{toggle.hint}</small></span>
                    </label>
                ))}
            </fieldset>

            <fieldset>
                <legend>Movimento</legend>
                <label className="appearance-select">Animazioni
                    <select name="motion" defaultValue={appearance.motion}>
                        <option value="full">Complete</option>
                        <option value="reduced">Ridotte per tutti i visitatori</option>
                    </select>
                </label>
            </fieldset>

            <div className="appearance-save">
                <button type="submit" disabled={pending}>{pending ? 'Salvo…' : 'Salva aspetto'}</button>
                {state && <span role="status" data-ok={state.ok}>{state.message}</span>}
                <a href="/" target="_blank" rel="noopener noreferrer">Apri il sito in una nuova scheda</a>
            </div>
        </form>
    );
}
