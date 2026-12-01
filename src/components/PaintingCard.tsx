import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { formatPaintingPrice, publicPaintingPrice } from '@/lib/painting-commerce';

interface Painting {
    id: number;
    title: string | null;
    imageUrl: string;
    price: number | null;
    sold: boolean;
    seoAltText: string | null;
    seoTitle: string | null;
    slug: string | null;
    imageSize: { width: number; height: number } | null;
}

const imageSizes = '(max-width: 639px) 96vw, (max-width: 1023px) 47vw, (max-width: 1400px) 32vw, 440px';

export default function PaintingCard({ painting, eager = false }: { painting: Painting; eager?: boolean }) {
    const title = paintingDisplayTitle(painting);
    const price = publicPaintingPrice(painting.price);
    const status = painting.sold ? 'Venduto' : price === null ? null : formatPaintingPrice(price);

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
                    sizes={eager ? imageSizes : `auto, ${imageSizes}`}
                    loading={eager ? 'eager' : undefined}
                    fetchPriority={eager ? 'high' : undefined}
                />
            </div>
            <div className="gallery-card-caption">
                <div>
                    <h2 className="gallery-card-title">{title}</h2>
                    {status && <p className="gallery-card-status">{status}</p>}
                </div>
                <ArrowUpRight aria-hidden="true" size={19} />
            </div>
        </Link>
    );
}
