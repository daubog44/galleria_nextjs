// Facts from published exhibition notices and critical texts. Each entry keeps its public source.

export type Exhibition = {
    year: string;
    title: string;
    kind: 'personale' | 'collettiva' | 'mostra';
    venue: string;
    detail?: string;
    source: { label: string; url: string };
};

export const exhibitions: Exhibition[] = [
    {
        year: '2014',
        title: 'Oltre il muro',
        kind: 'personale',
        venue: 'I.I.S. Cesaris, Casalpusterlengo',
        detail: 'Dal 18 marzo al 5 maggio 2014, a cura di Amedeo Anelli, per il cinquantenario dell’istituto.',
        source: { label: 'Artribune', url: 'https://www.artribune.com/mostre-evento-arte/gianmario-ferrari-oltre-il-muro/' },
    },
    {
        year: '2013',
        title: 'Per i 50 anni del Cesaris',
        kind: 'collettiva',
        venue: 'I.I.S. Cesaris, Casalpusterlengo',
        detail: 'Dodicesima edizione del ciclo «Cesaris per le Arti Visive», a cura di Amedeo Anelli.',
        source: { label: 'Artribune', url: 'https://www.artribune.com/mostre-evento-arte/per-i-50-anni-del-cesaris/' },
    },
    {
        year: '2013',
        title: 'Gong. Percorsi dell’arte contemporanea',
        kind: 'collettiva',
        venue: 'Castello di Fombio',
        detail: 'A cura di Amedeo Anelli.',
        source: { label: 'forme 70’', url: 'https://formesettanta.wordpress.com/2013/05/25/a-fombio-gong-percorsi-di-arte-contemporanea/' },
    },
    {
        year: '2013',
        title: 'Mutazioni',
        kind: 'mostra',
        venue: 'Biblioteca di Borghetto Lodigiano',
        source: { label: 'Artribune', url: 'https://www.artribune.com/mostre-evento-arte/gianmario-ferrari-oltre-il-muro/' },
    },
    {
        year: '2012',
        title: 'Un anno dopo l’altro. Orizzonti d’arte',
        kind: 'collettiva',
        venue: 'I.I.S. Cesaris, Casalpusterlengo',
        detail: 'Dal 5 dicembre 2012 al 6 febbraio 2013, undicesima edizione del ciclo «Cesaris per le Arti Visive», a cura di Amedeo Anelli.',
        source: { label: 'Artribune', url: 'https://www.artribune.com/mostre-evento-arte/un-anno-dopo-laltro-orizzonti-darte/' },
    },
];

export type CriticalNote = {
    quote: string;
    author: string;
    context: string;
    href: string;
    external?: boolean;
};

export const criticalNotes: CriticalNote[] = [
    {
        quote: 'Scomposizione e ricomposizione di figure e di corpi e corporeità. Dal corpo grande al corpo parcellizzato.',
        author: 'Amedeo Anelli',
        context: 'curatore della mostra «Oltre il muro», 2014',
        href: '/stile/oltre-il-muro-della-cronaca',
    },
    {
        quote: 'Ferrari provoca onde di forme e segni che sembrano nascere da un processo di scrittura ipnotica.',
        author: 'Aldo Caserini',
        context: 'forme 70’, 2014',
        href: 'https://formesettanta.wordpress.com/2014/03/14/gianmario-ferrari-percorsi-e-attraversamenti/',
        external: true,
    },
    {
        quote: 'Nella pittura di questi ultimi tempi di Ferrari s’ibridano due tradizioni principali con esiti originali.',
        author: 'I corpi scomposti di Ferrari',
        context: 'sulla personale «La scomposizione dei corpi», Biblioteca di Borghetto Lodigiano',
        href: '/stile/i-corpi-scomposti-di-ferrari',
    },
];
