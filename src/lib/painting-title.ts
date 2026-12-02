// Caption for paintings that do not yet have a title in the catalog.
const catalogCaptions: Readonly<Partial<Record<number, string>>> = {
    189: 'Due figure tra i cubi azzurri',
    190: 'Spirali sul fondo scuro',
    191: 'Geometrie di città',
    192: 'Tre figure sulla spiaggia',
    193: 'Adamo ed Eva nella doppia elica',
    194: 'Colori come in una vetrata',
    195: 'Forme sospese nel nero',
    196: 'Figura fluttuante',
    197: 'Frammenti d’ocra nel buio',
    198: 'Danza di forme e colori',
    199: 'Figura dorata tra le schegge',
    200: 'Intreccio in verde',
    201: 'Torso in tensione',
    202: 'Torre di contenitori',
    203: 'Mani nel buio',
    204: 'Corpi in rosso e arancio',
    205: 'Frammenti tra verde e arancio',
    206: 'Frammenti di blu e bianco',
    207: 'Figura turchese tra le bende',
    208: 'Figura d’ocra tra le foglie',
    209: 'Paesaggio urbano scomposto',
    210: 'Due figure e un teschio',
    211: 'Griglia in verde e arancio',
    212: 'Forme d’ocra in risalita',
    213: 'Cavallo rampante',
    214: 'Figure tra schegge rosse',
    215: 'Ciminiere e filo spinato',
    216: 'Figura raccolta nel verde',
    217: 'Figura tra schegge bianche e blu',
    218: 'Squalo e colomba',
    219: 'Forme arancioni sul blu',
    220: 'Figura in pannelli verdi',
    221: 'Figura rannicchiata nell’ocra',
    222: 'La chiave tra le sbarre',
    223: 'Movimento in verde lime',
    224: 'Cilindri, coni e sfere',
    225: 'Tralcio azzurro e grappoli',
    226: 'Profilo in cremisi',
    227: 'Figura arancione con la testa tra le mani',
    228: 'Figura in blu ceruleo',
    229: 'Figura seduta a blocchi di colore',
    230: 'Vortice di colori',
    231: 'Anatomie d’ocra',
    232: 'Forme tra linee nere',
    233: 'Busto con la testa bendata',
    234: 'Figura sospesa a blocchi',
    235: 'Figura gialla e verde su fondo a bande',
    236: 'Schegge di blu, arancio e rosso',
    237: 'Frammenti tra linee scure',
    238: 'Figure in movimento',
    239: 'Campo di fiori stilizzati',
    240: 'Forma sinuosa in arancio',
    241: 'Groviglio di linee nei toni della terra',
    242: 'Frammenti in corsa',
    243: 'Madre in arancio con bambino',
    244: 'Madre e bambino in verde e giallo',
    245: 'Cinque strutture verticali',
    246: 'Figura in tasselli',
    247: 'Paesaggio in schegge blu e verdi',
    248: 'Ovali chiari sul blu cobalto',
    249: 'Forme avvolte in arancio e verde',
    250: 'Figura in verde su rosso e ciano',
    251: 'Ossa e pesce tra i frammenti',
    252: 'Quattro figure incatenate',
    253: 'Forma verde su fondo ocra',
    254: 'Oggetti quotidiani in frammenti',
    255: 'Pila di forme cilindriche',
    256: 'Città sopra il ponte',
    257: 'Città in giallo e arancio',
    258: 'Figura rosa tra arti meccanici',
    259: 'Volto in tasselli',
    260: 'Figure segmentate sul blu',
    261: 'Figure intrecciate a forme meccaniche',
    262: 'Gallo geometrico',
    263: 'Figura con cappello e megafono',
    264: 'Grattacieli a mosaico',
    265: 'Mosaico di forme organiche',
    266: 'Figure intrecciate in grigio',
    267: 'Sfera di gemme e viticci',
    268: 'Intreccio di forme organiche',
    269: 'Nodo verde sul rosso',
    270: 'Oggetti in composizione surreale',
    271: 'Natura morta con bottiglie e frutti',
    272: 'Figura in blu e giallo',
    273: 'Figura pensierosa',
    274: 'Anatomie in viola, blu e arancio',
    275: 'Volto con mascherina azzurra',
    276: 'Accumulo di forme geometriche',
    277: 'Forme tubolari a colori accesi',
    278: 'Frammenti in verde e arancio',
    279: 'Figura accovacciata a colori',
    280: 'Pila di cilindri blu',
    281: 'Bottiglie intrecciate',
    282: 'Cilindri in verde, arancio e giallo',
    285: 'Sfera sospesa e barchetta di carta',
    286: 'Cilindri iridescenti',
    287: 'Volumi in rosso, giallo e blu',
    288: 'Ovali sospesi',
    289: 'Cerchi e cilindri a colori',
};

type PaintingTitleFields = {
    id: number;
    title: string | null;
    seoTitle: string | null;
};

function configuredSeoTitle(painting: PaintingTitleFields) {
    const title = painting.seoTitle?.trim();
    // Some artwork records still carry the artist's biography metadata.
    return title && !/\bbiografia\b/i.test(title) ? title : undefined;
}

export function paintingDisplayTitle(painting: PaintingTitleFields) {
    return painting.title?.trim() || catalogCaptions[painting.id] || configuredSeoTitle(painting)
        || `Opera di Gianmi n. ${painting.id}`;
}

export function paintingSearchTitle(painting: PaintingTitleFields) {
    return configuredSeoTitle(painting) || `${paintingDisplayTitle(painting)} | Galleria Gianmi`;
}

// A meta title for artworks that have none: the richest form that fits Google's ~60 characters.
// Returns null when the artwork has no real title yet, so a placeholder never becomes its name.
export function artworkName(painting: PaintingTitleFields) {
    return painting.title?.trim() || catalogCaptions[painting.id] || null;
}

export function artworkMetaTitle(painting: PaintingTitleFields) {
    const name = artworkName(painting);
    if (!name) return null;
    return [`${name} – dipinto di Gianmario Ferrari`, `${name} – dipinto di Gianmi`, `${name} | Galleria Gianmi`]
        .find(option => option.length <= 60) ?? name.slice(0, 60);
}
