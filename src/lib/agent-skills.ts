import { createHash } from 'node:crypto';
import { absoluteUrl, ARTIST_NAME, SITE_NAME } from '@/lib/seo';

// One skill for agents helping someone look for, or buy, a painting by Gianmi.
export const skills = {
    'galleria-gianmi': {
        description: `Consultare le opere di ${ARTIST_NAME} (Gianmi) su ${SITE_NAME}: cercare per tema, colore o formato e chiedere informazioni all’artista.`,
        body: () => `---
name: galleria-gianmi
description: Consultare le opere di ${ARTIST_NAME} (Gianmi) su ${SITE_NAME}: cercare per tema, colore o formato e chiedere informazioni all’artista.
---

# ${SITE_NAME}

Galleria online del pittore ${ARTIST_NAME}, in arte Gianmi, di Borghetto Lodigiano (Lodi). Le opere si acquistano in trattativa diretta con l’artista: il sito non ha carrello né pagamenti.

## Trovare un’opera

1. Cerca con \`GET ${absoluteUrl('/.well-known/search')}?q={parole}\` (risposta in Markdown).
2. Filtra per colore con \`GET ${absoluteUrl('/api/opere/colore')}/{rossi|arancio|gialli|verdi|blu|viola}\` o per formato con \`GET ${absoluteUrl('/api/opere/formato')}/{verticali|orizzontali|quadrati}\` (JSON, specifica in ${absoluteUrl('/api/openapi.json')}).
3. Ogni scheda \`/opera/{slug}\` si può leggere in Markdown chiedendola con \`Accept: text/markdown\`; c’è anche una scheda PDF in \`/opera/{slug}/scheda.pdf\`.
4. Tutto il catalogo in un file: ${absoluteUrl('/llms-full.txt')}.

## Chiedere informazioni o acquistare

- Riporta stato, misure e prezzo così come compaiono nella scheda: se il prezzo è «su richiesta», non stimarlo.
- Per disponibilità, prezzo o visita in studio indirizza la persona ai contatti dell’artista: ${absoluteUrl('/contatti')}.
- Non inviare messaggi a nome della persona senza il suo consenso.
`,
    },
} as const;

export type SkillName = keyof typeof skills;

export function skillDigest(name: SkillName) {
    return 'sha256:' + createHash('sha256').update(skills[name].body()).digest('hex');
}
