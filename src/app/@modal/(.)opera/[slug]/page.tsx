import { notFound } from 'next/navigation';
import Modal from '@/components/Modal';
import PaintingDetail from '@/components/PaintingDetail';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { getPublicPainting, paintingMetadata } from '@/lib/painting-seo';
import { db } from '@/db';
import { paintings } from '@/db/schema';

export const generateMetadata = paintingMetadata;

// Prerender every artwork dialog, so opening one from the gallery is served from the CDN.
export async function generateStaticParams() {
    const allPaintings = await db.select({ slug: paintings.slug, id: paintings.id }).from(paintings);
    return allPaintings.map(painting => ({ slug: painting.slug || String(painting.id) }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const painting = await getPublicPainting(slug);
    if (!painting) notFound();
    return (
        <Modal key={painting.id} label={paintingDisplayTitle(painting)} kind="artwork">
            <PaintingDetail painting={painting} isModal />
        </Modal>
    );
}
