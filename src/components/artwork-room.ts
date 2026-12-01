import {
    ACESFilmicToneMapping, BoxGeometry, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight,
    LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap,
    PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture, Vector2, WebGPUCoordinateSystem, WebGPURenderer,
} from 'three/webgpu';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function photoTexture(photo: HTMLImageElement, [left, top, width, height]: [number, number, number, number]) {
    const sourceWidth = photo.naturalWidth * width;
    const sourceHeight = photo.naturalHeight * height;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(sourceWidth);
    canvas.height = Math.round(sourceHeight);
    const brush = canvas.getContext('2d');
    if (!brush) return null;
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
    dimensions: { width: number; height: number } | null,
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
    const plaster = photoTexture(backdrop, [0, 0, 1, .685]);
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
    scene.add(sideboard);

    place(scene, new RoundedBoxGeometry(.285, .032, .172, 2, .003), [.56, .473, .34], materials.paper).rotation.y = .07;
    place(scene, new RoundedBoxGeometry(.25, .026, .149, 2, .004), [.58, .50, .33], materials.book).rotation.y = -.08;
    const bowl = new Mesh(new LatheGeometry([
        [0, 0], [.05, 0], [.053, .012], [.089, .025], [.109, .057], [.114, .087], [.105, .088],
        [.1, .063], [.079, .04], [.045, .023], [0, .023],
    ].map(([x, y]) => new Vector2(x, y)), 44), materials.ceramic);
    bowl.position.set(-.63, .458, .32);
    bowl.castShadow = true;
    bowl.receiveShadow = true;
    scene.add(bowl);

    const imageRatio = image.naturalWidth / image.naturalHeight;
    const catalogueWidth = dimensions ? dimensions.width / 100 : .95;
    const catalogueHeight = dimensions ? dimensions.height / 100 : .83;
    const width = Math.min(catalogueWidth, catalogueHeight * imageRatio);
    const height = Math.min(catalogueHeight, catalogueWidth / imageRatio);
    const centreY = Math.max(1.15, .66 + height / 2);
    const art = new Group();
    art.position.set(0, centreY, .024);
    place(art, new BoxGeometry(width, height, .034), [0, 0, 0], materials.canvas);
    const texture = new Texture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.getMaxAnisotropy());
    texture.needsUpdate = true;
    const artImage = new Mesh(
        new PlaneGeometry(width, height),
        new MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    artImage.position.z = .018;
    art.add(artImage);
    scene.add(art);

    let angle = 0;
    let zoom = 1;
    let stageWidth = 0;
    let stageHeight = 0;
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
        const frameHeight = Math.max(1.95, centreY + height * .64);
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
        dispose,
    };
}
