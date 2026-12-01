export const interiorRooms = {
    sideboard: { name: 'Parete con madia' },
    living: { name: 'Salotto' },
    studio: { name: 'Studio' },
} as const;

export const interiorPalettes = {
    walnut: { name: 'Calce', wall: '#e5d6bd' },
    natural: { name: 'Gesso', wall: '#f1ede4' },
    sage: { name: 'Salvia', wall: '#a1ac94' },
    slate: { name: 'Ardesia', wall: '#566371' },
} as const;

export type Dimensions = { width: number; height: number };
export type InteriorRoom = keyof typeof interiorRooms;
export type InteriorSettings = {
    room: InteriorRoom;
    palette: keyof typeof interiorPalettes;
    wall: string | null;
};

export const defaultInterior: InteriorSettings = { room: 'sideboard', palette: 'walnut', wall: null };
export const interiorAngle = { initial: -12, max: 34 };

export function artworkSize(dimensions: Dimensions | null, photoAspect: number) {
    return dimensions
        ? { width: dimensions.width / 100, height: dimensions.height / 100 }
        : { width: Math.min(.95, .83 * photoAspect), height: Math.min(.83, .95 / photoAspect) };
}
