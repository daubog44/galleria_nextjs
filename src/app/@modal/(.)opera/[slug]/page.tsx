import { getPainting } from '@/app/actions';
import { notFound } from 'next/navigation';
import Modal from '@/components/Modal';
import PaintingDetail from '@/components/PaintingDetail';

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const painting = await getPainting(slug);
    if (!painting) notFound();
    return (
        <Modal>
            <PaintingDetail painting={painting} isModal />
        </Modal>
    );
}
