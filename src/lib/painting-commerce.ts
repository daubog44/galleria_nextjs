const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR' });

export function publicPaintingPrice(price: number | null) {
    return price !== null && Number.isFinite(price) && price >= 0.01 ? price : null;
}

export function formatPaintingPrice(price: number) {
    return euro.format(price);
}

export function contactEmailHref(email: string) {
    return `mailto:${encodeURIComponent(email).replace('%40', '@')}`;
}

export function artworkInquiryEmail(email: string, title: string, message: string) {
    return `${contactEmailHref(email)}?subject=${encodeURIComponent(`Informazioni sull’opera ${title}`)}&body=${encodeURIComponent(message)}`;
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
