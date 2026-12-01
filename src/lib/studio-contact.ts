import { getExternalLinks, getSettings } from '@/app/actions';
import { artworkInquiryWhatsApp, emailDraftHref, studioVisitMessage, type StudioVisitArtwork } from './painting-commerce';
import { publicContactEmail } from './seo';

export async function getStudioContact() {
    const [settings, links] = await Promise.all([getSettings(), getExternalLinks()]);
    const whatsapp = [settings.whatsapp, ...links.map(link => link.url)].find(url => url && artworkInquiryWhatsApp(url, '')) || undefined;
    return { email: publicContactEmail(settings.email), whatsapp };
}

export function studioVisitHref(contact: Awaited<ReturnType<typeof getStudioContact>>, artwork?: StudioVisitArtwork) {
    const message = studioVisitMessage(artwork);
    if (contact.whatsapp) return artworkInquiryWhatsApp(contact.whatsapp, message) || '/contatti';
    const subject = artwork ? `Visita in studio per «${artwork.title}»` : 'Visita in studio a Borghetto Lodigiano';
    return contact.email ? emailDraftHref(contact.email, subject, message) : '/contatti';
}
