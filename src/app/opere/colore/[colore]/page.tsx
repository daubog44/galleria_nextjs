import { notFound } from 'next/navigation';
import ColourChips from '@/components/ColourChips';
import GalleryWall from '@/components/GalleryWall';
import PublicPageHeading from '@/components/PublicPageHeading';
import { colourFamilies, colourPath, getColourIndex, MIN_FAMILY_WORKS, type ColourFamily } from '@/lib/colour-families';
import { galleryPainting } from '@/lib/gallery-page';
import { pageMetadata, SITE_NAME } from '@/lib/seo';

async function familyWorks(value: string) {
    if (!(value in colourFamilies)) notFound();
    const family = value as ColourFamily;
    const works = (await getColourIndex()).filter(entry => entry.families.includes(family)).map(entry => entry.painting);
    if (works.length < MIN_FAMILY_WORKS) notFound();
    return { family, works };
}

export async function generateStaticParams() {
    const index = await getColourIndex().catch(() => []);
    return (Object.keys(colourFamilies) as ColourFamily[])
        .filter(family => index.filter(entry => entry.families.includes(family)).length >= MIN_FAMILY_WORKS)
        .map(colore => ({ colore }));
}

export async function generateMetadata({ params }: { params: Promise<{ colore: string }> }) {
    const { family, works } = await familyWorks((await params).colore);
    const { label } = colourFamilies[family];
    return pageMetadata({
        path: colourPath(family),
        title: `Quadri ${label} di Gianmario Ferrari | ${SITE_NAME}`,
        description: `${works.length} dipinti originali di Gianmi in cui dominano i toni ${label}. Opere originali, trattativa diretta con l’artista.`,
        image: works[0].imageUrl,
    });
}

export default async function ColourPage({ params }: { params: Promise<{ colore: string }> }) {
    const { family, works } = await familyWorks((await params).colore);
    const { label } = colourFamilies[family];
    return (
        <div className="gallery-page min-h-screen">
            <div className="gallery-shell pb-20">
                <PublicPageHeading title={`Quadri ${label}`}
                    subtitle={`${works.length} dipinti di Gianmi in cui dominano i toni ${label}. I colori sono ricavati dalle foto delle opere.`} />
                <ColourChips current={family} label="Altri colori" />
                <GalleryWall paintings={works.map(galleryPainting)} eager />
            </div>
        </div>
    );
}
