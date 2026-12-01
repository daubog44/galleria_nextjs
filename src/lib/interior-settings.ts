export const interiorRooms = {
    sideboard: { name: 'Parete con madia', image: 'madia', width: 3.40, x: .50, hangingLine: .63 },
    living: { name: 'Salotto', image: 'salotto', width: 3.35, x: .50, hangingLine: .60 },
    studio: { name: 'Studio', image: 'studio', width: 3.15, x: .55, hangingLine: .64 },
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
export const interiorAspect = 4 / 3;

export function roomImage(room: InteriorRoom, wall = false) {
    return `/interiors/${interiorRooms[room].image}${wall ? '-wall' : ''}.webp`;
}

export function paintingInRoom(room: InteriorRoom, dimensions: Dimensions | null, photoAspect: number) {
    const { width: roomWidth, x, hangingLine } = interiorRooms[room];
    const roomHeight = roomWidth / interiorAspect;
    const width = dimensions ? dimensions.width / 100 : Math.min(.95, .83 * photoAspect);
    const height = dimensions ? dimensions.height / 100 : Math.min(.83, .95 / photoAspect);
    const centre = Math.max(height / roomHeight / 2 + .03, Math.min(.42, hangingLine - height / roomHeight / 2));
    return { width, height, roomHeight, roomWidth, centre, x };
}
