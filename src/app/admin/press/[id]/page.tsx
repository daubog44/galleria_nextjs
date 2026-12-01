import { eq, desc } from 'drizzle-orm';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { db } from '@/db';
import { paintings, pressEntries } from '@/db/schema';
import { paintingDisplayTitle } from '@/lib/painting-title';
import PressEditor from '../PressEditor';

export const dynamic = 'force-dynamic';

export default async function PressEditorPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const isNew = id === 'nuovo';
    if (!isNew && !z.uuid().safeParse(id).success) notFound();

    const [matches, artwork] = await Promise.all([
        isNew ? [] : db.select().from(pressEntries).where(eq(pressEntries.id, id)).limit(1),
        db.select({ id: paintings.id, title: paintings.title, seoTitle: paintings.seoTitle, slug: paintings.slug })
            .from(paintings).orderBy(desc(paintings.createdAt), desc(paintings.id)),
    ]);
    const entry = matches[0];
    if (!isNew && !entry) notFound();

    return (
        <div className="press-admin mx-auto max-w-4xl">
            <Link href="/admin/press" className="press-admin-link">
                <ArrowLeft aria-hidden="true" size={16} /> Rassegna stampa
            </Link>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">{entry ? 'Modifica articolo' : 'Nuovo articolo'}</h1>
            <PressEditor entry={entry} artwork={artwork.map(work => ({ id: work.id, title: paintingDisplayTitle(work) }))} />
        </div>
    );
}
