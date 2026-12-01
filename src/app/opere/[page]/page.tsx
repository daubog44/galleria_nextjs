import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { cache } from 'react';
import { getPaintingCount, getPaintings } from '@/app/actions';
import GalleryWall from '@/components/GalleryWall';
import PublicPageHeading from '@/components/PublicPageHeading';
import { galleryPainting } from '@/lib/gallery-page';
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
    const slug = (await params).page;
    const [{ page, data, hasMore }, total] = await Promise.all([getArchivePage(slug), getPaintingCount()]);
    const pages = Math.ceil(total / GALLERY_PAGE_SIZE);
    return (
        <div className="gallery-page min-h-screen">
            <div className="gallery-shell pb-20">
                <PublicPageHeading title="Le opere" subtitle={'Pagina ' + page} />
                <GalleryWall paintings={data.map(galleryPainting)} eager />
                <nav aria-label="Pagine della galleria" className="mt-10">
                    <ol role="list" className="flex flex-wrap gap-2">
                        {Array.from({ length: pages }, (_, index) => {
                            const number = index + 1;
                            return (
                                <li key={number}>
                                    {number === page
                                        ? <span className="gallery-icon-button font-bold underline" aria-current="page" aria-label={`Pagina ${number}`}>{number}</span>
                                        : <Link prefetch={false} className="gallery-icon-button" href={number === 1 ? '/' : '/opere/' + number}
                                            aria-label={`Pagina ${number}`}>{number}</Link>}
                                </li>
                            );
                        })}
                    </ol>
                    <div className="mt-3 flex flex-wrap justify-between gap-4">
                        <Link className="gallery-text-link" href={page === 2 ? '/' : '/opere/' + (page - 1)}>Pagina precedente</Link>
                        {hasMore && <Link className="gallery-text-link" href={'/opere/' + (page + 1)}>Pagina successiva</Link>}
                    </div>
                </nav>
            </div>
        </div>
    );
}
