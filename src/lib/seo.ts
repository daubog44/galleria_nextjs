import { db } from '@/db';
import { seoMetadata } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import type { Metadata } from 'next';
import { getSiteUrl } from './utils';

export const SITE_NAME = 'Galleria Gianmi';
export const ARTIST_NAME = 'Gianmario Ferrari';

export function publicContactEmail(value?: string | null) {
    const email = value?.trim();
    return email && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?:[a-z0-9-]+\.)+[a-z0-9-]{2,}$/i.test(email) ? email : undefined;
}

export function artistIdentity(contact?: string | null) {
    const email = publicContactEmail(contact);
    return {
        '@type': 'Person',
        '@id': absoluteUrl('/biografia#artista'),
        name: ARTIST_NAME,
        alternateName: 'Gianmi',
        url: absoluteUrl('/biografia'),
        ...(email ? {
            email,
            contactPoint: { '@type': 'ContactPoint', email, url: absoluteUrl('/contatti'), availableLanguage: 'it' },
        } : {}),
    };
}

export function paintingDescription(painting: {
    description: string | null;
    seoAltText: string | null;
    seoDescription: string | null;
}) {
    return painting.description?.trim() || painting.seoAltText?.trim() || configuredPaintingDescription(painting.seoDescription);
}

export function configuredPaintingDescription(value?: string | null) {
    const description = value?.trim();
    // Older artwork entries can contain a description copied from the biography page.
    const biographyIntro = /^(?:scopri|esplora|leggi|conosci)\s+la\s+(?:biografia|vita\s+e\s+l['’]evoluzione)\b/i;
    return description && !biographyIntro.test(description) ? description : undefined;
}

export function absoluteUrl(path: string) {
    return new URL(path, getSiteUrl()).href;
}

export function publicImageUrl(image?: string | null) {
    if (!image?.trim()) return undefined;

    try {
        const url = new URL(image, getSiteUrl());
        return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
    } catch {
        return undefined;
    }
}

// Search results show about 155 characters; cut longer descriptions at a word boundary.
export function metaDescription(text: string, max = 155) {
    const value = text.replace(/\s+/g, ' ').trim();
    if (value.length <= max) return value;
    const cut = value.slice(0, max);
    const end = cut.lastIndexOf(' ');
    return (end > max * .6 ? cut.slice(0, end) : cut).replace(/[\s,;:.\-–—(«]+$/, '') + '…';
}

export function pageMetadata({ path, title, description, image, imageAlt, article }: {
    path: string;
    title: string;
    description: string;
    image?: string | null;
    imageAlt?: string | null;
    article?: { date?: string | null; author?: string | null };
}): Metadata {
    const url = absoluteUrl(path);
    description = metaDescription(description);
    const imageUrl = publicImageUrl(image);
    const images = imageUrl && imageAlt ? [{ url: imageUrl, alt: imageAlt }]
        : [imageUrl || absoluteUrl('/sitedata/autore_foto.jpg')];

    return {
        title,
        description,
        alternates: { canonical: url },
        openGraph: {
            url, title, description, images, siteName: SITE_NAME, locale: 'it_IT',
            ...(article ? {
                type: 'article',
                publishedTime: article.date || undefined,
                authors: article.author ? [article.author] : undefined,
            } : { type: 'website' }),
        },
        twitter: { card: 'summary_large_image', title, description, images },
    };
}

export const getPageSeo = unstable_cache(
    async (pageKey: string) => {
        try {
            const res = await db.select().from(seoMetadata).where(eq(seoMetadata.pageKey, pageKey)).limit(1);
            return res[0] || null;
        } catch (e) {
            console.error(`Error fetching SEO for ${pageKey}:`, e);
            return null;
        }
    },
    ['page-seo'],
    { tags: ['seo'] }
);
