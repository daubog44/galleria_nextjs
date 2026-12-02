import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Download } from 'lucide-react';
import { getAvailablePaintings, getPainting, getPaintings } from '@/app/actions';
import { getArtworkImageSizes } from '@/lib/painting-images';
import { siteFileKey } from '@/lib/site-files';
import GalleryWall from '@/components/GalleryWall';
import PaintingCard from '@/components/PaintingCard';
import ArtQuote from '@/components/ArtQuote';
import { getAppearance } from '@/lib/appearance-server';
import PublicPageHeading from '@/components/PublicPageHeading';
import { galleryPainting } from '@/lib/gallery-page';
import { artworkStatus, contactEmailHref } from '@/lib/painting-commerce';
import { pageMetadata } from '@/lib/seo';
import { getStudioContact, studioVisitHref } from '@/lib/studio-contact';

const description = 'Scopri i dipinti ermetici originali di Gianmario Ferrari, in arte Gianmi. Chiedi prezzo e disponibilità all’artista o visita lo studio a Borghetto Lodigiano.';

export const metadata = pageMetadata({
    path: '/acquista-quadri',
    title: 'Dipinti ermetici originali da acquistare | Gianmi',
    description,
});

const hermeticSelection = [
    'gianmario-ferrari-dipinto-contemporaneo-arte-ermetica',
    'gianmi-frammenti-blu-pittura-astratta-ermetica',
];

async function getHermeticWorks() {
    const works = (await Promise.all(hermeticSelection.map(slug => getPainting(slug)))).filter(work => work !== null);
    const sizes = await getArtworkImageSizes(works.map(work => work.imageUrl));
    return works.map(work => ({ work: { ...work, imageSize: sizes.get(siteFileKey(work.imageUrl) || '') ?? null } }));
}

export default async function AcquireArtworks() {
    const appearance = await getAppearance();
    const [available, contact, hermeticWorks] = await Promise.all([getAvailablePaintings(12), getStudioContact(), getHermeticWorks()]);
    const selection = available.length ? available : (await getPaintings(1, 12)).data.filter(painting => {
        const status = artworkStatus(painting);
        return status === 'unconfirmed' || status === 'commission';
    }).slice(0, 6);

    return (
        <div className="gallery-page min-h-screen">
            <div className="gallery-shell pb-20">
                <PublicPageHeading title="Acquistare i dipinti ermetici di Gianmi"
                    subtitle="Scegli un quadro originale di Gianmario Ferrari. Puoi chiedere prezzo e disponibilità direttamente all’artista o vedere l’opera in studio a Borghetto Lodigiano." />
                <div className="gallery-purchase-actions">
                    <a href={studioVisitHref(contact)} className="gallery-primary-link"
                        target={contact.whatsapp ? '_blank' : undefined} rel={contact.whatsapp ? 'noopener noreferrer' : undefined}
                        data-umami-event="visita-studio">
                        <CalendarDays aria-hidden="true" size={18} /> Prenota una visita in studio
                    </a>
                    <Link href="/catalogo.pdf" prefetch={false} className="gallery-text-link">
                        <Download aria-hidden="true" size={17} /> Catalogo e press kit (PDF)
                    </Link>
                </div>
                {selection.length > 0 && <section className="gallery-purchase-selection" aria-labelledby="purchase-selection">
                    <h2 className="gallery-section-title" id="purchase-selection">
                        {available.length ? 'Opere disponibili' : 'Una selezione dal catalogo'}
                    </h2>
                    <p className="gallery-muted">
                        {available.length
                            ? 'Apri una scheda per scrivere direttamente a Gianmi. Prezzo, consegna e visione si concordano con l’artista.'
                            : 'Apri la scheda del quadro che ti interessa per chiedere a Gianmi se è disponibile o se puoi commissionare un’opera.'}
                    </p>
                    <GalleryWall paintings={selection.map(galleryPainting)} eager />
                </section>}
                <Link href="/opere" className="gallery-text-link mt-4">Consulta l’indice delle opere <ArrowUpRight aria-hidden="true" size={16} /></Link>

                <section className="gallery-purchase-selection" aria-labelledby="purchase-guide">
                    <h2 className="gallery-section-title" id="purchase-guide">Come scegliere e acquistare un quadro</h2>
                    <dl className="gallery-purchase-steps">
                        <div>
                            <dt>Disponibilità e prezzo</dt>
                            <dd>Apri la scheda del quadro che ti interessa e usa il pulsante per chiedere informazioni. Gianmi ti confermerà la disponibilità e ti comunicherà il prezzo.</dd>
                        </div>
                        <div>
                            <dt>Misure e vista in ambiente</dt>
                            <dd>Nella scheda puoi consultare le misure di catalogo, quando presenti, e vedere il dipinto in un interno 3D. Puoi cambiare stanza e colore della parete per confrontare gli abbinamenti.</dd>
                        </div>
                        <div>
                            <dt>Visione in studio e consegna</dt>
                            <dd>Puoi concordare una visita a Borghetto Lodigiano per vedere l’opera dal vivo, oppure chiedere come organizzare il ritiro o la consegna.{contact.email && (
                                <> Scrivi a <a href={contactEmailHref(contact.email)} className="gallery-accent break-all underline underline-offset-4">{contact.email}</a>.</>
                            )}</dd>
                        </div>
                    </dl>
                </section>
                <section className="gallery-purchase-selection hermetic" aria-labelledby="purchase-style">
                    <div className="hermetic-copy">
                        <h2 className="gallery-section-title scroll-mt-24" id="purchase-style">La pittura ermetica di Gianmi</h2>
                        <p>
                            In «Sfera sospesa e barchetta di carta» una barchetta di carta sta sotto una sfera di colori appesa a un filo.
                            In «Frammenti di blu e bianco» rami e filo spinato attraversano le forme geometriche.
                        </p>
                        <p>
                            Gianmi non spiega cosa significano: sceglie gli oggetti, li mette uno accanto all’altro e lascia il resto a chi guarda.
                            Per questo Darius Bogdan, che ha un legame personale con l’artista, in «Pennellate di verità» vede «un’impronta ermetica» in ogni sua opera.
                        </p>
                        {appearance.quotes && <ArtQuote name="kandinsky" className="art-quote--aside" />}
                        <Link href="/stile/pennellate-di-verit" className="gallery-text-link">
                            Leggi il testo completo <ArrowUpRight aria-hidden="true" size={16} />
                        </Link>
                    </div>
                    <ul className="hermetic-works" role="list">
                        {hermeticWorks.map(({ work }) => (
                            <li key={work.id}>
                                <PaintingCard painting={galleryPainting(work)} headingLevel="h3" />
                            </li>
                        ))}
                    </ul>
                </section>

            </div>
        </div>
    );
}
