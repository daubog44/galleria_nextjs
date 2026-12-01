import type { getPaintings } from '@/app/actions';

export type GalleryPainting = Pick<Awaited<ReturnType<typeof getPaintings>>['data'][number],
    'id' | 'title' | 'seoTitle' | 'seoAltText' | 'slug' | 'imageUrl' | 'imageSize' | 'sold' | 'acquisitionStatus'>;

export type GalleryPage = {
    data: GalleryPainting[];
    hasMore: boolean;
};

export const galleryImageSizes = '(max-width: 639px) 96vw, (max-width: 1023px) 47vw, (max-width: 1400px) 32vw, 440px';
export const galleryImageQuality = 65;

export function galleryPainting({ id, title, seoTitle, seoAltText, slug, imageUrl, imageSize, sold, acquisitionStatus }: GalleryPainting) {
    return { id, title, seoTitle, seoAltText, slug, imageUrl, imageSize, sold, acquisitionStatus };
}
