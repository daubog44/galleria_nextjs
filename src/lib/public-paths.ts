export const GALLERY_PAGE_SIZE = 12;

export function paintingPath(painting: { id: number; slug?: string | null }) {
    return `/opera/${encodeURIComponent(painting.slug || String(painting.id))}`;
}

export function paintingInquiryPath(painting: { id: number; slug?: string | null }) {
    return `/contatti?opera=${encodeURIComponent(painting.slug || String(painting.id))}`;
}

export function reviewPath(slug: string) {
    return `/stile/${encodeURIComponent(slug)}`;
}
