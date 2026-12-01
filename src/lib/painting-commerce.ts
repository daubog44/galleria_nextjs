const centimeters = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 3 });

export const artworkStatusLabels = {
    unconfirmed: 'Disponibilità su richiesta',
    available: 'Disponibile',
    private_collection: 'Collezione privata',
    commission: 'Su commissione',
    sold: 'Venduto',
} as const;

export type ArtworkStatus = keyof typeof artworkStatusLabels;

export function artworkStatus(painting: { sold?: boolean | null; acquisitionStatus?: string | null }): ArtworkStatus {
    if (painting.sold) return 'sold';
    const status = painting.acquisitionStatus;
    return status === 'available' || status === 'private_collection' || status === 'commission' ? status : 'unconfirmed';
}

export function artworkMeasurements(width?: number | null, height?: number | null) {
    return width && height && Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
        ? { width, height }
        : null;
}

export function formatArtworkMeasurements(dimensions: { width: number; height: number }) {
    return `${centimeters.format(dimensions.width)} × ${centimeters.format(dimensions.height)} cm`;
}

export function artworkInquiryMessage(title: string, url: string, dimensions?: string, commission = false) {
    const work = `«${title}»${dimensions ? ` (${dimensions})` : ''}`;
    const request = commission
        ? `Buongiorno Gianmi, mi interessa una commissione ispirata all’opera ${work}. Vorrei conoscere le possibilità, il prezzo e i tempi.`
        : `Buongiorno Gianmi, sono interessato all’opera ${work}. Vorrei avere maggiori dettagli su disponibilità, prezzo ed eventuale visione in studio.`;
    return `${request}\n\n${url}`;
}

export type StudioVisitArtwork = { title: string; url: string; dimensions?: string };

export function studioVisitMessage(artwork?: StudioVisitArtwork) {
    const dimensions = artwork?.dimensions ? ` (${artwork.dimensions})` : '';
    const interest = artwork ? ` per vedere l’opera «${artwork.title}»${dimensions}` : '';
    return `Buongiorno Gianmi, vorrei concordare una visita in studio a Borghetto Lodigiano${interest}. Quando sarebbe possibile?${artwork ? `\n\n${artwork.url}` : ''}`;
}

export function contactEmailHref(email: string) {
    return `mailto:${encodeURIComponent(email).replace('%40', '@')}`;
}

export function artworkInquiryEmail(email: string, title: string, message: string) {
    return emailDraftHref(email, `Informazioni sull’opera ${title}`, message);
}

export function emailDraftHref(email: string, subject: string, message: string) {
    return `${contactEmailHref(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}

export function artworkInquiryWhatsApp(href: string, message: string) {
    let url: URL;
    try {
        url = new URL(href);
    } catch {
        return null;
    }
    if (url.protocol !== 'https:' || !['wa.me', 'api.whatsapp.com'].includes(url.hostname)) return null;
    url.searchParams.set('text', message);
    return url.href;
}
