import {
    ACESFilmicToneMapping, BoxGeometry, Color, DirectionalLight, Group, HemisphereLight, Mesh, MeshBasicMaterial,
    MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight, Scene,
    SRGBColorSpace, Texture, WebGPUCoordinateSystem, WebGPURenderer,
} from 'three/webgpu';
import {
    artworkSize, interiorAngle, interiorPalettes, type Dimensions, type InteriorRoom, type InteriorSettings,
} from '@/lib/interior-settings';
import { contactShadow, createInteriorAssets, disposeRoomObject, interiorArchitecture, loadInteriorSurfaces } from './artwork-room-interiors';

const layouts = {
    sideboard: { centre: 1.53, top: .83, shadow: [2.4, .72, .36] },
    living: { centre: 1.54, top: .90, shadow: [2.75, 1.34, .68] },
    studio: { centre: 1.50, top: .87, shadow: [2.15, 1.49, .72] },
} as const;

export async function createArtworkRoom(
    canvas: HTMLCanvasElement,
    image: HTMLImageElement,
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

    const scene = new Scene();
    scene.background = new Color('#e5d6bd');
    const camera = new PerspectiveCamera(38, 1, .05, 32);
    const resources = createInteriorAssets(signal);
    const roomModels = new Map<InteriorRoom, Promise<Group>>();
    function modelsFor(room: InteriorRoom) {
        const current = roomModels.get(room);
        if (current) return current;
        const loading = resources.load(room);
        roomModels.set(room, loading);
        return loading;
    }

    const sunlight = new DirectionalLight('#ffe9ca', 2.48);
    sunlight.position.set(-4.1, 3.27, 3.17);
    sunlight.target.position.set(.18, 1.16, .20);
    sunlight.castShadow = true;
    sunlight.shadow.autoUpdate = false;
    sunlight.shadow.mapSize.set(1536, 1536);
    sunlight.shadow.camera.left = -3.1;
    sunlight.shadow.camera.right = 3.1;
    sunlight.shadow.camera.top = 2.85;
    sunlight.shadow.camera.bottom = -2.85;
    sunlight.shadow.camera.far = 14;
    sunlight.shadow.normalBias = .008;
    sunlight.shadow.bias = -.00012;
    sunlight.shadow.radius = 4;
    const windowBounce = new PointLight('#fff1db', 3.6, 5);
    windowBounce.position.set(-1.95, 1.95, 1.02);
    scene.add(sunlight, sunlight.target, windowBounce, new HemisphereLight('#fff9ec', '#a88f76', 1.07));

    const { width, height } = artworkSize(dimensions, image.naturalWidth / image.naturalHeight);
    const paintingTexture = new Texture(image);
    paintingTexture.colorSpace = SRGBColorSpace;
    paintingTexture.needsUpdate = true;
    const support = new Mesh(new BoxGeometry(width, height, .028), new MeshStandardMaterial({
        color: '#584533', roughness: .87,
    }));
    support.castShadow = true;
    const painting = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: paintingTexture, toneMapped: false }));
    painting.position.z = .0142;
    const artwork = new Group();
    artwork.position.z = .031;
    artwork.add(support, painting);
    const furnitureShadow = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({
        map: contactShadow(), transparent: true, depthWrite: false, toneMapped: false,
    }));
    furnitureShadow.rotation.x = -Math.PI / 2;
    furnitureShadow.position.y = .024;
    const sceneObjects = new Group();
    sceneObjects.add(artwork, furnitureShadow);
    scene.add(sceneObjects);

    let architecture: ReturnType<typeof interiorArchitecture> | undefined;
    let activeRoom = initialSettings.room;
    let settings = initialSettings;
    let activeModels: Group | undefined;
    let angle: number = interiorAngle.initial;
    let zoom = 1;
    let stageWidth = 0;
    let stageHeight = 0;
    let frame = 0;
    let disposed = false;
    const observer = new ResizeObserver(scheduleRender);

    function showRoom(next: InteriorRoom, models: Group) {
        const layout = layouts[next];
        architecture?.decorations.get(activeRoom)?.removeFromParent();
        const decor = architecture?.decorations.get(next);
        if (decor) sceneObjects.add(decor);
        activeRoom = next;
        activeModels?.removeFromParent();
        activeModels = models;
        scene.add(models);
        artwork.position.y = Math.max(layout.centre, layout.top + .14 + height / 2);
        furnitureShadow.scale.set(layout.shadow[0], layout.shadow[1], 1);
        furnitureShadow.position.z = layout.shadow[2];
        sunlight.shadow.needsUpdate = true;
    }

    function setWall() {
        architecture?.wall.color.set(settings.wall || interiorPalettes[settings.palette].wall);
    }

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
        // Portrait phones frame the painting and the nearby wall instead of the whole piece of furniture.
        const fieldWidth = camera.aspect < 1.2 ? Math.max(1.9, width + .7) : Math.max(3.13, width + .72);
        const fieldHeight = Math.max(camera.aspect < 1.2 ? 2.1 : 2.67, artwork.position.y + height * .60 + .25, fieldWidth / camera.aspect);
        const distance = fieldHeight / (2 * Math.tan(camera.fov * Math.PI / 360));
        const yaw = angle * Math.PI / 180;
        const lookY = 1.11 + (artwork.position.y - 1.11) * Math.min(1, (zoom - 1) * 1.1);
        const x = Math.max(-2.51, Math.min(2.51, distance * Math.sin(yaw)));
        camera.position.set(x, lookY + .24, .22 + distance * Math.cos(yaw));
        camera.lookAt(0, lookY, .22);
        return true;
    }

    function scheduleRender() {
        if (frame || signal.aborted || disposed) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            if (frameScene()) renderer.render(scene, camera);
        });
    }

    function dispose() {
        if (disposed) return;
        disposed = true;
        observer.disconnect();
        cancelAnimationFrame(frame);
        resources.dispose();
        sunlight.shadow.dispose();
        scene.environment?.dispose();
        architecture?.decorations.forEach(decor => sceneObjects.add(decor));
        disposeRoomObject(sceneObjects);
        void renderer.dispose().catch(() => undefined);
    }

    const surfaces = loadInteriorSurfaces(signal);
    try {
        const [models, maps] = await Promise.all([modelsFor(activeRoom), surfaces, renderer.init()]);
        signal.throwIfAborted();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.toneMapping = ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.02;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = PCFShadowMap;
        paintingTexture.anisotropy = Math.min(4, renderer.getMaxAnisotropy());
        scene.environment = maps.sky;
        scene.environmentIntensity = .68;
        architecture = interiorArchitecture(maps);
        sceneObjects.add(architecture.shell);
        showRoom(activeRoom, models);
        setWall();
        if (!frameScene()) throw new Error('Vista 3D senza superficie di rendering.');
        await renderer.compileAsync(scene, camera);
        signal.throwIfAborted();
        if (!frameScene()) throw new Error('Vista 3D senza superficie di rendering.');
        renderer.render(scene, camera);
        // Keep the loading state until the complete room has been submitted to the GPU.
        const backend = renderer.backend as { device?: { queue: { onSubmittedWorkDone(): Promise<void> } } };
        await backend.device?.queue.onSubmittedWorkDone();
        signal.throwIfAborted();
        if (canvas.parentElement) observer.observe(canvas.parentElement);
    } catch (error) {
        if (!architecture) void surfaces.then(maps => Object.values(maps).forEach(map => map.dispose()), () => undefined);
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
        configure(next: InteriorSettings) {
            settings = next;
            setWall();
            if (next.room === activeRoom) {
                scheduleRender();
                return;
            }
            void modelsFor(next.room).then(models => {
                if (disposed || signal.aborted || settings.room !== next.room || activeRoom === next.room) return;
                showRoom(next.room, models);
                scheduleRender();
            }, () => {
                if (!signal.aborted && settings.room === next.room) onUnavailable();
            });
        },
        dispose,
    };
}
