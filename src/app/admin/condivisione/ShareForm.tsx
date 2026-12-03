'use client';

import { useActionState, useState } from 'react';
import { createShareLink, type CreateShareState } from './actions';
import { shareScopes } from '@/lib/admin-share';

const field = 'block w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-base shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:border-neutral-600 dark:bg-neutral-900 dark:text-white';

export default function ShareForm() {
    const [state, action, pending] = useActionState<CreateShareState, FormData>(createShareLink, {});
    const [copied, setCopied] = useState(false);

    return (
        <div className="space-y-4">
            <form action={action} className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr_auto] sm:items-end">
                <div>
                    <label htmlFor="share-label" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Per chi è</label>
                    <input id="share-label" name="label" required maxLength={80} placeholder="Es. Gianmi, fotografo, grafica" className={field} />
                </div>
                <div>
                    <label htmlFor="share-scope" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Cosa può modificare</label>
                    <select id="share-scope" name="scope" defaultValue="paintings" className={field}>
                        {Object.entries(shareScopes).map(([scope, { label }]) => <option key={scope} value={scope}>{label}</option>)}
                    </select>
                </div>
                <div>
                    <label htmlFor="share-days" className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-300">Valido per</label>
                    <select id="share-days" name="days" defaultValue="7" className={field}>
                        <option value="1">1 giorno</option>
                        <option value="7">7 giorni</option>
                        <option value="30">30 giorni</option>
                        <option value="90">90 giorni</option>
                    </select>
                </div>
                <button type="submit" disabled={pending}
                    className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50">
                    {pending ? 'Creazione…' : 'Crea link'}
                </button>
            </form>
            {state.error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{state.error}</p>}
            {state.url && (
                <div className="rounded-lg border border-green-300 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/40" role="status">
                    <p className="text-sm font-medium text-green-900 dark:text-green-200">Link creato. Copialo ora: per sicurezza non verrà più mostrato.</p>
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input readOnly value={state.url} aria-label="Link segreto" onFocus={event => event.currentTarget.select()} className={`${field} font-mono`} />
                        <button type="button" onClick={() => navigator.clipboard.writeText(state.url!).then(() => setCopied(true))}
                            className="rounded-lg border border-green-700 px-4 py-2 text-sm font-medium text-green-900 dark:text-green-200">
                            {copied ? 'Copiato' : 'Copia'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
