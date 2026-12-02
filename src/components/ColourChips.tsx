import Link from 'next/link';
import { colourFamilies, colourPath, getColourFamilyCounts, MIN_FAMILY_WORKS, type ColourFamily } from '@/lib/colour-families';

export type ColourOption = { family: ColourFamily; name: string; swatch: string; count: number };

export async function getColourOptions(): Promise<ColourOption[]> {
    const counts = await getColourFamilyCounts().catch(() => null);
    if (!counts) return [];
    const options = (Object.keys(colourFamilies) as ColourFamily[]).filter(family => counts[family] >= MIN_FAMILY_WORKS)
        .map(family => ({ family, name: colourFamilies[family].name, swatch: colourFamilies[family].swatch, count: counts[family] }));
    return options.length >= 2 ? options : [];
}

// Browse the catalogue by the colours in the paintings themselves.
export default async function ColourChips({ current, label = 'Cerca per colore' }: { current?: ColourFamily; label?: string }) {
    const counts = await getColourFamilyCounts().catch(() => null);
    if (!counts) return null;
    const families = (Object.keys(colourFamilies) as ColourFamily[]).filter(family => counts[family] >= MIN_FAMILY_WORKS);
    if (families.length < 2) return null;
    return (
        <nav className="colour-chips" aria-label={label}>
            <span className="colour-chips-label">{label}</span>
            <ul role="list">
                {families.map(family => (
                    <li key={family}>
                        <Link href={colourPath(family)} prefetch={false} aria-current={family === current ? 'page' : undefined}
                            style={{ '--chip': colourFamilies[family].swatch } as React.CSSProperties}>
                            <span aria-hidden="true" />{colourFamilies[family].name}
                            <small>{counts[family]}</small>
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
