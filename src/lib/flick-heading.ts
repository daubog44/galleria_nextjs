// Where a quick flick through the artworks is heading. It outlives the dialog's content: when a page arrives
// while the visitor has already moved further, the new page picks up the flick instead of showing a work
// already left behind. Opening an artwork any other way forgets it.
export const flickHeading: { current: { href: string; from: 'prev' | 'next'; at: number } | null } = { current: null };
