import { ArrowUpRight, Pencil, Plus } from 'lucide-react';
import Link from 'next/link';
import { db } from '@/db';
import { pressEntries } from '@/db/schema';
import { pressOrder } from '@/lib/press-sources';

export const dynamic = 'force-dynamic';

export default async function PressAdmin({ searchParams }: { searchParams: Promise<{ salvato?: string }> }) {
    const [entries, params] = await Promise.all([db.select().from(pressEntries).orderBy(...pressOrder), searchParams]);

    return (
        <div className="press-admin mx-auto max-w-5xl">
            <header className="flex flex-wrap items-start justify-between gap-5">
                <div>
                    <h1 className="text-3xl font-semibold tracking-tight">Rassegna stampa</h1>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                        Gestisci i link agli articoli pubblicati su altri siti. Le bozze restano visibili nel pannello.
                    </p>
                </div>
                <Link href="/admin/press/nuovo" className="press-admin-primary">
                    <Plus aria-hidden="true" size={18} /> Nuovo articolo
                </Link>
            </header>
            <Link href="/stile#rassegna-stampa" className="press-admin-link mt-3">
                Vedi la rassegna pubblica <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
            {params.salvato === '1' && (
                <p role="status" className="mt-4 border-y border-neutral-300 py-3 text-sm dark:border-neutral-700">Articolo salvato.</p>
            )}
            {entries.length === 0 ? (
                <p className="mt-7 border-t border-neutral-300 py-5 text-sm dark:border-neutral-700">Aggiungi il primo articolo con «Nuovo articolo».</p>
            ) : (
                <ul role="list" className="mt-5 divide-y divide-neutral-200 border-y border-neutral-200 bg-white px-4 dark:divide-neutral-700 dark:border-neutral-700 dark:bg-neutral-800 md:px-6">
                    {entries.map(entry => (
                        <li key={entry.id} className="grid gap-1 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-6">
                            <div className="min-w-0">
                                <p className="break-words text-sm text-neutral-700 dark:text-neutral-300">{[entry.publication, entry.year].filter(Boolean).join(' · ')}</p>
                                <h2 className="mt-1 break-words text-lg font-semibold leading-snug">{entry.title}</h2>
                                <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">
                                    {entry.featured ? 'Pubblicato · In evidenza' : entry.published ? 'Pubblicato' : 'Bozza'}
                                </p>
                            </div>
                            <Link href={`/admin/press/${entry.id}`} aria-label={`Modifica ${entry.title}`} className="press-admin-link">
                                <Pencil aria-hidden="true" size={16} /> Modifica
                            </Link>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
