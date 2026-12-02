import InkRule from './InkRule';

// Public-domain words from the painters Gianmi's work speaks with. Translations from the originals.
export const artQuotes = {
    cezanne: {
        text: 'Trattare la natura attraverso il cilindro, la sfera, il cono.',
        author: 'Paul Cézanne',
        source: 'lettera a Émile Bernard, 1904',
    },
    klee: {
        text: 'L’arte non riproduce il visibile, ma rende visibile.',
        author: 'Paul Klee',
        source: 'Confessione creatrice, 1920',
    },
    kandinsky: {
        text: 'Il colore è il tasto, l’occhio il martelletto, l’anima è il pianoforte dalle molte corde.',
        author: 'Vasilij Kandinskij',
        source: 'Lo spirituale nell’arte, 1911',
    },
} as const;

export default function ArtQuote({ name, className = '' }: { name: keyof typeof artQuotes; className?: string }) {
    const quote = artQuotes[name];
    return (
        <figure className={`art-quote ${className}`}>
            <blockquote>«{quote.text}»</blockquote>
            <InkRule variant={2} className="art-quote-rule" />
            <figcaption><strong>{quote.author}</strong>, <cite>{quote.source}</cite></figcaption>
        </figure>
    );
}
