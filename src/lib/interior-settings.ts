export const interiorRooms = {
    sideboard: 'Parete con madia',
    living: 'Salotto',
    studio: 'Studio',
} as const;

export const interiorPalettes = {
    walnut: { name: 'Calce e noce', wall: '#e5d6bd', floor: '#e7cdb3', wood: '#a28365', fabric: '#d8c8a9', accent: '#875e49' },
    natural: { name: 'Gesso e rovere', wall: '#eae6db', floor: '#efdbba', wood: '#c4a372', fabric: '#d9d4c9', accent: '#687666' },
    sage: { name: 'Salvia e lino', wall: '#a1ac94', floor: '#ddceb7', wood: '#9e7857', fabric: '#e0cfb4', accent: '#34584a' },
    slate: { name: 'Ardesia e cuoio', wall: '#566371', floor: '#b8a489', wood: '#775740', fabric: '#b98563', accent: '#dbc7a8' },
} as const;

export type Dimensions = { width: number; height: number };
export type InteriorSettings = {
    room: keyof typeof interiorRooms;
    palette: keyof typeof interiorPalettes;
    wall: string | null;
    measurements: Dimensions | null;
};

export const defaultInterior: InteriorSettings = { room: 'sideboard', palette: 'walnut', wall: null, measurements: null };
