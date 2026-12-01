import { getPainting } from '@/app/actions';
import { notFound } from 'next/navigation';
import Modal from '@/components/Modal';
import PaintingDetail from '@/components/PaintingDetail';
import { paintingDisplayTitle } from '@/lib/painting-title';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const painting = await getPainting(slug);
    if (!painting) notFound();
    return (
        <Modal label={paintingDisplayTitle(painting)} kind="artwork">
            <PaintingDetail painting={painting} isModal />
        </Modal>
    );
}
