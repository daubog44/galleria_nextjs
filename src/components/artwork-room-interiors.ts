import {
    Box3, CanvasTexture, EquirectangularReflectionMapping, Group, Mesh, MeshBasicMaterial,
    MeshStandardMaterial, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3,
    type BufferGeometry, type Material,
} from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { InteriorRoom } from '@/lib/interior-settings';

const path = '/interiors';
const assets = {
    // Compressed Poly Haven meshes, plus the studio desk with Poly Haven oak veneer. Positions are in metres.
    sideboard: [
        { name: 'madia', width: 2.06, depth: .41, height: .83, at: [0, 0, .34] },
        { name: 'ciotola', width: .32, at: [.65, .83, .35] },
        { name: 'pianta', width: .43, height: .44, at: [-.69, .83, .34], turn: .18 },
    ],
    living: [
        { name: 'divano', width: 2.3, depth: .89, height: .90, at: [0, 0, .66] },
        { name: 'tavolino', width: .57, height: .49, at: [1.50, 0, .86], turn: -.14 },
        { name: 'ciotola', width: .27, at: [1.51, .49, .85] },
        { name: 'pianta', width: .65, height: .89, at: [-1.61, 0, .56], turn: -.55 },
    ],
    studio: [
        { name: 'scrivania-linea', width: 1.72, depth: .66, height: .75, at: [.04, 0, .49] },
        { name: 'sedia', width: .47, height: .87, at: [.30, 0, 1.05], turn: 2.72 },
        { name: 'lampada', width: .29, height: .40, at: [.66, .75, .40], turn: -.23 },
        { name: 'pianta', width: .60, height: .81, at: [-1.43, 0, .49], turn: .85 },
    ],
} satisfies Record<InteriorRoom, { name: string; width: number; depth?: number; height?: number; at: [number, number, number]; turn?: number }[]>;

export function disposeRoomObject(group: Group) {
    const surfaces = new Set<Material>();
    const geometries = new Set<BufferGeometry>();
    group.traverse(object => {
        if (!(object instanceof Mesh)) return;
        geometries.add(object.geometry);
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) surfaces.add(material);
    });
    const textures = new Set<Texture>();
    for (const surface of surfaces) {
        for (const value of Object.values(surface)) if (value instanceof Texture) textures.add(value);
        surface.dispose();
    }
    for (const texture of textures) texture.dispose();
    for (const geometry of geometries) geometry.dispose();
}

export function createInteriorAssets(signal: AbortSignal) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const models = new Map<string, Promise<Group>>();
    // A model shared by scenes is loaded once. Clones share its geometry and textures.
    function model(name: string) {
        const cached = models.get(name);
        if (cached) return cached;
        const loading = loader.loadAsync(`${path}/models/${name}.glb`).then(({ scene }) => {
            if (signal.aborted) {
                disposeRoomObject(scene);
                signal.throwIfAborted();
            }
            return scene;
        });
        models.set(name, loading);
        return loading;
    }

    return {
        async load(room: InteriorRoom) {
            const group = new Group();
            await Promise.all(assets[room].map(async (item) => {
                const loaded = (await model(item.name)).clone(true);
                signal.throwIfAborted();
                const bounds = new Box3().setFromObject(loaded);
                const size = bounds.getSize(new Vector3());
                const centre = bounds.getCenter(new Vector3());
                loaded.position.sub(new Vector3(centre.x, bounds.min.y, centre.z));
                const itemGroup = new Group();
                itemGroup.add(loaded);
                const scale = item.width / size.x;
                itemGroup.scale.set(scale, item.height ? item.height / size.y : scale, item.depth ? item.depth / size.z : scale);
                itemGroup.position.set(...item.at);
                itemGroup.rotation.y = item.turn ?? 0;
                itemGroup.traverse(mesh => {
                    if (mesh instanceof Mesh) {
                        mesh.castShadow = true;
                        mesh.receiveShadow = true;
                    }
                });
                group.add(itemGroup);
            }));
            return group;
        },
        dispose() {
            for (const loading of models.values()) void loading.then(disposeRoomObject, () => undefined);
        },
    };
}

export async function loadInteriorSurfaces(signal: AbortSignal) {
    const loader = new TextureLoader();
    async function repeat(file: string, count: [number, number], colour = false) {
        const texture = await loader.loadAsync(`${path}/materials/${file}.webp`);
        texture.wrapS = texture.wrapT = RepeatWrapping;
        texture.repeat.set(...count);
        if (colour) texture.colorSpace = SRGBColorSpace;
        return texture;
    }

    const loaded = await Promise.allSettled([
        repeat('intonaco-color', [2.4, 1.5], true), repeat('intonaco-normal', [2.4, 1.5]),
        repeat('parquet-color', [3.65, 3.65], true), repeat('parquet-normal', [3.65, 3.65]),
        repeat('parquet-roughness', [3.65, 3.65]), repeat('lana-color', [3, 2], true),
        new HDRLoader().loadAsync(`${path}/materials/luce-studio.hdr`),
    ]);
    if (signal.aborted || loaded.some(result => result.status === 'rejected')) {
        for (const result of loaded) if (result.status === 'fulfilled') result.value.dispose();
        signal.throwIfAborted();
        throw new Error('Materiali dell’ambiente non disponibili.');
    }
    const [walls, plaster, oak, grain, roughness, wool, sky] = loaded.map(result => (result as PromiseFulfilledResult<Texture>).value);
    sky.mapping = EquirectangularReflectionMapping;
    return { walls, plaster, oak, grain, roughness, wool, sky };
}

function rounded(group: Group, size: [number, number, number], at: [number, number, number], surface: MeshStandardMaterial, radius = .008) {
    const mesh = new Mesh(new RoundedBoxGeometry(...size, 2, radius), surface);
    mesh.position.set(...at);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
}

export function interiorArchitecture(maps: Awaited<ReturnType<typeof loadInteriorSurfaces>>) {
    const shell = new Group();
    const wall = new MeshStandardMaterial({ color: '#e5d6bd', map: maps.walls, normalMap: maps.plaster, normalScale: new Vector2(.27, .27), roughness: .88 });
    const floor = new MeshStandardMaterial({ color: '#d3b99e', map: maps.oak, normalMap: maps.grain, roughnessMap: maps.roughness, roughness: .85 });
    const trim = new MeshStandardMaterial({ color: '#d3c9b9', roughness: .63 });
    const sill = new MeshStandardMaterial({ color: '#c4bcb0', roughness: .74 });
    const sky = new MeshBasicMaterial({ color: '#eef4ff', toneMapped: false });
    const roomFloor = new Mesh(new PlaneGeometry(5.5, 6), floor);
    roomFloor.rotation.x = -Math.PI / 2;
    roomFloor.position.z = 3;
    roomFloor.receiveShadow = true;
    shell.add(roomFloor);

    // Left return has a real opening, reveal and separate timber window frame.
    rounded(shell, [5.50, 3.55, .13], [0, 1.775, -.065], wall);
    const windowSurround = [
        rounded(shell, [.16, 3.55, .75], [-2.74, 1.775, .375], wall),
        rounded(shell, [.16, 3.55, 3.10], [-2.74, 1.775, 4.65], wall),
        rounded(shell, [.16, .54, 2.50], [-2.74, .27, 1.90], wall),
        rounded(shell, [.16, .76, 2.50], [-2.74, 3.17, 1.90], wall),
    ];
    rounded(shell, [.16, 3.55, 6], [2.74, 1.775, 3], wall);
    rounded(shell, [5.48, .096, .029], [0, .048, .015], trim);
    for (const x of [-2.635, 2.635]) {
        rounded(shell, [.033, .096, 5.97], [x, .048, 3], trim);
    }
    rounded(shell, [.27, .067, 2.51], [-2.70, .545, 1.90], sill);
    for (const z of [.735, 1.92, 3.08]) {
        windowSurround.push(rounded(shell, [.053, 2.19, .053], [-2.79, 1.66, z], trim));
    }
    for (const y of [.57, 1.40, 2.75]) {
        windowSurround.push(rounded(shell, [.053, .049, 2.38], [-2.79, y, 1.91], trim));
    }
    for (const piece of windowSurround) piece.castShadow = true;
    const daylight = new Mesh(new PlaneGeometry(4, 3.5), sky);
    daylight.rotation.y = Math.PI / 2;
    daylight.position.set(-2.87, 1.75, 1.9);
    shell.add(daylight);

    const decorations = new Map<InteriorRoom, Group>();
    for (const room of ['sideboard', 'living', 'studio'] as const) {
        const group = new Group();
        const rug = new MeshStandardMaterial({
            color: room === 'living' ? '#c1ab96' : '#aa947c', map: maps.wool, roughness: 1,
        });
        if (room !== 'sideboard') {
            rounded(group, [room === 'living' ? 3.25 : 2.55, .018, 2.10], [.12, .012, 1.37], rug, .008);
        } else {
            rug.dispose();
        }
        if (room === 'studio') {
            const pages = new MeshStandardMaterial({ color: '#ddd0b6', roughness: .96 });
            const olive = new MeshStandardMaterial({ color: '#455440', map: maps.wool, roughness: .93 });
            const sienna = new MeshStandardMaterial({ color: '#7e523e', map: maps.wool, roughness: .91 });
            for (const [index, cover] of [olive, sienna].entries()) {
                const book = new Group();
                const width = .30 - index * .038;
                rounded(book, [width - .011, .026, .18], [0, .017, 0], pages, .002);
                for (const y of [.002, .033]) rounded(book, [width, .004, .188], [0, y, 0], cover, .001);
                rounded(book, [width, .035, .006], [0, .018, -.093], cover, .002);
                book.position.set(-.50 + index * .035, .75 + index * .035, .55);
                book.rotation.y = index ? -.12 : .08;
                group.add(book);
            }
        }
        decorations.set(room, group);
    }

    return { shell, wall, decorations };
}

export function contactShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const brush = canvas.getContext('2d')!;
    const fade = brush.createRadialGradient(48, 48, 7, 48, 48, 46);
    fade.addColorStop(0, 'rgba(27,18,12,.52)');
    fade.addColorStop(.52, 'rgba(27,18,12,.28)');
    fade.addColorStop(1, 'rgba(27,18,12,0)');
    brush.fillStyle = fade;
    brush.fillRect(0, 0, 96, 96);
    return new CanvasTexture(canvas);
}
