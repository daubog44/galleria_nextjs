import type { Metadata } from 'next';
import Link from 'next/link';
import PublicPageHeading from '@/components/PublicPageHeading';
import { pageMetadata, SITE_NAME } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
    path: '/cookie-policy',
    title: `Cookie Policy | ${SITE_NAME}`,
    description: 'Il sito non usa cookie di profilazione né di terze parti: ecco cosa viene salvato nel tuo browser e perché.',
});

export default function CookiePolicyPage() {
    return (
        <div className="gallery-page min-h-screen">
            <div className="gallery-shell pb-20">
                <PublicPageHeading title="Cookie policy" subtitle="Cosa salva il sito nel tuo browser, e perché non serve chiederti il consenso." />
                <div className="legal-text">
                    <section>
                        <h2>In breve</h2>
                        <p>Per chi visita la galleria il sito non usa cookie di profilazione, pubblicitari o di terze parti. Per questo non trovi un banner per il consenso.</p>
                    </section>

                    <section>
                        <h2>Cosa resta nel tuo browser</h2>
                        <p>Alcune scelte che fai vengono salvate nella memoria locale del browser (localStorage) e non vengono inviate al sito:</p>
                        <ul>
                            <li>la preferenza per il tema chiaro o scuro;</li>
                            <li>la lista delle opere che hai aggiunto con «Aggiungi alla lista»;</li>
                            <li>la scelta di non vedere più l’invito a installare il sito sul telefono.</li>
                        </ul>
                        <p>Servono solo a farti trovare il sito come l’hai lasciato. Puoi cancellarle dalle impostazioni del browser in qualsiasi momento.</p>
                    </section>

                    <section>
                        <h2>Statistiche senza cookie</h2>
                        <p>Le statistiche di visita sono raccolte con Umami, installato su un server del titolare. Umami non usa cookie, non conserva l’indirizzo IP e mostra solo dati aggregati, come il numero di visite a una pagina.</p>
                    </section>

                    <section>
                        <h2>Area riservata</h2>
                        <p>Solo chi gestisce la galleria, accedendo al pannello di amministrazione, riceve un cookie tecnico di sessione necessario per restare collegato.</p>
                    </section>

                    <section>
                        <h2>Link esterni</h2>
                        <p>I pulsanti WhatsApp e i link ai social portano a servizi di terzi, che applicano le proprie regole quando li apri. Prima di aprirli il sito non carica nulla da questi servizi.</p>
                    </section>

                    <section>
                        <h2>Più informazioni</h2>
                        <p>Come vengono trattati i dati è spiegato nell’<Link href="/privacy" className="gallery-accent underline underline-offset-4">informativa privacy</Link>.</p>
                    </section>

                    <p className="legal-updated">Ultimo aggiornamento: dicembre 2026</p>
                </div>
            </div>
        </div>
    );
}
