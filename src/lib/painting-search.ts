import { score, terms } from '@/lib/search-terms';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { paintingDescription } from '@/lib/seo';
import { artworkMeasurements, artworkStatus } from '@/lib/painting-commerce';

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

// Quick filters of the back office lists, combined with the search.
type FilterablePainting = { width: number | null; height: number | null; sold?: boolean | null; acquisitionStatus?: string | null; year?: number | null; medium?: string | null };
export const adminFilters = {
    'senza-misure': { label: 'Senza misure', test: (work: FilterablePainting) => !artworkMeasurements(work.width, work.height) },
    'dati-mancanti': { label: 'Dati mancanti', test: (work: FilterablePainting) => !artworkMeasurements(work.width, work.height) || !work.year || !work.medium },
    'da-confermare': { label: 'Da confermare', test: (work: FilterablePainting) => artworkStatus(work) === 'unconfirmed' },
    disponibili: { label: 'Disponibili', test: (work: FilterablePainting) => artworkStatus(work) === 'available' },
    commissione: { label: 'Su commissione', test: (work: FilterablePainting) => artworkStatus(work) === 'commission' },
    collezione: { label: 'Collezione privata', test: (work: FilterablePainting) => artworkStatus(work) === 'private_collection' },
    venduti: { label: 'Venduti', test: (work: FilterablePainting) => artworkStatus(work) === 'sold' },
} as const;
export type AdminFilter = keyof typeof adminFilters;
export const isAdminFilter = (value?: string): value is AdminFilter => !!value && Object.hasOwn(adminFilters, value);

// The filter options with their counts, and the works left after the filter and the search.
export function adminSelection<T extends Searchable & FilterablePainting & { id: number; slug?: string | null; seoAltText?: string | null }>(works: T[], params: { cerca?: string; filtro?: string }) {
    const filter = isAdminFilter(params.filtro) ? params.filtro : undefined;
    const query = params.cerca?.trim().slice(0, 80) ?? '';
    const options = (Object.keys(adminFilters) as AdminFilter[])
        .map(key => ({ key, label: adminFilters[key].label, count: works.filter(adminFilters[key].test).length }))
        .filter(option => option.count > 0 || option.key === filter);
    const filtered = filter ? works.filter(adminFilters[filter].test) : works;
    return { filter, query, options, works: query ? searchPaintings(filtered, query, adminSearchText) : filtered };
}
