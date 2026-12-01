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

export default function PaintingCard({ painting }: { painting: Painting }) {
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
                    sizes="auto, (max-width: 639px) 94vw, (max-width: 1023px) 46vw, (max-width: 1280px) 55vw, 720px"
                />
            </div>
            <div className="gallery-card-caption">
                <div>
                    <h3 className="gallery-card-title text-balance">{title}</h3>
                    {status && <p className="gallery-card-status">{status}</p>}
                </div>
                <ArrowUpRight aria-hidden="true" size={19} />
            </div>
        </Link>
    );
}
