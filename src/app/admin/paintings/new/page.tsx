'use client';

import { stageAdminFile } from '@/lib/admin-upload-client';
import { createPainting } from '../actions';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { generatePaintingMetadata } from '@/app/admin/actions/seo-ai';
import { SeoFields, type SeoValues } from '@/components/admin/SeoFields';
import ArtworkDetailsFields from '@/components/admin/ArtworkDetailsFields';
import { useRouter } from 'next/navigation';
import PriceModeField from '@/components/admin/PriceModeField';

export default function NewPaintingPage() {
    const router = useRouter();
    const [uploading, setUploading] = useState(false);
    const [generating, setGenerating] = useState(false);
    const [preview, setPreview] = useState<string | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [seo, setSeo] = useState<SeoValues>({ title: '', h1: '', subtitle: '', description: '', altText: '' });

    useEffect(() => () => {
        if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview);
    }, [preview]);

    async function handleAiAutofill(event: React.MouseEvent<HTMLButtonElement>) {
        if (!event.currentTarget.form) return;
        const form = new FormData(event.currentTarget.form);
        setGenerating(true);
        const request = stageAdminFile(form, 'image').then(() => generatePaintingMetadata(form));
        toast.promise(request, {
            loading: 'Analisi dell’opera in corso…',
            success: 'Suggerimenti pronti nei campi vuoti.',
            error: 'Analisi non riuscita. Controlla l’immagine e riprova.',
        });
        try {
            const data = await request;
            setTitle(current => current || data.title);
            setDescription(current => current || data.description);
            setSeo(current => ({
                ...current,
                title: current.title || data.seoTitle,
                description: current.description || data.seoDescription,
                altText: current.altText || data.seoAltText,
            }));
        } catch {
            // The toast reports the failure and the form remains editable.
        } finally {
            setGenerating(false);
        }
    }

    async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (generating || uploading) return;
        const form = new FormData(event.currentTarget);
        setUploading(true);
        try {
            await stageAdminFile(form, 'image');
            const result = await createPainting(form);
            if (result.seoStatus === 'partial') toast.warning('Opera salvata. Restano campi SEO da completare.');
            else toast.success('Opera salvata.');
            router.push('/admin/paintings');
        } catch {
            toast.error('Salvataggio non riuscito. Controlla i dati e l’immagine.');
            setUploading(false);
        }
    }

    function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        setPreview(file ? URL.createObjectURL(file) : null);
    }

    return (
        <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
            <div className="bg-white dark:bg-neutral-900 shadow-xl rounded-2xl overflow-hidden border border-gray-100 dark:border-neutral-800">
                <div className="px-6 py-8 sm:p-10">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-8 text-center">Aggiungi Nuovo Quadro</h1>
                    <form onSubmit={onSubmit} className="space-y-8">
                        <div className="space-y-6">
                            <div>
                                <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Titolo
                                </label>
                                <input
                                    type="text"
                                    name="title"
                                    id="title"
                                    value={title}
                                    onChange={event => setTitle(event.target.value)}
                                    className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
                                    placeholder="Inserisci il titolo del quadro"
                                />
                            </div>

                            <div>
                                <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Nota sull’opera
                                </label>
                                <textarea
                                    id="description"
                                    name="description"
                                    rows={4}
                                    value={description}
                                    onChange={event => setDescription(event.target.value)}
                                    className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
                                    placeholder="Due o tre righe sul quadro"
                                />
                            </div>

                            <PriceModeField value={null} />

                            <div className="grid grid-cols-1 gap-y-6 gap-x-4 sm:grid-cols-3">
                                <div>
                                    <label htmlFor="price" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Prezzo (€)
                                    </label>
                                    <input
                                        type="number"
                                        name="price"
                                        id="price"
                                        step="0.01"
                                        min="0"
                                        className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
                                        placeholder="0.00"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="width" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Larghezza (cm)
                                    </label>
                                    <input
                                        type="number"
                                        name="width"
                                        id="width"
                                        inputMode="decimal"
                                        step="any"
                                        min="0"
                                        aria-describedby="artwork-size-hint"
                                        className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
                                        placeholder="0.0"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="height" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                        Altezza (cm)
                                    </label>
                                    <input
                                        type="number"
                                        name="height"
                                        id="height"
                                        inputMode="decimal"
                                        step="any"
                                        min="0"
                                        aria-describedby="artwork-size-hint"
                                        className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
                                        placeholder="0.0"
                                    />
                                </div>
                                <p id="artwork-size-hint" className="text-sm text-gray-700 dark:text-gray-300 sm:col-span-3">
                                    Inserisci entrambe le misure del quadro per mostrarlo in scala nella vista 3D.
                                </p>
                            </div>

                            <div>
                                <label htmlFor="externalLink" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Link Esterno (es. Etsy)
                                </label>
                                <input
                                    type="url"
                                    name="externalLink"
                                    id="externalLink"
                                    className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
                                    placeholder="https://..."
                                />
                            </div>

                            <div>
                                <label htmlFor="image" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                    Immagine
                                </label>
                                <input
                                    type="file"
                                    name="image"
                                    id="image"
                                    accept="image/*"
                                    onChange={handleFileChange}
                                    disabled={generating}
                                    className="block w-full text-sm text-gray-500 dark:text-gray-400
                                            file:mr-4 file:py-2.5 file:px-4
                                            file:rounded-lg file:border-0
                                            file:text-sm file:font-semibold
                                            file:bg-indigo-50 file:text-indigo-700
                                            hover:file:bg-indigo-100
                                            dark:file:bg-neutral-800 dark:file:text-indigo-400
                                            transition-colors cursor-pointer"
                                />

                                <div className="mt-2 flex justify-end">
                                    <button
                                        type="button"
                                        onClick={handleAiAutofill}
                                        disabled={generating || uploading || !preview}
                                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 transition-colors"
                                    >
                                        {generating ? (
                                            <>
                                                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-indigo-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                                </svg>
                                                <span>Analisi in corso…</span>
                                            </>
                                        ) : 'Genera descrizione e SEO'}
                                    </button>
                                </div>
                            </div>

                            <ArtworkDetailsFields />

                            <SeoFields
                                value={seo}
                                onChange={setSeo}
                                showAltText
                                hideH1
                                hideSubtitle
                            />
                        </div>

                        <div className="pt-4 flex justify-end">
                            <button
                                type="submit"
                                disabled={uploading || generating}
                                className="inline-flex justify-center py-3 px-6 border border-transparent shadow-sm text-base font-medium rounded-lg text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
                            >
                                {uploading ? (
                                    <span className="flex items-center">
                                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                        </svg>
                                        Caricamento...
                                    </span>
                                ) : 'Crea Quadro'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}
