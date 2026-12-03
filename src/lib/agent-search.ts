import { getPaintings } from '@/app/actions';
import { getBiographyMarkdown } from '@/lib/ai-content';
import { artworkEntry } from '@/lib/page-markdown';
import { paintingDescription } from '@/lib/seo';
import { paintingDisplayTitle } from '@/lib/painting-title';
import { getPublishedPress } from '@/lib/press-sources';
import { absoluteUrl } from '@/lib/seo';

// Site search for agents: plain keyword scoring over cached data, so it never costs a database read.

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const stop = new Set(['il', 'lo', 'la', 'i', 'gli', 'le', 'un', 'una', 'di', 'da', 'del', 'della', 'dei', 'delle', 'con', 'per', 'e', 'a', 'in', 'su', 'che', 'quadro', 'quadri', 'opera', 'opere', 'dipinto', 'dipinti', 'gianmi']);

export function terms(query: string) {
    return fold(query).split(/[^\p{L}\p{N}]+/u).filter(term => term.length > 1 && !stop.has(term));
}

export function score(text: string, words: string[], title = '') {
    const body = fold(text), heading = fold(title);
    return words.reduce((total, word) => total + (heading.includes(word) ? 3 : 0) + (body.includes(word) ? 1 : 0), 0);
}

export async function searchMarkdown(query: string) {
    const words = terms(query);
    const [{ data: works }, biography, press] = await Promise.all([getPaintings(1, 1000), getBiographyMarkdown(), getPublishedPress().catch(() => [])]);
    const results: { score: number; text: string }[] = [];
    for (const work of works) {
        const title = paintingDisplayTitle(work);
        const text = [title, paintingDescription(work), work.medium, work.support, work.year, work.seoDescription].filter(Boolean).join(' ');
        const points = score(text, words, title);
        if (points) results.push({ score: points, text: artworkEntry(work) });
    }
    for (const entry of press) {
        const points = score(`${entry.publication} ${entry.description} ${entry.year ?? ''}`, words, entry.title);
        if (points) results.push({ score: points, text: `### [${entry.title}](${entry.url})\n\nRassegna stampa: ${entry.publication}${entry.year ? `, ${entry.year}` : ''}. ${entry.description}` });
    }
    for (const paragraph of biography.split(/\n\s*\n/)) {
        const points = score(paragraph, words);
        if (points) results.push({ score: points, text: `### [Biografia](${absoluteUrl('/biografia')})\n\n${paragraph.trim()}` });
    }
    const top = results.sort((a, b) => b.score - a.score).slice(0, 12);
    return `# Search results for: "${query.replace(/"/g, '\'')}"\n\n${top.length
        ? top.map(result => result.text).join('\n\n')
        : `Nessun risultato. Il catalogo completo è su ${absoluteUrl('/llms-full.txt')}.`}\n`;
}
