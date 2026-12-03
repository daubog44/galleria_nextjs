import { score, terms } from '@/lib/search-terms';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { paintingDescription } from '@/lib/seo';

type Searchable = Parameters<typeof paintingDisplayTitle>[0] & Parameters<typeof paintingDescription>[0] & {
    medium?: string | null; support?: string | null; year?: number | string | null;
};

// The gallery's free-text search ("cilindri blu", "figura 2019"): every word must match, title matches rank first.
// `extra` adds text only the back office searches, such as the address or the SEO fields.
export function searchPaintings<T extends Searchable>(works: T[], query: string, extra?: (work: T) => (string | number | null | undefined)[]) {
    const words = terms(query.slice(0, 80));
    if (!words.length) return [];
    return works
        .map((work, index) => {
            const title = paintingDisplayTitle(work);
            const text = [title, paintingDescription(work), work.seoDescription, work.medium, work.support, work.year, ...(extra?.(work) ?? [])]
                .filter(value => value !== null && value !== undefined && value !== '').join(' ');
            const all = words.every(word => score(text, [word], title) > 0);
            return { work, index, points: all ? score(text, words, title) : 0 };
        })
        .filter(entry => entry.points > 0)
        .sort((a, b) => b.points - a.points || a.index - b.index)
        .map(entry => entry.work);
}

// Back office extras: the artwork number, its address and every SEO text.
export const adminSearchText = (work: { id: number; slug?: string | null; seoTitle?: string | null; seoAltText?: string | null }) =>
    [String(work.id), work.slug?.replace(/-/g, ' '), work.seoTitle, work.seoAltText];
