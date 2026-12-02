import Link from 'next/link';
import PublicPageHeading from '@/components/PublicPageHeading';
import { getSettings } from '@/app/actions';
import { contactEmailHref } from '@/lib/painting-commerce';
import { pageMetadata, publicContactEmail, SITE_NAME } from '@/lib/seo';

export const metadata = pageMetadata({
    path: '/privacy',
    title: `Informativa privacy | ${SITE_NAME}`,
    description: 'Come Galleria Gianmi tratta i dati di chi visita il sito e di chi scrive all’artista.',
});

export default async function PrivacyPage() {
    const email = publicContactEmail((await getSettings()).email);
    const contact = email
        ? <a href={contactEmailHref(email)} className="gallery-accent underline underline-offset-4">{email}</a>
        : <Link href="/contatti" className="gallery-accent underline underline-offset-4">pagina Contatti</Link>;

    return (
        <div className="gallery-page min-h-screen">
            <div className="gallery-shell pb-20">
                <PublicPageHeading title="Informativa privacy" subtitle="Ai sensi dell’art. 13 del Regolamento (UE) 2016/679 (GDPR)." />
                <div className="legal-text">
                    <section>
                        <h2>Chi tratta i dati</h2>
                        <p>Il titolare del trattamento è Gianmario Ferrari, in arte Gianmi, Borghetto Lodigiano (LO). Per qualsiasi richiesta sulla privacy puoi scrivere a {contact}.</p>
                    </section>

                    <section>
                        <h2>Quali dati e perché</h2>
                        <h3>Navigazione del sito</h3>
                        <p>Il fornitore che ospita il sito registra in modo automatico dati tecnici come indirizzo IP, tipo di browser e pagine richieste, per far funzionare il sito e proteggerlo da abusi. La base giuridica è il legittimo interesse del titolare (art. 6.1.f GDPR). I dati non sono usati per identificarti.</p>
                        <h3>Statistiche di visita</h3>
                        <p>Il sito usa Umami, installato su un server del titolare, per contare visite e clic in forma aggregata. Umami non usa cookie, non conserva l’indirizzo IP e non ti segue su altri siti. La base giuridica è il legittimo interesse a capire quali pagine sono utili.</p>
                        <h3>Quando scrivi all’artista</h3>
                        <p>Se scrivi via email o WhatsApp, Gianmi riceve i dati che scegli di inviare: nome, indirizzo email o numero di telefono e il testo del messaggio, compreso il riferimento all’opera. Li usa solo per risponderti e, se decidi di acquistare, per concludere la vendita. La base giuridica è l’esecuzione di misure precontrattuali o del contratto (art. 6.1.b GDPR). I messaggi sono conservati per il tempo necessario a gestire la richiesta; i dati di una vendita, per i tempi previsti dalla legge fiscale.</p>
                        <p>WhatsApp è un servizio di WhatsApp Ireland Limited, che tratta i dati secondo la propria informativa. Se preferisci, puoi sempre scrivere via email.</p>
                        <h3>Funzioni che restano sul tuo dispositivo</h3>
                        <p>La lista delle opere, la preferenza per il tema chiaro o scuro e la scelta di non vedere l’invito a installare il sito sono salvate solo nel tuo browser. La foto che usi in «La tua parete» viene elaborata nel browser e non viene mai inviata.</p>
                    </section>

                    <section>
                        <h2>A chi arrivano i dati</h2>
                        <p>I dati tecnici sono trattati dai fornitori che ospitano il sito e il database (Netlify per le pagine, Neon per il database, con server a Francoforte, nell’Unione europea), che agiscono per conto del titolare. Questi fornitori possono trattare dati anche fuori dall’Unione europea; in quel caso il trasferimento avviene con le garanzie previste dagli artt. 44–49 GDPR, come le clausole contrattuali standard. I dati non sono venduti né usati per pubblicità o profilazione.</p>
                    </section>

                    <section>
                        <h2>I tuoi diritti</h2>
                        <p>Puoi chiedere di accedere ai tuoi dati, correggerli, cancellarli, limitarne il trattamento, opporti al trattamento basato sul legittimo interesse e riceverli in un formato portabile (artt. 15–22 GDPR). Scrivi a {contact}. Hai anche il diritto di presentare reclamo al <a href="https://www.garanteprivacy.it" target="_blank" rel="noopener noreferrer" className="gallery-accent underline underline-offset-4">Garante per la protezione dei dati personali</a>.</p>
                    </section>

                    <section>
                        <h2>Cookie</h2>
                        <p>Il sito non usa cookie di profilazione né cookie di terze parti. I dettagli sono nell’<Link href="/cookie-policy" className="gallery-accent underline underline-offset-4">informativa sui cookie</Link>.</p>
                    </section>

                    <p className="legal-updated">Ultimo aggiornamento: dicembre 2026</p>
                </div>
            </div>
        </div>
    );
}
