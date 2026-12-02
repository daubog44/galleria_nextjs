import { unstable_cache } from 'next/cache';
import { getPaintings } from '@/app/actions';

// Browse by shape: designers usually start from the wall they have, tall, wide or square.
export const artworkFormats = {
    verticali: { name: 'Verticali', ratio: '3 / 4' },
    orizzontali: { name: 'Orizzontali', ratio: '4 / 3' },
    quadrati: { name: 'Quadrati', ratio: '1 / 1' },
} as const;

export type ArtworkFormat = keyof typeof artworkFormats;
export const MIN_FORMAT_WORKS = 3;

type Sized = { width: number | null; height: number | null; imageSize?: { width: number; height: number } | null };

// The artist's measurements win; otherwise the photo's proportions stand in for them.
export function formatOf({ width, height, imageSize }: Sized): ArtworkFormat | null {
    const ratio = width && height ? width / height : imageSize ? imageSize.width / imageSize.height : null;
    if (!ratio) return null;
    if (ratio > 1.08) return 'orizzontali';
    if (ratio < .92) return 'verticali';
    return 'quadrati';
}

export const getFormatIndex = unstable_cache(
    async () => {
        const { data } = await getPaintings(1, 1000);
        return data.map(painting => ({ painting, format: formatOf(painting) }));
    },
    ['format-index'],
    { tags: ['paintings'] },
);

export type FormatOption = { format: ArtworkFormat; name: string; ratio: string; count: number };

export async function getFormatOptions(): Promise<FormatOption[]> {
    const index = await getFormatIndex().catch(() => []);
    const options = (Object.keys(artworkFormats) as ArtworkFormat[])
        .map(format => ({ format, ...artworkFormats[format], count: index.filter(entry => entry.format === format).length }))
        .filter(option => option.count >= MIN_FORMAT_WORKS);
    return options.length >= 2 ? options : [];
}
