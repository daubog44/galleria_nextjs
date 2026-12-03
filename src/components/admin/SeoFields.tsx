'use client';

import { stageAdminFile } from '@/lib/admin-upload-client';
import { useState, useEffect } from 'react';
import { generateSeoData } from '@/app/admin/actions/seo-ai';
import { Loader2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';

export type SeoValues = { title: string; h1: string; subtitle: string; description: string; altText: string };

type SeoSuggestion = Partial<SeoValues> & { seoTitle?: string; seoDescription?: string; seoAltText?: string };

interface SeoFieldsProps {
    titlePlaceholder?: string;
    initialTitle?: string | null;
    initialH1?: string | null;
    initialSubtitle?: string | null;
    initialDescription?: string | null;
    initialAltText?: string | null;
    contextText?: string;
    imageUrl?: string;
    value?: SeoValues;
    onChange?: (data: SeoValues) => void;
    showAltText?: boolean;
    hideSubtitle?: boolean;
    hideH1?: boolean;
    onGenerate?: (form: FormData) => Promise<SeoSuggestion>;
}

export function SeoFields({ titlePlaceholder, initialTitle, initialH1, initialSubtitle, initialDescription, initialAltText, contextText, imageUrl, value, onChange, onGenerate, showAltText, hideSubtitle = false, hideH1 = false }: SeoFieldsProps) {
    const [internal, setInternal] = useState<SeoValues>({
        title: initialTitle || '', h1: initialH1 || '', subtitle: initialSubtitle || '',
        description: initialDescription || '', altText: initialAltText || '',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [isOpen, setIsOpen] = useState(false);
    const fields = value ?? internal;
    const { title, h1, subtitle, description, altText } = fields;

    useEffect(() => {
        setInternal({ title: initialTitle || '', h1: initialH1 || '', subtitle: initialSubtitle || '',
            description: initialDescription || '', altText: initialAltText || '' });
    }, [initialTitle, initialH1, initialSubtitle, initialDescription, initialAltText]);

    function setFields(next: SeoValues) {
        if (!value) setInternal(next);
        onChange?.(next);
    }

    async function handleGenerate(event: React.MouseEvent<HTMLButtonElement>) {
        const formData = new FormData(event.currentTarget.form ?? undefined);
        setLoading(true);
        setError('');
        setIsOpen(true);
        try {
            if (onGenerate) await stageAdminFile(formData, 'image');
            const data: SeoSuggestion = onGenerate ? await onGenerate(formData) : await generateSeoData(contextText ?? '');
            setFields({
                title: data.seoTitle || data.title || title,
                h1: data.h1 || h1,
                subtitle: data.subtitle || subtitle,
                description: data.seoDescription || data.description || description,
                altText: data.seoAltText || data.altText || altText,
            });
        } catch {
            setError('Impossibile generare i dati SEO. Controlla i dati inseriti e riprova.');
        } finally {
            setLoading(false);
        }
    }

    function update(key: keyof SeoValues, fieldValue: string) {
        setFields({ ...fields, [key]: fieldValue });
    }

    return (
        <div className="border border-gray-200 dark:border-neutral-700 rounded-lg bg-gray-50 dark:bg-neutral-800/50 mt-6 overflow-hidden">
            <div className="flex items-center justify-between gap-3 p-4">
                <button type="button" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-2 text-left font-bold text-gray-900 dark:text-gray-100">
                    {isOpen ? <ChevronUp aria-hidden="true" size={20} /> : <ChevronDown aria-hidden="true" size={20} />}
                    Impostazioni SEO
                </button>
                {(onGenerate || contextText) && (
                    <button
                        type="button"
                        onClick={handleGenerate}
                        disabled={loading}
                        className="flex items-center px-3 py-1.5 text-sm font-medium text-white bg-purple-600 rounded-md hover:bg-purple-700 disabled:opacity-50"
                    >
                        {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
                        Genera con AI
                    </button>
                )}
            </div>

            <div hidden={!isOpen} className="space-y-4 border-t border-gray-200 px-4 pb-4 dark:border-neutral-700">
                <div className="pt-4">
                    {error && <p role="alert" className="text-red-500 text-sm mb-4">{error}</p>}

                    <div className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Meta Titolo <span className="text-xs font-normal text-gray-500">(Tab del browser / Google)</span>
                                </label>
                                <input
                                    type="text"
                                    name="seoTitle"
                                    value={title}
                                    onChange={(e) => update('title', e.target.value)}
                                    maxLength={60}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-600 rounded-md bg-white dark:bg-neutral-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    placeholder={titlePlaceholder || "Titolo per i risultati di ricerca"}
                                />
                                <p className={`mt-1 text-xs ${title.length > 60 ? 'text-red-500' : 'text-gray-500'}`} aria-live="polite">
                                    {title.length}/60 · {!title.length ? 'vuoto: il sito usa il titolo indicato sopra'
                                        : title.length > 60 ? 'troppo lungo: Google lo taglierà con «…»'
                                        : title.length < 30 ? 'breve: aggiungi «dipinto di Gianmario Ferrari»' : 'lunghezza giusta'}
                                </p>
                            </div>

                            {!hideH1 && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Titolo Visibile (H1) <span className="text-xs font-normal text-gray-500">(Intestazione pagina)</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="seoH1"
                                        value={h1}
                                        onChange={(e) => update('h1', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-600 rounded-md bg-white dark:bg-neutral-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                        placeholder="Titolo grande nella pagina"
                                    />
                                </div>
                            )}

                            {!hideSubtitle && (
                                <div className="md:col-span-2">
                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                        Sottotitolo <span className="text-xs font-normal text-gray-500">(Visibile sotto l&apos;H1)</span>
                                    </label>
                                    <input
                                        type="text"
                                        name="seoSubtitle"
                                        value={subtitle}
                                        onChange={(e) => update('subtitle', e.target.value)}
                                        className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-600 rounded-md bg-white dark:bg-neutral-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                        placeholder="Frase introduttiva o sottotitolo"
                                    />
                                </div>
                            )}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Meta Descrizione</label>
                            <textarea
                                name="seoDescription"
                                value={description}
                                onChange={(e) => update('description', e.target.value)}
                                maxLength={160}
                                rows={3}
                                className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-600 rounded-md bg-white dark:bg-neutral-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                placeholder="Descrizione per motori di ricerca"
                            />
                            <p className={`mt-1 text-xs ${description.length > 160 ? 'text-red-500' : 'text-gray-500'}`} aria-live="polite">
                                {description.length}/155 · {!description.length ? 'vuota: il sito usa la descrizione dell’opera'
                                    : description.length > 155 ? 'lunga: sul sito viene accorciata da sola a fine parola, nessun problema'
                                    : description.length < 70 ? 'breve: puoi aggiungere tecnica, colori o soggetto' : 'lunghezza giusta'}
                            </p>
                        </div>

                        {(showAltText ?? Boolean(imageUrl)) && (
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Testo Alternativo Immagine</label>
                                <input
                                    type="text"
                                    name="seoAltText"
                                    value={altText}
                                    onChange={(e) => update('altText', e.target.value)}
                                    className="w-full px-3 py-2 border border-gray-300 dark:border-neutral-600 rounded-md bg-white dark:bg-neutral-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                                    placeholder="Testo alternativo immagine"
                                />
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
