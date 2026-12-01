import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { artworkStatus, artworkStatusLabels } from '@/lib/painting-commerce';
import { galleryImageSizes, type GalleryPainting } from '@/lib/gallery-page';

export default function PaintingCard({ painting, eager = false }: { painting: GalleryPainting; eager?: boolean }) {
    const title = paintingDisplayTitle(painting);
    const status = artworkStatus(painting);

    return (
        <Link href={paintingPath(painting)} scroll={false} className="gallery-card">
            <div className="gallery-card-image" style={{ aspectRatio: painting.imageSize
                ? painting.imageSize.width / painting.imageSize.height
                : undefined }}>
                <Image
                    src={painting.imageUrl}
                    alt={painting.seoAltText || title}
                    fill
                    className="object-contain"
                    sizes={galleryImageSizes}
                    loading={eager ? 'eager' : undefined}
                    fetchPriority={eager ? 'high' : undefined}
                />
            </div>
            <div className="gallery-card-caption">
                <div>
                    <h2 className="gallery-card-title">{title}</h2>
                    {status !== 'unconfirmed' && <p className="gallery-card-status">{artworkStatusLabels[status]}</p>}
                </div>
                <ArrowUpRight aria-hidden="true" size={19} />
            </div>
        </Link>
    );
}
