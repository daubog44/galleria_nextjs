import Link from 'next/link';
import { desc } from 'drizzle-orm';
import { db } from '@/db';
import { paintings } from '@/db/schema';
import CatalogueRow from '@/components/admin/CatalogueRow';
import { requireAdminSession } from '@/lib/admin-session';
import { paintingDisplayTitle } from '@/lib/painting-title';
import FillSeoButton from '@/components/admin/FillSeoButton';
import AdminPaintingSearch from '@/components/admin/AdminPaintingSearch';
import { adminSearchText, searchPaintings } from '@/lib/painting-search';

export const dynamic = 'force-dynamic';

function missingCount(painting: typeof paintings.$inferSelect) {
    return [painting.width && painting.height, painting.year, painting.medium, painting.support, painting.acquisitionStatus || painting.sold].filter(value => !value).length;
}

export default async function CataloguePage({ searchParams }: { searchParams: Promise<{ cerca?: string }> }) {
    await requireAdminSession(['paintings', 'catalogo']);
    const rows = await db.select().from(paintings).orderBy(desc(paintings.createdAt));
    const query = (await searchParams).cerca?.trim().slice(0, 80) ?? '';
    // Without a search the works missing the most data come first; with one, the best matches do.
    const sorted = query ? searchPaintings(rows, query, adminSearchText) : [...rows].sort((a, b) => missingCount(b) - missingCount(a));
    const complete = rows.filter(painting => missingCount(painting) === 0).length;
    const withSizes = rows.filter(painting => painting.width && painting.height).length;
    const missingSeo = rows.filter(painting => !painting.seoTitle?.trim() || !painting.seoDescription?.trim() || !painting.seoAltText?.trim()).length;

    return (
        <div className="catalogue-page">
            <header className="catalogue-header">
                <h1>Completa il catalogo</h1>
                <p>Misure, anno, tecnica, stato e prezzo rendono ogni opera più facile da scegliere: compaiono nella scheda, nella vista 3D in scala reale e nell’etichetta «Disponibile». In cima trovi le opere a cui mancano più dati.</p>
                <dl>
                    <div><dt>Opere complete</dt><dd>{complete} di {rows.length}</dd></div>
                    <div><dt>Con le misure</dt><dd>{withSizes} di {rows.length}</dd></div>
                </dl>
                <progress value={complete} max={rows.length || 1} aria-label="Opere complete" />
                <FillSeoButton missing={missingSeo} />
                <p className="catalogue-note">Compila meta titolo, meta descrizione e testo alternativo dove mancano, senza toccare quelli esistenti. Descrizioni e testi alternativi li scrive Gemini guardando la foto: rileggili quando puoi.</p>
                <Link href="/admin/paintings" className="catalogue-back">Torna all’elenco dei quadri</Link>
            </header>
            <AdminPaintingSearch found={query ? sorted.length : undefined} />
            <datalist id="catalogue-media">
                {['olio', 'acrilico', 'tecnica mista', 'tempera', 'grafite', 'pastello'].map(value => <option key={value} value={value} />)}
            </datalist>
            <datalist id="catalogue-supports">
                {['tela', 'tavola', 'cartone telato', 'carta', 'legno', 'masonite'].map(value => <option key={value} value={value} />)}
            </datalist>
            <ul className="catalogue-list">
                {sorted.map(painting => (
                    <CatalogueRow key={painting.id} item={{
                        id: painting.id, title: paintingDisplayTitle(painting), imageUrl: painting.imageUrl,
                        width: painting.width, height: painting.height, year: painting.year, medium: painting.medium,
                        support: painting.support, sold: painting.sold, acquisitionStatus: painting.acquisitionStatus,
                        price: painting.price, priceMode: painting.priceMode,
                    }} />
                ))}
            </ul>
        </div>
    );
}
