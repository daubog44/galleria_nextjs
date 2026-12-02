// Look and layout of the public site, editable in the back office ("Aspetto del sito").
export const accentChoices = {
    oltremare: { name: 'Blu oltremare', light: '#1d4fc4', dark: '#8db0ff' },
    cadmio: { name: 'Rosso cadmio', light: '#b3261e', dark: '#ff8f78' },
    verde: { name: 'Verde smeraldo', light: '#1f7a45', dark: '#7fd6a1' },
    viola: { name: 'Viola', light: '#6b3fa0', dark: '#c4a3ee' },
    inchiostro: { name: 'Inchiostro', light: '#141414', dark: '#f4f4f1' },
} as const;

export type Appearance = {
    accent: keyof typeof accentChoices;
    theme: 'system' | 'light' | 'dark';
    columns: 2 | 3 | 4;
    wall: boolean;
    frames: 'drawn' | 'contour' | 'none';
    swatches: boolean;
    colourFilter: boolean;
    heroShapes: boolean;
    paintedTitle: boolean;
    quotes: boolean;
    promise: boolean;
    motion: 'full' | 'reduced';
};

export const defaultAppearance: Appearance = {
    accent: 'oltremare', theme: 'system', columns: 3, wall: true, frames: 'drawn', swatches: true,
    colourFilter: true, heroShapes: true, paintedTitle: true, quotes: true, promise: true, motion: 'full',
};

const booleans = ['wall', 'swatches', 'colourFilter', 'heroShapes', 'paintedTitle', 'quotes', 'promise'] as const;

// Unknown or missing values fall back to the defaults, so an old or partial setting never breaks the site.
export function normaliseAppearance(value: unknown): Appearance {
    const input = value && typeof value === 'object' ? value as Record<string, unknown> : {};
    const result: Appearance = { ...defaultAppearance };
    if (typeof input.accent === 'string' && input.accent in accentChoices) result.accent = input.accent as Appearance['accent'];
    if (input.theme === 'system' || input.theme === 'light' || input.theme === 'dark') result.theme = input.theme;
    if (input.columns === 2 || input.columns === 3 || input.columns === 4) result.columns = input.columns;
    if (input.motion === 'full' || input.motion === 'reduced') result.motion = input.motion;
    if (input.frames === 'drawn' || input.frames === 'contour' || input.frames === 'none') result.frames = input.frames;
    else if (typeof input.frames === 'boolean') result.frames = input.frames ? 'drawn' : 'contour';
    for (const key of booleans) if (typeof input[key] === 'boolean') result[key] = input[key] as boolean;
    return result;
}

export const frameChoices = {
    drawn: 'Disegnate a mano, diverse per ogni opera',
    contour: 'Contorno nero regolare, come prima',
    none: 'Nessuna cornice',
} as const;
