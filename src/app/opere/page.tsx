import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getPaintingIndex } from '@/app/actions';
import PublicPageHeading from '@/components/PublicPageHeading';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { paintingPath } from '@/lib/public-paths';
import { pageMetadata } from '@/lib/seo';

const description = 'Consulta per titolo il catalogo dei dipinti di Gianmario Ferrari, in arte Gianmi. Apri le schede delle opere della sua galleria online nel Lodigiano.';
const collator = new Intl.Collator('it', { sensitivity: 'base', numeric: true });

export const metadata = pageMetadata({
    path: '/opere',
    title: 'Catalogo dei dipinti di Gianmario Ferrari | Galleria Gianmi',
    description,
});

export default async function PaintingIndex() {
    const paintings = (await getPaintingIndex()).map(painting => ({
        title: paintingDisplayTitle(painting),
        href: paintingPath(painting),
    })).sort((a, b) => collator.compare(a.title, b.title) || collator.compare(a.href, b.href));
    const letters = Map.groupBy(paintings, ({ title }) => {
        const letter = title.normalize('NFD')[0]?.toUpperCase();
        return letter && /^[A-Z]$/.test(letter) ? letter : '#';
    });

    return (
        <div className="gallery-page min-h-screen">
            <div className="gallery-shell pb-20">
                <PublicPageHeading title="Catalogo dei dipinti di Gianmi" subtitle={description} />
                <div className="gallery-local-links">
                    <Link href="/#opere" className="gallery-text-link">Sfoglia la galleria <ArrowUpRight size={17} aria-hidden="true" /></Link>
                    <Link href="/acquista-quadri" className="gallery-text-link">Acquistare un quadro <ArrowUpRight size={17} aria-hidden="true" /></Link>
                </div>
                {letters.size > 0 ? (
                    <>
                        <nav aria-label="Indice per lettera" className="mt-4 flex flex-wrap gap-1">
                            {[...letters.keys()].map(letter => (
                                <a className="gallery-icon-button" key={letter} href={letter === '#' ? '#lettera-altro' : '#lettera-' + letter}>{letter}</a>
                            ))}
                        </nav>
                        <div id="indice-dipinti" className="mt-8 columns-1 gap-10 md:columns-2 xl:columns-3">
                            {[...letters].map(([letter, works]) => (
                                <section key={letter} className="mb-9 break-inside-avoid">
                                    <h2 className="gallery-rule scroll-mt-24 border-b pb-2 font-serif text-3xl" id={letter === '#' ? 'lettera-altro' : 'lettera-' + letter}>{letter === '#' ? 'Altri titoli' : letter}</h2>
                                    <ul role="list" className="mt-1">
                                        {works.map(({ title, href }) => (
                                            <li key={href}><Link href={href} prefetch={false} className="block py-2 leading-snug underline-offset-4 hover:text-[var(--gallery-accent)] hover:underline">{title}</Link></li>
                                        ))}
                                    </ul>
                                </section>
                            ))}
                        </div>
                    </>
                ) : <p className="gallery-muted mt-8">Nessun dipinto nel catalogo.</p>}
            </div>
        </div>
    );
}
