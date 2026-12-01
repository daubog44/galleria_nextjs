import { expect, it } from 'vitest';
import { artworkInquiryEmail, artworkInquiryWhatsApp, publicPaintingPrice } from './painting-commerce';
import { paintingInquiryPath } from './public-paths';

it('treats an empty or zero price as price on request', () => {
    expect([null, 0, 0.001, -1, NaN].map(publicPaintingPrice)).toEqual([null, null, null, null, null]);
    expect(publicPaintingPrice(90.5)).toBe(90.5);
});

it('prefills the request with the selected artwork on supported contact links', () => {
    const title = 'Blu & oro';
    const message = 'Vorrei informazioni su «Blu & oro».\nhttps://example.test/opera/blu';
    const mail = new URL(artworkInquiryEmail('info@example.test', title, message));

    expect(mail.searchParams.get('subject')).toBe('Informazioni sull’opera Blu & oro');
    expect(mail.searchParams.get('body')).toBe(message);
    expect(artworkInquiryWhatsApp('https://wa.me.example.test/123', message)).toBeNull();
    expect(new URL(artworkInquiryWhatsApp('https://wa.me/123?text=old', message)!).searchParams.get('text')).toBe(message);
    expect(paintingInquiryPath({ id: 21, slug: 'blu & oro' })).toBe('/contatti?opera=blu%20%26%20oro');
    expect(paintingInquiryPath({ id: 21 })).toBe('/contatti?opera=21');
});
