import PDFDocument from 'pdfkit';
import sharp from 'sharp';
import { getArtworkPalette } from '@/lib/artwork-palette';
import { artworkMeasurements, artworkStatus, artworkStatusLabels, contactEmailHref, formatArtworkMeasurements, publicPrice } from '@/lib/painting-commerce';
import { getPublicPainting } from '@/lib/painting-seo';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { paintingPath } from '@/lib/public-paths';
import { absoluteUrl, ARTIST_NAME, SITE_NAME } from '@/lib/seo';
import { readSiteFile, siteFileKey } from '@/lib/site-files';
import { getStudioContact } from '@/lib/studio-contact';

export const runtime = 'nodejs';

const margin = 48;
const ink = '#141414';
const muted = '#55534e';
const rule = '#dcdbd5';

// A one-page technical sheet for designers and architects: photo, facts, palette and contacts.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
    const { slug } = await params;
    const painting = await getPublicPainting(slug);
    if (!painting) return new Response('Opera non trovata', { status: 404 });

    const title = paintingDisplayTitle(painting);
    const url = absoluteUrl(paintingPath(painting));
    const status = artworkStatus(painting);
    const dimensions = artworkMeasurements(painting.width, painting.height);
    const [contact, palette, file] = await Promise.all([
        getStudioContact(), getArtworkPalette(painting.imageUrl), (async () => {
            const key = siteFileKey(painting.imageUrl);
            return key ? readSiteFile(key) : undefined;
        })(),
    ]);
    const photo = file ? await sharp(file).rotate().resize(1400, 1400, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer() : null;

    const doc = new PDFDocument({ size: 'A4', margin, compress: true, info: { Title: `${title} | ${SITE_NAME}`, Author: ARTIST_NAME } });
    const done = new Promise<Buffer>((resolve, reject) => {
        const chunks: Buffer[] = [];
        doc.on('data', chunk => chunks.push(chunk));
        doc.once('end', () => resolve(Buffer.concat(chunks)));
        doc.once('error', reject);
    });

    const width = doc.page.width - margin * 2;
    doc.font('Helvetica').fontSize(9).fillColor(muted).text(`${SITE_NAME} · Scheda dell’opera`, margin, margin);
    doc.moveTo(margin, margin + 16).lineTo(margin + width, margin + 16).strokeColor(rule).stroke();

    // Photo, contained in a box that keeps room for the facts below.
    const boxTop = margin + 32, boxHeight = 400;
    if (photo) {
        const meta = await sharp(photo).metadata();
        const scale = Math.min(width / (meta.width || 1), boxHeight / (meta.height || 1));
        const w = (meta.width || 1) * scale, h = (meta.height || 1) * scale;
        const x = margin + (width - w) / 2, y = boxTop + (boxHeight - h) / 2;
        doc.image(photo, x, y, { width: w, height: h });
        doc.rect(x, y, w, h).lineWidth(1.5).strokeColor(ink).stroke();
    }

    let y = boxTop + boxHeight + 22;
    doc.font('Helvetica-Bold').fontSize(24).fillColor(ink).text(title, margin, y, { width });
    y = doc.y + 4;
    doc.font('Helvetica').fontSize(11).fillColor(muted).text(`${ARTIST_NAME} (Gianmi)`, margin, y);
    y = doc.y + 14;

    const price = status === 'sold' || status === 'private_collection' ? null : publicPrice(painting).label;
    const facts: [string, string | null | undefined][] = [
        ['Stato', artworkStatusLabels[status]],
        ['Prezzo', price],
        ['Misure', dimensions ? formatArtworkMeasurements(dimensions) : 'Su richiesta'],
        ['Anno', painting.year ? String(painting.year) : null],
        ['Tecnica', painting.medium],
        ['Supporto', painting.support],
    ];
    for (const [label, value] of facts.filter(([, value]) => value)) {
        doc.font('Helvetica').fontSize(9).fillColor(muted).text(label.toUpperCase(), margin, y, { width: 90 });
        doc.font('Helvetica').fontSize(11).fillColor(ink).text(value!, margin + 96, y - 1, { width: width / 2 - 96 });
        y = Math.max(doc.y, y + 14) + 5;
    }

    // Palette, for matching the painting with fabrics, walls and furniture.
    if (palette?.colors.length) {
        const x0 = margin + width / 2 + 16;
        let py = boxTop + boxHeight + 74;
        doc.font('Helvetica').fontSize(9).fillColor(muted).text('PALETTE DEL QUADRO', x0, py);
        py += 16;
        palette.colors.forEach((colour, index) => {
            const x = x0 + index * 58;
            doc.roundedRect(x, py, 46, 46, 6).fill(colour);
            doc.roundedRect(x, py, 46, 46, 6).lineWidth(1).strokeColor(ink).stroke();
            doc.font('Helvetica').fontSize(8).fillColor(muted).text(colour.toUpperCase(), x - 2, py + 52, { width: 52, align: 'center' });
        });
    }

    const footerTop = doc.page.height - margin - 70;
    doc.moveTo(margin, footerTop).lineTo(margin + width, footerTop).strokeColor(rule).stroke();
    doc.font('Helvetica-Bold').fontSize(10).fillColor(ink).text('Trattativa diretta con l’artista', margin, footerTop + 12);
    doc.font('Helvetica').fontSize(10).fillColor(muted);
    let line = footerTop + 28;
    if (contact.email) {
        doc.text(`Email: ${contact.email}`, margin, line, { link: contactEmailHref(contact.email) });
        line += 14;
    }
    doc.text(`Scheda online: ${url}`, margin, line, { link: url, width });

    doc.end();
    const pdf = await done;
    const filename = `${(painting.slug || String(painting.id)).slice(0, 80)}-scheda.pdf`;
    return new Response(new Uint8Array(pdf), {
        headers: {
            'Content-Type': 'application/pdf',
            'Content-Disposition': `inline; filename="${filename}"`,
            'X-Robots-Tag': 'noindex',
            // The CDN keeps the sheet until the back office saves an artwork or the contacts:
            // those saves purge the "paintings" and "settings" tags, and the next download is rebuilt with the new data.
            'Cache-Control': 'public, max-age=0, must-revalidate',
            'Netlify-CDN-Cache-Control': 'public, durable, max-age=604800',
            'Netlify-Cache-Tag': 'paintings, settings, artwork-pdf',
        },
    });
}
