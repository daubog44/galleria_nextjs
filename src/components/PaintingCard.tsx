import Image, { getImageProps } from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { artworkStatus, artworkStatusLabels } from '@/lib/painting-commerce';
import { galleryImageQuality, galleryImageSizes, type GalleryPainting } from '@/lib/gallery-page';

const emptyThumbnail = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

export default function PaintingCard({ painting, eager = false, deferThumbnail = false }: {
    painting: GalleryPainting;
    eager?: boolean;
    deferThumbnail?: boolean;
}) {
    const title = paintingDisplayTitle(painting);
    const status = artworkStatus(painting);
    const alt = painting.seoAltText || title;
    const thumbnail = {
        src: painting.imageUrl, alt, fill: true,
        className: 'object-contain', sizes: galleryImageSizes, quality: galleryImageQuality,
    };
    const deferred = deferThumbnail ? getImageProps({ ...thumbnail, loading: 'lazy', fetchPriority: 'low' }).props : null;

    return (
        <Link href={paintingPath(painting)} prefetch={false} scroll={false} className="gallery-card">
            <div className="gallery-card-image" style={{ aspectRatio: painting.imageSize
                ? painting.imageSize.width / painting.imageSize.height
                : undefined }}>
                {deferred ? (
                    <>
                        {/* Both images use Next.js' responsive optimization attributes. */}
                        {/* eslint-disable @next/next/no-img-element */}
                        <img {...deferred} alt={alt} src={emptyThumbnail} srcSet={undefined}
                            data-gallery-src={deferred.src} data-gallery-srcset={deferred.srcSet} className="object-contain gallery-deferred-image" />
                        <noscript><img {...deferred} alt={alt} /></noscript>
                        {/* eslint-enable @next/next/no-img-element */}
                    </>
                ) : <Image {...thumbnail} alt={alt} loading={eager ? 'eager' : undefined} fetchPriority={eager ? 'high' : 'low'} />}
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
