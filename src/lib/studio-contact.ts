import { getExternalLinks, getSettings } from '@/app/actions';
import { artworkInquiryWhatsApp, emailDraftHref, studioVisitMessage } from './painting-commerce';
import { publicContactEmail } from './seo';

export async function getStudioContact() {
    const [settings, links] = await Promise.all([getSettings(), getExternalLinks()]);
    const whatsapp = [settings.whatsapp, ...links.map(link => link.url)].find(url => url && artworkInquiryWhatsApp(url, '')) || undefined;
    return { email: publicContactEmail(settings.email), whatsapp };
}

export function studioVisitHref(contact: Awaited<ReturnType<typeof getStudioContact>>, title?: string, url?: string) {
    const message = studioVisitMessage(title, url);
    if (contact.whatsapp) return artworkInquiryWhatsApp(contact.whatsapp, message) || '/contatti';
    return contact.email ? emailDraftHref(contact.email, 'Visita in studio a Borghetto Lodigiano', message) : '/contatti';
}
