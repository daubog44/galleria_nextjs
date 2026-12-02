import { getArtworkPalette } from '@/lib/artwork-palette';
import { galleryPainting, type GalleryPainting } from '@/lib/gallery-page';

// Gallery cards carry their painting's colours, for the label swatches and the blurred loading preview.
export async function withPalettes(paintings: GalleryPainting[]) {
    const palettes = await Promise.all(paintings.map(painting => getArtworkPalette(painting.imageUrl).catch(() => null)));
    return paintings.map((painting, index) => galleryPainting({ ...painting, palette: palettes[index]?.colors, blur: palettes[index]?.blur }));
}
