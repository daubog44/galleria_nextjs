import { expect, it } from 'vitest';
import { publicPrice, artworkListMessage, artworkInquiryEmail, artworkInquiryMessage, artworkInquiryWhatsApp, artworkMeasurements, artworkStatus, formatArtworkMeasurements, studioVisitMessage } from './painting-commerce';
import { paintingInquiryPath } from './public-paths';

it('preserves sold records and requires an explicit positive availability status', () => {
    expect(artworkStatus({ sold: false })).toBe('unconfirmed');
    expect(artworkStatus({ sold: true, acquisitionStatus: 'available' })).toBe('sold');
    expect(artworkStatus({ acquisitionStatus: 'available' })).toBe('available');
    expect(artworkStatus({ acquisitionStatus: 'private_collection' })).toBe('private_collection');
    expect(artworkStatus({ acquisitionStatus: 'commission' })).toBe('commission');
    expect(artworkMeasurements(0, 70)).toBeNull();
    expect(formatArtworkMeasurements(artworkMeasurements(40.2, 70)!)).toBe('40,2 × 70 cm');
});

it('prefills the request with the selected artwork on supported contact links', () => {
    const title = 'Blu & oro';
    const url = 'https://example.test/opera/blu';
    const message = artworkInquiryMessage(title, url, '60 × 70 cm');
    const mail = new URL(artworkInquiryEmail('info@example.test', title, message));

    expect(mail.searchParams.get('subject')).toBe('Informazioni sull’opera Blu & oro');
    expect(mail.searchParams.get('body')).toBe(message);
    expect(message).toContain('«Blu & oro» (60 × 70 cm)');
    expect(artworkInquiryMessage(title, url, undefined, true)).toContain('una commissione');
    expect(artworkInquiryMessage(title, url, undefined, false, ['misure', 'spedizione', 'certificato']))
        .toContain('Vorrei sapere anche le misure, come avviene la spedizione e se è accompagnato da un certificato di autenticità.');
    expect(artworkInquiryMessage(title, url, undefined, false, ['cornice'])).toContain('Vorrei sapere anche se è incorniciato.');
    const visit = studioVisitMessage({ title, url, dimensions: '60 × 70 cm' });
    expect(visit).toContain('a Borghetto Lodigiano per vedere l’opera «Blu & oro» (60 × 70 cm)');
    expect(visit).toContain(url);
    expect(studioVisitMessage({ title: 'Ritratto', url: 'https://example.test/opera/ritratto' })).not.toContain(url);
    expect(studioVisitMessage()).not.toContain('/opera/');
    expect(artworkInquiryWhatsApp('https://wa.me.example.test/123', message)).toBeNull();
    expect(new URL(artworkInquiryWhatsApp('https://wa.me/123?text=old', message)!).searchParams.get('text')).toBe(message);
    expect(paintingInquiryPath({ id: 21, slug: 'blu & oro' })).toBe('/contatti?opera=blu%20%26%20oro');
    expect(paintingInquiryPath({ id: 21 })).toBe('/contatti?opera=21');
});

it('lists every shortlisted artwork in one message', () => {
    const message = artworkListMessage([
        { title: 'Ovali sospesi', url: 'https://example.test/opera/ovali' },
        { title: 'Contenitori', url: 'https://example.test/opera/contenitori' },
    ], ['spedizione']);
    expect(message).toContain('• «Ovali sospesi»\nhttps://example.test/opera/ovali');
    expect(message).toContain('• «Contenitori»');
    expect(message).toContain('Vorrei sapere anche come avviene la spedizione.');
});

it('shows a price only when the artwork is set to show one', () => {
    expect(publicPrice({ price: 900, priceMode: null }).label).toBe('Prezzo su richiesta');
    expect(publicPrice({ price: 900, priceMode: 'reserved' }).amount).toBeNull();
    expect(publicPrice({ price: 900, priceMode: 'agree' }).label).toBe('Prezzo da concordare con l’artista');
    expect(publicPrice({ price: 350, priceMode: 'from' }).label.replace(/\s/g, ' ')).toBe('Da 350 €');
    expect(publicPrice({ price: 1200, priceMode: 'fixed' }).amount).toBe(1200);
    expect(publicPrice({ price: null, priceMode: 'fixed' }).label).toBe('Prezzo su richiesta');
});
