import type { getPaintings } from '@/app/actions';

export type GalleryPainting = Pick<Awaited<ReturnType<typeof getPaintings>>['data'][number],
    'id' | 'title' | 'seoTitle' | 'seoAltText' | 'slug' | 'imageUrl' | 'imageSize' | 'sold' | 'acquisitionStatus'> & { palette?: string[]; blur?: string };

export type GalleryPage = {
    data: GalleryPainting[];
    hasMore: boolean;
};

export const galleryImageSizes = '(max-width: 639px) 96vw, (max-width: 1023px) 47vw, (max-width: 1400px) 32vw, 440px';
export const galleryImageQuality = 65;
export const artworkImageSizes = '(max-width: 767px) 100vw, (max-width: 1440px) 72vw, 1040px';

export function galleryPainting({ id, title, seoTitle, seoAltText, slug, imageUrl, imageSize, sold, acquisitionStatus, palette, blur }: GalleryPainting) {
    return { id, title, seoTitle, seoAltText, slug, imageUrl, imageSize, sold, acquisitionStatus, ...(palette ? { palette } : {}), ...(blur ? { blur } : {}) };
}
