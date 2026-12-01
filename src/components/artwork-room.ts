import {
    ACESFilmicToneMapping, BoxGeometry, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight,
    LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap,
    PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture, Vector2, WebGPUCoordinateSystem, WebGPURenderer,
} from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { interiorPalettes, type Dimensions, type InteriorSettings } from '@/lib/interior-settings';

function photoTexture(photo: HTMLImageElement, [left, top, width, height]: [number, number, number, number], neutral = false) {
    const sourceWidth = photo.naturalWidth * width;
    const sourceHeight = photo.naturalHeight * height;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sourceWidth);
    canvas.height = Math.round(sourceHeight);
    const brush = canvas.getContext('2d');
    if (!brush) return null;
    if (neutral) brush.filter = 'grayscale(1)';
    brush.drawImage(photo, photo.naturalWidth * left, photo.naturalHeight * top,
        sourceWidth, sourceHeight, 0, 0, canvas.width, canvas.height);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

export async function createArtworkRoom(
    canvas: HTMLCanvasElement,
    image: HTMLImageElement,
    backdrop: HTMLImageElement,
    dimensions: Dimensions | null,
    initialSettings: InteriorSettings,
    signal: AbortSignal,
    onUnavailable: () => void,
) {
    const renderer = new WebGPURenderer({
        canvas, antialias: true, alpha: false, powerPreference: 'low-power',
        forceWebGL: !('gpu' in navigator),
    });
    renderer.onDeviceLost = onUnavailable;
    renderer.onError = onUnavailable;
    try {
        await renderer.init();
        signal.throwIfAborted();
    } catch (error) {
        void renderer.dispose().catch(() => undefined);
        throw error;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;

    const scene = new Scene();
    scene.background = new Color('#bda887');
    const camera = new PerspectiveCamera(38, 1, .05, 32);
    // Reuse the plaster, walnut and oak from the gallery's interior photograph on the 3D surfaces.
    const plaster = photoTexture(backdrop, [0, 0, 1, .685], true);
    const walnut = photoTexture(backdrop, [.115, .774, .772, .148]);
    const oak = photoTexture(backdrop, [.025, .955, .95, .045]);
    plaster?.repeat.set(1.62, 1);
    if (plaster) plaster.offset.x = -.3;
    const material = (color: string, map: Texture | null = null) => new MeshStandardMaterial({ color, map, roughness: .86 });
    const materials = {
        wall: material('#f7efe0', plaster),
        floor: material('#e7cdb3', oak),
        walnut: material('#a28365', walnut),
        doors: material('#ede1d1', walnut),
        plinth: material('#3e2920'),
        book: material('#875e49'),
        paper: material('#e2cfad'),
        ceramic: material('#bda17e'),
        canvas: material('#594a3a'),
        fabric: material('#d8c8a9'),
        cushion: material('#875e49'),
        metal: material('#37332e'),
    };

    function place(parent: Group | Scene, geometry: BoxGeometry | PlaneGeometry, position: [number, number, number],
        surface: MeshStandardMaterial, castsShadow = true) {
        const mesh = new Mesh(geometry, surface);
        mesh.position.set(...position);
        mesh.castShadow = castsShadow;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    }

    scene.add(new HemisphereLight('#fff8eb', '#b59a79', 1.88));
    const daylight = new DirectionalLight('#fff3dd', 1.75);
    daylight.position.set(-3.1, 4.2, 3.6);
    daylight.target.position.set(.1, 1, 0);
    daylight.castShadow = true;
    daylight.shadow.autoUpdate = false;
    daylight.shadow.needsUpdate = true;
    daylight.shadow.mapSize.set(1024, 1024);
    daylight.shadow.camera.left = -3.1;
    daylight.shadow.camera.right = 3.1;
    daylight.shadow.camera.top = 2.6;
    daylight.shadow.camera.bottom = -2.6;
    daylight.shadow.camera.far = 12;
    daylight.shadow.normalBias = .008;
    daylight.shadow.radius = 3;
    scene.add(daylight, daylight.target);

    // All the geometry is in metres. The sideboard is 1.8 m wide.
    place(scene, new PlaneGeometry(7, 4.25), [.6, 2.125, 0], materials.wall, false);
    const floor = place(scene, new PlaneGeometry(8, 8), [0, 0, 4], materials.floor, false);
    floor.rotation.x = -Math.PI / 2;

    const sideboard = new Group();
    sideboard.position.z = .27;
    place(sideboard, new RoundedBoxGeometry(1.8, .39, .44, 2, .009), [0, .262, 0], materials.walnut);
    place(sideboard, new PlaneGeometry(1.78, .345), [0, .255, .221], materials.doors, false);
    place(sideboard, new BoxGeometry(1.69, .065, .36), [0, .034, -.026], materials.plinth);
    place(sideboard, new RoundedBoxGeometry(.285, .032, .172, 2, .003), [.56, .473, .07], materials.paper).rotation.y = .07;
    place(sideboard, new RoundedBoxGeometry(.25, .026, .149, 2, .004), [.58, .50, .06], materials.book).rotation.y = -.08;
    const bowl = new Mesh(new LatheGeometry([
        [0, 0], [.05, 0], [.053, .012], [.089, .025], [.109, .057], [.114, .087], [.105, .088],
        [.1, .063], [.079, .04], [.045, .023], [0, .023],
    ].map(([x, y]) => new Vector2(x, y)), 44), materials.ceramic);
    bowl.position.set(-.63, .458, .05);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    sideboard.add(bowl);

    const living = new Group();
    const studio = new Group();
    const rooms = { sideboard, living, studio };
    const rounded = (parent: Group, size: [number, number, number], at: [number, number, number], surface: MeshStandardMaterial, radius: number) =>
        place(parent, new RoundedBoxGeometry(...size, 3, radius), at, surface);

    rounded(living, [1.95, .25, .68], [0, .28, .52], materials.fabric, .073);
    rounded(living, [1.8, .52, .22], [0, .58, .24], materials.fabric, .10);
    for (const side of [-1, 1]) {
        rounded(living, [.22, .39, .70], [side * .89, .43, .52], materials.fabric, .09);
        rounded(living, [.73, .13, .52], [side * .37, .45, .55], materials.fabric, .056);
        rounded(living, [.35, .39, .13], [side * .53, .64, .40], materials.cushion, .062).rotation.z = side * -.19;
        rounded(living, [.045, .13, .045], [side * .79, .10, .78], materials.metal, .008);
    }

    rounded(studio, [1.67, .052, .55], [0, .744, .36], materials.doors, .015);
    for (const x of [-.73, .73]) {
        for (const z of [.15, .55]) rounded(studio, [.046, .72, .046], [x, .36, z], materials.metal, .008);
        rounded(studio, [.045, .035, .42], [x, .15, .35], materials.metal, .007);
    }
    rounded(studio, [.33, .021, .24], [-.36, .782, .37], materials.metal, .008);
    rounded(studio, [.33, .214, .021], [-.36, .886, .257], materials.metal, .01).rotation.x = -.16;
    rounded(studio, [.26, .041, .17], [.5, .79, .34], materials.paper, .006);
    rounded(studio, [.22, .031, .145], [.47, .83, .33], materials.book, .006).rotation.y = .14;
    scene.add(...Object.values(rooms));

    const roomFurniture = {
        sideboard: { top: .55, centre: 1.15 },
        living: { top: .87, centre: 1.43 },
        studio: { top: 1.00, centre: 1.53 },
    };
    const imageRatio = image.naturalWidth / image.naturalHeight;
    let width = 0;
    let height = 0;
    let centreY = 0;
    const art = new Group();
    art.position.z = .024;
    const artBody = place(art, new BoxGeometry(1, 1, .034), [0, 0, 0], materials.canvas);
    const texture = new Texture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.getMaxAnisotropy());
    texture.needsUpdate = true;
    const artImage = new Mesh(
        new PlaneGeometry(1, 1),
        new MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    artImage.position.z = .018;
    art.add(artImage);
    scene.add(art);

    let angle = 0;
    let zoom = 1;
    let stageWidth = 0;
    let stageHeight = 0;
    function configure(settings: InteriorSettings) {
        const palette = interiorPalettes[settings.palette];
        materials.wall.color.set(settings.wall || palette.wall);
        materials.floor.color.set(palette.floor);
        materials.walnut.color.set(palette.wood);
        materials.doors.color.set(palette.wood).lerp(new Color('#ffffff'), .58);
        materials.fabric.color.set(palette.fabric);
        materials.cushion.color.set(palette.accent);
        materials.book.color.set(palette.accent);
        for (const room of Object.keys(rooms) as (keyof typeof rooms)[]) rooms[room].visible = room === settings.room;

        const size = dimensions || settings.measurements;
        width = size ? size.width / 100 : Math.min(.95, .83 * imageRatio);
        height = size ? size.height / 100 : Math.min(.83, .95 / imageRatio);
        const faceWidth = Math.min(width, height * imageRatio);
        const faceHeight = Math.min(height, width / imageRatio);
        artBody.scale.set(width, height, 1);
        artImage.scale.set(faceWidth, faceHeight, 1);
        const furniture = roomFurniture[settings.room];
        centreY = Math.max(furniture.centre, furniture.top + .15 + height / 2);
        art.position.y = centreY;
        daylight.shadow.needsUpdate = true;
    }
    configure(initialSettings);

    function frameScene() {
        const stage = canvas.parentElement;
        if (signal.aborted || !stage?.clientWidth || !stage.clientHeight) return false;
        const { clientWidth, clientHeight } = stage;
        if (stageWidth !== clientWidth || stageHeight !== clientHeight) {
            stageWidth = clientWidth;
            stageHeight = clientHeight;
            renderer.setSize(stageWidth, stageHeight, false);
        }
        camera.aspect = stageWidth / stageHeight;
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
        const frameWidth = Math.max(2.55, width + .58);
        const frameHeight = Math.max(2.35, centreY + height * .70 + .14);
        const span = 2 * Math.tan(camera.fov * Math.PI / 360);
        const distance = Math.max(frameHeight, frameWidth / camera.aspect) / span;
        const yaw = angle * Math.PI / 180;
        camera.position.set(distance * Math.sin(yaw), .89, distance * Math.cos(yaw));
        const framingY = Math.max(.70, centreY * .61);
        camera.lookAt(0, framingY + (centreY - framingY) * Math.min(1, zoom - 1), 0);
        return true;
    }

    let frame = 0;
    function scheduleRender() {
        if (frame || signal.aborted) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            if (frameScene()) renderer.render(scene, camera);
        });
    }
    const observer = new ResizeObserver(scheduleRender);
    function dispose() {
        observer.disconnect();
        cancelAnimationFrame(frame);
        scene.traverse(object => {
            if (object instanceof Mesh) object.geometry.dispose();
        });
        for (const surface of [...Object.values(materials), artImage.material]) surface.dispose();
        for (const map of [plaster, walnut, oak, texture]) map?.dispose();
        daylight.shadow.dispose();
        void renderer.dispose().catch(() => undefined);
    }

    try {
        if (!frameScene()) throw new Error('Vista 3D senza superficie di rendering.');
        await renderer.compileAsync(scene, camera);
        signal.throwIfAborted();
        if (!frameScene()) throw new Error('Vista 3D senza superficie di rendering.');
        renderer.render(scene, camera);
        // WebGPU submits drawing asynchronously. Reveal the canvas once the first frame is complete.
        const backend = renderer.backend as { device?: { queue: { onSubmittedWorkDone(): Promise<void> } } };
        await backend.device?.queue.onSubmittedWorkDone();
        signal.throwIfAborted();
        if (canvas.parentElement) observer.observe(canvas.parentElement);
    } catch (error) {
        dispose();
        throw error;
    }

    return {
        backend: renderer.coordinateSystem === WebGPUCoordinateSystem ? 'webgpu' as const : 'webgl2' as const,
        setAngle(value: number) {
            angle = value;
            scheduleRender();
        },
        setZoom(value: number) {
            zoom = value;
            scheduleRender();
        },
        configure(settings: InteriorSettings) {
            configure(settings);
            scheduleRender();
        },
        dispose,
    };
}
