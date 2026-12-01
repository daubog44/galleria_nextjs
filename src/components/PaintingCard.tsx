import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { paintingPath } from '@/lib/public-paths';

interface Painting {
    id: number;
    title: string | null;
    imageUrl: string;
    price: number | null;
    sold: boolean;
    seoAltText: string | null;
    slug: string | null;
}

const priceFormat = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

export default function PaintingCard({ painting }: { painting: Painting }) {
    const price = painting.price !== null && Number.isFinite(painting.price) && painting.price >= 0
        ? priceFormat.format(painting.price) : 'Prezzo su richiesta';

    return (
        <Link href={paintingPath(painting)} scroll={false} className="gallery-card">
            <div className="gallery-card-image">
                <Image
                    src={painting.imageUrl}
                    alt={painting.seoAltText || painting.title || 'Dipinto di Gianmi'}
                    fill
                    className="object-contain"
                    sizes="(max-width: 639px) 92vw, (max-width: 1023px) 45vw, 30vw"
                />
            </div>
            <div className="flex items-start justify-between gap-4 pt-3">
                <div>
                    <h3 className="gallery-card-title">{painting.title || 'Senza titolo'}</h3>
                    <p className="gallery-card-status">{painting.sold ? 'Venduto' : price}</p>
                </div>
                <ArrowUpRight aria-hidden="true" size={20} className="mt-1 shrink-0" />
            </div>
        </Link>
    );
}
