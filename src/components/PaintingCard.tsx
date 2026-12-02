import Image from 'next/image';
import Link from 'next/link';
import { paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { artworkStatus, artworkStatusLabels } from '@/lib/painting-commerce';
import { galleryImageQuality, galleryImageSizes, type GalleryPainting } from '@/lib/gallery-page';
import { drawnFramePath } from '@/lib/drawn-frame';

export default function PaintingCard({ painting, eager = false, headingLevel = 'h2' }: {
    painting: GalleryPainting;
    eager?: boolean;
    headingLevel?: 'h2' | 'h3';
}) {
    const Heading = headingLevel;
    const title = paintingDisplayTitle(painting);
    const status = artworkStatus(painting);
    const alt = painting.seoAltText || title;

    return (
        <Link href={paintingPath(painting)} prefetch={false} scroll={false} className="gallery-card">
            <div className="gallery-card-image" style={{ aspectRatio: painting.imageSize
                ? painting.imageSize.width / painting.imageSize.height
                : undefined }}>
                <Image
                    src={painting.imageUrl}
                    overrideSrc={painting.imageUrl}
                    alt={alt}
                    fill
                    className="object-contain"
                    sizes={galleryImageSizes}
                    quality={galleryImageQuality}
                    loading={eager ? 'eager' : 'lazy'}
                    fetchPriority={eager ? 'high' : 'low'}
                    {...(painting.blur ? { placeholder: 'blur' as const, blurDataURL: painting.blur } : {})}
                />
                <svg className="drawn-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                    <path d={drawnFramePath(painting.id)} />
                </svg>
            </div>
            <div className="gallery-card-caption">
                <Heading className="gallery-card-title">{title}</Heading>
                {status !== 'unconfirmed' && <p className="gallery-card-status" data-status={status}>{artworkStatusLabels[status]}</p>}
                {painting.palette && painting.palette.length > 1 && (
                    <span className="gallery-card-palette" aria-hidden="true">
                        {painting.palette.map(color => <i key={color} style={{ background: color }} />)}
                    </span>
                )}
            </div>
        </Link>
    );
}
