import PublicPageHeading from '@/components/PublicPageHeading';
import { Metadata } from "next";
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, Mail, Phone, Instagram, Facebook, MessageCircle, Twitter, Linkedin, Youtube, Globe } from 'lucide-react';

import { absoluteUrl, ARTIST_NAME, getPageSeo, pageMetadata, SITE_NAME } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import { getSettings, getExternalLinks, getPainting } from "@/app/actions";
import { artworkInquiryEmail, artworkInquiryWhatsApp } from '@/lib/painting-commerce';
import { paintingPath } from '@/lib/public-paths';
import { paintingDisplayTitle } from '@/lib/painting-title';

export async function generateMetadata(): Promise<Metadata> {
    const seo = await getPageSeo('contact');
    return pageMetadata({
        path: '/contatti',
        title: seo?.title || `Contatti | ${SITE_NAME}`,
        description: seo?.description || 'Contatta Gianmario Ferrari per informazioni sulle opere e sugli acquisti.',
    });
}

const ICONS = {
    instagram: Instagram,
    facebook: Facebook,
    whatsapp: MessageCircle,
    twitter: Twitter,
    linkedin: Linkedin,
    youtube: Youtube,
    globe: Globe,
    mail: Mail,
    phone: Phone,
};

export default async function Contact({ searchParams }: { searchParams: Promise<{ opera?: string | string[] }> }) {
    const { opera } = await searchParams;
    const identifier = typeof opera === 'string' && opera.length <= 200 ? opera.trim() : '';
    const [setting, links, seo, painting] = await Promise.all([
        getSettings(), getExternalLinks(), getPageSeo('contact'), identifier ? getPainting(identifier) : null,
    ]);
    const { email, phone }: { email?: string | null; phone?: string | null } = setting;
    const artwork = painting && !painting.sold ? painting : null;
    const artworkTitle = artwork ? paintingDisplayTitle(artwork) : '';
    const artworkPath = artwork ? paintingPath(artwork) : '';
    const message = artwork ? `Buongiorno, vorrei sapere se l’opera «${artworkTitle}» è disponibile e ricevere informazioni su prezzo e consegna.\n\n${absoluteUrl(artworkPath)}` : '';

    const contacts = [
        ...(email ? [{ href: artwork ? artworkInquiryEmail(email, artworkTitle, message) : `mailto:${email}`, label: 'Email', value: email, Icon: Mail, external: false, channel: 'email' }] : []),
        ...(phone ? [{ href: `tel:${phone}`, label: 'Telefono', value: phone, Icon: Phone, external: false, channel: 'telefono' }] : []),
        ...links.map(link => {
            const whatsappHref = artwork ? artworkInquiryWhatsApp(link.url, message) : null;

            return {
                href: whatsappHref || link.url,
                label: whatsappHref ? 'WhatsApp' : link.label,
                value: null,
                Icon: whatsappHref ? MessageCircle : ICONS[link.icon as keyof typeof ICONS] || Globe,
                external: true,
                channel: whatsappHref ? 'whatsapp' : null,
            };
        }),
    ];
    const directContacts = artwork ? contacts.filter(contact => contact.channel) : [];
    const contactOptions = directContacts.length ? directContacts : contacts;

    const jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'ContactPage',
        name: seo?.title || 'Contatti',
        description: seo?.description || 'Contattami',
        url: absoluteUrl('/contatti'),
        inLanguage: 'it',
        mainEntity: {
            '@type': 'Person',
            '@id': absoluteUrl('/biografia#artista'),
            name: ARTIST_NAME,
            email,
            telephone: phone,
            sameAs: links.map(l => l.url)
        }
    };

    return (
        <div className="gallery-page min-h-screen">
            <JsonLd data={jsonLd} />

            <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
                <PublicPageHeading
                    title={artwork ? 'Chiedi disponibilità' : seo?.h1 || 'Contatti'}
                    subtitle={artwork ? 'Scrivi all’artista per conoscere prezzo e modalità di consegna.' : seo?.subtitle || seo?.description || 'Per informazioni, collaborazioni o appuntamenti in galleria, non esitare a contattarmi.'}
                />
                <div className="mx-auto max-w-3xl">
                    {artwork && (
                        <div className="gallery-inquiry">
                            <div className="gallery-inquiry-image">
                                <Image src={artwork.imageUrl} alt={artwork.seoAltText || ''} fill sizes="8rem" className="object-contain" />
                            </div>
                            <div className="min-w-0">
                                <h2 className="gallery-contact-label">{artworkTitle}</h2>
                                <Link href={artworkPath} scroll={false} className="gallery-text-link">Torna alla scheda</Link>
                            </div>
                        </div>
                    )}
                    <ul className="gallery-contact-list" aria-label="Contatti e profili">
                        {contactOptions.map(({ href, label, value, Icon, external, channel }) => (
                            <li key={href}>
                                <a
                                    href={href}
                                    target={external ? '_blank' : undefined}
                                    rel={external ? 'noopener noreferrer' : undefined}
                                    className="gallery-contact-link"
                                    data-umami-event={artwork && channel ? 'contatto-opera' : undefined}
                                    data-umami-event-opera={artwork && channel ? artwork.id : undefined}
                                    data-umami-event-canale={artwork && channel ? channel : undefined}
                                >
                                    <Icon aria-hidden="true" size={22} />
                                    <span>
                                        <span className="gallery-contact-label">{label}</span>
                                        {value && <span className="gallery-contact-value">{value}</span>}
                                    </span>
                                    <ArrowUpRight aria-hidden="true" size={18} />
                                </a>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
