// Editorial notes for critical texts, kept beside the content stored in the database.
const notes: Record<string, { author?: string; disclosure?: string }> = {
    'pennellate-di-verit': {
        author: 'Darius Bogdan',
        disclosure: 'L’autore ha un legame personale con l’artista.',
    },
};

export function reviewAuthor(review: { slug: string | null; author: string | null }) {
    return (review.slug && notes[review.slug]?.author) || review.author;
}

export function reviewDisclosure(slug: string | null) {
    return (slug && notes[slug]?.disclosure) || null;
}
