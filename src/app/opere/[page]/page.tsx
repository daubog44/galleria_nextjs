import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import { getPaintings } from '@/app/actions';
import PaintingCard from '@/components/PaintingCard';
import PublicPageHeading from '@/components/PublicPageHeading';
import { GALLERY_PAGE_SIZE } from '@/lib/public-paths';
import { pageMetadata, SITE_NAME } from '@/lib/seo';

const getArchivePage = cache(async (value: string) => {
    const page = Number(value);
    if (!/^\d+$/.test(value) || !Number.isInteger(page) || page < 1 || page > 100_000) notFound();
    if (page === 1) permanentRedirect('/');
    if (String(page) !== value) permanentRedirect('/opere/' + page);
    const result = await getPaintings(page, GALLERY_PAGE_SIZE);
    if (result.error) throw new Error('Non è stato possibile caricare la galleria.');
    if (!result.data.length) notFound();
    return { page, ...result };
});

export async function generateMetadata({ params }: { params: Promise<{ page: string }> }) {
    const { page, data } = await getArchivePage((await params).page);
    return pageMetadata({
        path: '/opere/' + page,
        title: 'Opere di Gianmi · Pagina ' + page + ' | ' + SITE_NAME,
        description: 'Sfoglia la pagina ' + page + ' della galleria di Gianmario Ferrari, in arte Gianmi.',
        image: data[0].imageUrl,
    });
}

export default async function ArchivePage({ params }: { params: Promise<{ page: string }> }) {
    const { page, data, hasMore } = await getArchivePage((await params).page);
    return (
        <div className="gallery-page min-h-screen">
            <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
                <PublicPageHeading title="Le opere" subtitle={'Pagina ' + page} />
                <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                    {data.map(painting => <PaintingCard key={painting.id} painting={painting} />)}
                </div>
                <nav aria-label="Pagine della galleria" className="mt-10 flex flex-wrap justify-between gap-4">
                    <Link className="gallery-text-link" href={page === 2 ? '/' : '/opere/' + (page - 1)}>Pagina precedente</Link>
                    {hasMore && <Link className="gallery-text-link" href={'/opere/' + (page + 1)}>Pagina successiva</Link>}
                </nav>
            </div>
        </div>
    );
}
