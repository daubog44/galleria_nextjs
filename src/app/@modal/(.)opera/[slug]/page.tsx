import { notFound } from 'next/navigation';
import Modal from '@/components/Modal';
import PaintingDetail from '@/components/PaintingDetail';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { getPublicPainting, paintingMetadata } from '@/lib/painting-seo';

export const generateMetadata = paintingMetadata;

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
