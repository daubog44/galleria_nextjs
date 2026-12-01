'use client';

import { useActionState, useState } from 'react';
import { savePressEntry } from './actions';

type PressFormValues = {
    title: string;
    publication: string;
    year: string;
    url: string;
    description: string;
    paintingId: string;
    published: boolean;
    featured: boolean;
};

export default function PressEditor({ entry, artwork }: {
    entry?: Omit<PressFormValues, 'year' | 'paintingId'> & { id: string; year: number | null; paintingId: number | null };
    artwork: { id: number; title: string }[];
}) {
    const [values, setValues] = useState<PressFormValues>({
        title: entry?.title || '', publication: entry?.publication || '', url: entry?.url || '',
        year: entry?.year?.toString() || '', description: entry?.description || '',
        paintingId: entry?.paintingId?.toString() || '', published: entry?.published ?? false, featured: entry?.featured ?? false,
    });
    const [error, submit, pending] = useActionState(savePressEntry, '');

    function update<Key extends keyof PressFormValues>(key: Key, value: PressFormValues[Key]) {
        setValues(current => ({ ...current, [key]: value }));
    }

    return (
        <form action={submit} className="mt-6">
            <input type="hidden" name="id" value={entry?.id ?? ''} />
            <fieldset disabled={pending} className="grid gap-5 border-y border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-800 md:p-6">
                <label className="press-admin-field">
                    Titolo dell’articolo
                    <input name="title" value={values.title} onChange={event => update('title', event.target.value)} maxLength={180} required />
                </label>
                <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                    <label className="press-admin-field">
                        Testata
                        <input name="publication" value={values.publication} onChange={event => update('publication', event.target.value)} maxLength={100} required />
                    </label>
                    <label className="press-admin-field">
                        Anno
                        <input type="number" name="year" value={values.year} onChange={event => update('year', event.target.value)} min={1000} max={9999} />
                    </label>
                </div>
                <label className="press-admin-field">
                    Link all’articolo
                    <input type="url" name="url" value={values.url} onChange={event => update('url', event.target.value)} maxLength={2048} placeholder="https://" required />
                </label>
                <label className="press-admin-field">
                    Breve descrizione
                    <textarea name="description" rows={3} value={values.description} onChange={event => update('description', event.target.value)} maxLength={440} required />
                </label>
                <label className="press-admin-field">
                    Opera di accompagnamento
                    <select name="paintingId" value={values.paintingId} onChange={event => update('paintingId', event.target.value)} className="w-full min-w-0">
                        <option value="">Nessuna opera</option>
                        {artwork.map(work => <option key={work.id} value={work.id}>{work.title}</option>)}
                    </select>
                    <span className="font-normal text-neutral-700 dark:text-neutral-300">Appare a fianco dell’articolo quando è in apertura.</span>
                </label>
                <div className="grid gap-1 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                    <label className="flex min-h-11 items-center gap-3">
                        <input name="published" type="checkbox" checked={values.published} onChange={event => update('published', event.target.checked)} />
                        <span>Pubblica sul sito</span>
                    </label>
                    <label className="flex min-h-11 items-center gap-3">
                        <input name="featured" type="checkbox" disabled={!values.published} checked={values.published && values.featured} onChange={event => update('featured', event.target.checked)} />
                        <span>Metti in evidenza</span>
                    </label>
                    <p className="text-sm text-neutral-700 dark:text-neutral-300">L’articolo in evidenza apre la rassegna e sostituisce quello precedente.</p>
                </div>
            </fieldset>
            {error && <p role="alert" className="mt-4 font-medium text-red-800 dark:text-red-200">{error}</p>}
            <button type="submit" className="press-admin-primary mt-5" disabled={pending}>
                {pending ? 'Salvataggio…' : 'Salva articolo'}
            </button>
        </form>
    );
}
