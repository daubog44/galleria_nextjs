import type { getPaintings } from '@/app/actions';
import { publicPaintingPrice } from '@/lib/painting-commerce';

export type GalleryPainting = Pick<Awaited<ReturnType<typeof getPaintings>>['data'][number],
    'id' | 'title' | 'seoTitle' | 'seoAltText' | 'slug' | 'imageUrl' | 'imageSize' | 'price' | 'sold'>;

export type GalleryPage = {
    data: GalleryPainting[];
    hasMore: boolean;
};

export const galleryImageSizes = '(max-width: 639px) 96vw, (max-width: 1023px) 47vw, (max-width: 1400px) 32vw, 440px';

export function galleryPainting({ id, title, seoTitle, seoAltText, slug, imageUrl, imageSize, price, sold }: GalleryPainting) {
    return { id, title, seoTitle, seoAltText, slug, imageUrl, imageSize, price: sold ? null : publicPaintingPrice(price), sold };
}
