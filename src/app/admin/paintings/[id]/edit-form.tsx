'use client';

import { stageAdminFile } from '@/lib/admin-upload-client';
import { updatePainting } from '../actions';
import { paintingDisplayTitle, paintingSearchTitle } from '@/lib/painting-title';
import { generatePaintingMetadata } from '@/app/admin/actions/seo-ai';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { toast } from 'sonner';
import { ExternalLink } from 'lucide-react';
import { paintingPath } from '@/lib/public-paths';

import { SeoFields, type SeoValues } from '@/components/admin/SeoFields';
import ArtworkDetailsFields from '@/components/admin/ArtworkDetailsFields';
import PriceModeField from '@/components/admin/PriceModeField';

interface Painting {
    id: number;
    title: string | null;
    description: string | null;
    price: number | null;
    priceMode: string | null;
    width: number | null;
    height: number | null;
    imageUrl: string;
    sold: boolean | null;
    acquisitionStatus: string | null;
    year: number | null;
    medium: string | null;
    support: string | null;
    seoTitle: string | null;
    seoDescription: string | null;
    seoAltText: string | null;
    externalLink: string | null;
    slug?: string | null;
}

export default function EditForm({ painting }: { painting: Painting }) {
    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState(painting.imageUrl);
    const [title, setTitle] = useState(painting.title || '');
    const [description, setDescription] = useState(painting.description || '');
    const [seo, setSeo] = useState<SeoValues>({
        title: painting.seoTitle || '', h1: '', subtitle: '',
        description: painting.seoDescription || '', altText: painting.seoAltText || '',
    });
    const [generating, setGenerating] = useState(false);
    const router = useRouter();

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
            await updatePainting(form);
            // The saved artwork is one tap away, to check it on the site at once.
            toast.success('Opera aggiornata.', {
                duration: 10000,
                action: { label: 'Vedi sul sito', onClick: () => window.open(paintingPath(painting), '_blank', 'noopener') },
            });
            router.push('/admin/paintings');
        } catch {
            toast.error('Salvataggio non riuscito. Controlla i dati e l’immagine.');
            setUploading(false);
        }
    }

    function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
        const file = event.target.files?.[0];
        setPreview(file ? URL.createObjectURL(file) : painting.imageUrl);
    }

    return (
        <form onSubmit={onSubmit} className="space-y-8 w-full max-w-full overflow-hidden">
            <input type="hidden" name="id" value={painting.id} />
            <a href={paintingPath(painting)} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                <ExternalLink aria-hidden="true" className="w-4 h-4" /> Vedi l’opera sul sito
            </a>
            {/* Keep existing URL if no new file uploaded */}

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
                        placeholder={`Sul sito: «${paintingDisplayTitle(painting)}»`}
                        className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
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
                        placeholder="Due o tre righe sul quadro"
                        value={description}
                        onChange={event => setDescription(event.target.value)}
                        className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
                    />
                </div>

                <PriceModeField value={painting.priceMode} />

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
                            defaultValue={painting.price ?? ''}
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
                            defaultValue={painting.width ?? ''}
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
                            defaultValue={painting.height ?? ''}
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
                        defaultValue={painting.externalLink || ''}
                        className="block w-full rounded-lg border-gray-300 dark:border-neutral-700 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 sm:text-sm dark:bg-neutral-800 dark:text-white py-3 px-4 transition-colors"
                        placeholder="https://..."
                    />
                </div>

                <div>
                    <label htmlFor="image" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Sostituisci Immagine
                    </label>
                    <input
                        type="file"
                        name="image"
                        id="image"
                        accept="image/*"
                        onChange={handleImageChange}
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
                </div>

                {/* Image Preview */}
                <div className="mt-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        Immagine Corrente
                    </label>
                    <div className="relative h-64 w-full sm:w-1/2 rounded-lg overflow-hidden border border-gray-200 dark:border-neutral-700 bg-gray-50 dark:bg-neutral-800">
                        <Image
                            src={preview}
                            alt={paintingDisplayTitle(painting)}
                            fill
                            className="object-contain"
                        />
                    </div>
                </div>

                <div className="flex justify-end pt-2">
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
                                Analisi in corso…
                            </>
                        ) : 'Genera descrizione e SEO'}
                    </button>
                </div>

                <ArtworkDetailsFields painting={painting} />

                <SeoFields
                    value={seo}
                    onChange={setSeo}
                    titlePlaceholder={`Se vuoto: «${paintingSearchTitle(painting)}»`}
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
                    ) : 'Aggiorna Quadro'}
                </button>
            </div>
        </form>
    );
}
