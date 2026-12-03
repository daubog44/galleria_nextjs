// Plain keyword matching for the gallery and agent search: accents folded, filler words dropped.

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const stop = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'una', 'di', 'da', 'del', 'della', 'dei', 'delle', 'con', 'per', 'e', 'a', 'in', 'su', 'che', 'quadro', 'quadri', 'opera', 'opere', 'dipinto', 'dipinti', 'gianmi']);

export function terms(query: string) {
    // A light stem (drop the final vowel) so "rosso" also finds "rossi" and "rosse", "figura" "figure".
    return fold(query).split(/[^\p{L}\p{N}]+/u).filter(term => term.length > 1 && !stop.has(term))
        .map(term => term.length > 4 && /[aeio]$/.test(term) ? term.slice(0, -1) : term);
}

export function score(text: string, words: string[], title = '') {
    const body = fold(text), heading = fold(title);
    return words.reduce((total, word) => total + (heading.includes(word) ? 3 : 0) + (body.includes(word) ? 1 : 0), 0);
}
