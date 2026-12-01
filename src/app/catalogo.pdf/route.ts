import PDFDocument from 'pdfkit';
import sharp from 'sharp';
import { unstable_cache } from 'next/cache';
import { getAvailablePaintings, getPaintings } from '@/app/actions';
import { artworkMeasurements, artworkStatus, artworkStatusLabels, contactEmailHref, formatArtworkMeasurements } from '@/lib/painting-commerce';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { getPublishedPress } from '@/lib/press-sources';
import { paintingPath } from '@/lib/public-paths';
import { absoluteUrl, ARTIST_NAME, SITE_NAME } from '@/lib/seo';
import { readSiteFile, siteFileKey } from '@/lib/site-files';
import { getStudioContact, studioVisitHref } from '@/lib/studio-contact';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const margin = 52;
const ink = '#29221b';
const muted = '#625447';
const accent = '#8a382f';

const buildCatalogue = unstable_cache(async () => {
    const [available, contact, press] = await Promise.all([getAvailablePaintings(6), getStudioContact(), getPublishedPress()]);
    const recent = available.length ? [] : (await getPaintings(1, 12)).data;
    const measured = recent.filter(work => artworkMeasurements(work.width, work.height));
    const selection = available.length ? available : (measured.length ? measured : recent).slice(0, 3);
    const doc = new PDFDocument({
        size: 'A4', margin, autoFirstPage: false, compress: true,
        info: { Title: 'Catalogo e press kit | Galleria Gianmi', Author: ARTIST_NAME },
    });
    const result = new Promise<string>((resolve, reject) => {
        const chunks: Buffer[] = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.once('end', () => resolve(Buffer.concat(chunks).toString('base64')));
        doc.once('error', reject);
    });

    function page() {
        doc.addPage();
        doc.rect(0, 0, doc.page.width, doc.page.height).fill('#f7f3ec');
        doc.font('Helvetica').fontSize(9).fillColor(muted).text(SITE_NAME, margin, 56);
        doc.moveTo(margin, 76).lineTo(doc.page.width - margin, 76).strokeColor('#cfc2b0').stroke();
        return doc.page.width - margin * 2;
    }

    const width = page();
    doc.font('Times-Roman').fontSize(46).fillColor(ink).text('Gianmario Ferrari', margin, 114, { width });
    doc.fontSize(22).fillColor(accent).text('Gianmi · Catalogo e press kit', margin, 173, { width });
    doc.font('Helvetica').fontSize(11).fillColor(muted).text(
        'Gianmario Ferrari, in arte Gianmi, è un pittore autodidatta di Borghetto Lodigiano. La sua ricerca attraversa composizioni geometriche, figurazione e pittura ermetica. Nel 2014 ha presentato Oltre il muro al Cesaris di Casalpusterlengo, con la cura di Amedeo Anelli.',
        margin, 231, { width, lineGap: 5 },
    );
    doc.font('Times-Roman').fontSize(23).fillColor(ink).text(available.length ? 'Opere disponibili' : 'Una selezione dal catalogo', margin, 338);
    doc.font('Helvetica').fontSize(11).fillColor(muted).text(
        available.length ? 'La trattativa, la consegna e la visione si concordano direttamente con l’artista.'
            : 'Per conoscere la disponibilità delle opere e concordare una visione, scrivi direttamente a Gianmi.',
        margin, 372, { width, lineGap: 5 },
    );
    doc.font('Times-Roman').fontSize(23).fillColor(ink).text('Contatti e visite in studio', margin, 438);
    doc.font('Helvetica').fontSize(11).fillColor(accent);
    if (contact.email) doc.text(contact.email, margin, 474, { link: contactEmailHref(contact.email), underline: true });
    doc.text('Richiedi un appuntamento a Borghetto Lodigiano', margin, 500, {
        link: absoluteUrl(studioVisitHref(contact)), underline: true,
    });
    doc.text('galleriagianmi.it/acquista-quadri', margin, 526, { link: absoluteUrl('/acquista-quadri'), underline: true });
    if (press.length > 0) doc.font('Times-Roman').fontSize(23).fillColor(ink).text('Da leggere', margin, 583);
    for (const [index, source] of press.slice(0, 3).entries()) {
        doc.font('Helvetica').fontSize(10).fillColor(accent).text(`${source.title} · ${source.publication}`, margin, 619 + index * 23, {
            width, height: 22, ellipsis: true, link: source.url, underline: true,
        });
    }

    for (const work of selection) {
        const key = siteFileKey(work.imageUrl);
        const original = key ? await readSiteFile(key).catch(() => undefined) : undefined;
        const image = original ? await catalogueImage(original) : undefined;
        page();
        if (image) doc.image(image, margin, 110, { fit: [width, 470], align: 'center', valign: 'center' });
        const title = paintingDisplayTitle(work);
        doc.font('Times-Roman').fontSize(33).fillColor(ink).text(title, margin, image ? 604 : 147, { width, height: 84, ellipsis: true });
        const measurements = artworkMeasurements(work.width, work.height);
        const info = [work.year, work.medium, work.support, measurements && formatArtworkMeasurements(measurements), artworkStatusLabels[artworkStatus(work)]]
            .filter(Boolean).join(' · ');
        doc.font('Helvetica').fontSize(11).fillColor(muted).text(info, margin, image ? 700 : 246, { width, height: 48, ellipsis: true });
        doc.fillColor(accent).text('Apri la scheda dell’opera', margin, 762, { link: absoluteUrl(paintingPath(work)), underline: true });
    }

    doc.end();
    return result;
}, ['gianmi-catalogue-pdf-with-press'], { tags: ['paintings', 'settings', 'external-links', 'press'], revalidate: 3600 });

async function catalogueImage(original: Buffer) {
    try {
        const image = sharp(original).rotate();
        // Keep six image pages within the Next.js data cache entry limit after base64 encoding.
        for (const width of [1200, 900, 600, 400]) {
            const jpeg = await image.clone().resize({ width, height: width, fit: 'inside', withoutEnlargement: true })
                .jpeg({ quality: 79 }).toBuffer();
            if (jpeg.byteLength <= 210_000) return jpeg;
        }
    } catch {
        return undefined;
    }
}

export async function GET() {
    try {
        const pdf = Buffer.from(await buildCatalogue(), 'base64');
        return new Response(new Uint8Array(pdf), { headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment; filename="Galleria-Gianmi-Catalogo.pdf"',
            'Cache-Control': 'public, max-age=0, must-revalidate',
            'X-Robots-Tag': 'noindex',
        } });
    } catch (error) {
        console.error('Preparazione del catalogo PDF non riuscita:', error);
        return new Response('Il catalogo non è disponibile. Riprova tra poco.', { status: 503 });
    }
}
