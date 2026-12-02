const centimeters = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 3 });

export const artworkStatusLabels = {
    unconfirmed: 'Disponibilità su richiesta',
    available: 'Disponibile',
    private_collection: 'Collezione privata',
    commission: 'Su commissione',
    sold: 'Venduto',
} as const;

export type ArtworkStatus = keyof typeof artworkStatusLabels;

// How the price is shown on the public site; the internal price is never shown for the first two.
export const priceModeLabels = {
    reserved: 'Prezzo su richiesta',
    agree: 'Prezzo da concordare',
    from: 'A partire da…',
    fixed: 'Prezzo indicato',
} as const;

export type PriceMode = keyof typeof priceModeLabels;

const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

export function priceMode(value?: string | null): PriceMode {
    return value === 'agree' || value === 'from' || value === 'fixed' ? value : 'reserved';
}

export function publicPrice(painting: { price?: number | null; priceMode?: string | null }) {
    const mode = priceMode(painting.priceMode);
    const price = painting.price && painting.price > 0 ? painting.price : null;
    if (mode === 'from' && price) return { mode, label: `Da ${euro.format(price)}`, amount: price };
    if (mode === 'fixed' && price) return { mode, label: euro.format(price), amount: price };
    if (mode === 'agree') return { mode, label: 'Prezzo da concordare con l’artista', amount: null };
    return { mode: 'reserved' as const, label: 'Prezzo su richiesta', amount: null };
}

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

// Questions a buyer can add to the inquiry. The answers come from the artist, never from the site.
export const inquiryQuestions = {
    misure: 'le misure',
    cornice: 'se è incorniciato',
    spedizione: 'come avviene la spedizione',
    certificato: 'se è accompagnato da un certificato di autenticità',
} as const;

export type InquiryQuestion = keyof typeof inquiryQuestions;

function italianList(items: string[]) {
    return items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;
}

export function artworkInquiryMessage(title: string, url: string, dimensions?: string, commission = false, questions: InquiryQuestion[] = []) {
    const work = `«${title}»${dimensions ? ` (${dimensions})` : ''}`;
    const request = commission
        ? `Buongiorno Gianmi, mi interessa una commissione ispirata all’opera ${work}. Vorrei conoscere le possibilità, il prezzo e i tempi.`
        : `Buongiorno Gianmi, sono interessato all’opera ${work}. Vorrei avere maggiori dettagli su disponibilità, prezzo ed eventuale visione in studio.`;
    const extra = questions.length ? ` Vorrei sapere anche ${italianList(questions.map(key => inquiryQuestions[key]))}.` : '';
    return `${request}${extra}\n\n${url}`;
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

export function artworkListMessage(works: { title: string; url: string }[], questions: InquiryQuestion[] = []) {
    const list = works.map(work => `• «${work.title}»\n${work.url}`).join('\n');
    const extra = questions.length ? ` Vorrei sapere anche ${italianList(questions.map(key => inquiryQuestions[key]))}.` : '';
    return `Buongiorno Gianmi, sono interessato a queste opere:\n\n${list}\n\nVorrei avere maggiori dettagli su disponibilità, prezzo ed eventuale visione in studio.${extra}`;
}
