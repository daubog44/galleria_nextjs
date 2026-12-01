import {
    BoxGeometry, CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PerspectiveCamera, PlaneGeometry,
    Scene, SRGBColorSpace, Texture, WebGPUCoordinateSystem, WebGPURenderer,
} from 'three/webgpu';
import {
    interiorPalettes, paintingInRoom, roomImage, type Dimensions, type InteriorRoom, type InteriorSettings,
} from '@/lib/interior-settings';

function loadTexture(url: string, colour: boolean) {
    const image = new Image();
    image.src = url;
    return image.decode().then(() => {
        const texture = new Texture(image);
        if (colour) texture.colorSpace = SRGBColorSpace;
        texture.needsUpdate = true;
        return texture;
    });
}

function artworkShadow() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const brush = canvas.getContext('2d')!;
    brush.filter = 'blur(5px)';
    brush.fillStyle = 'rgba(24,18,14,.50)';
    brush.fillRect(14, 14, 68, 68);
    return new CanvasTexture(canvas);
}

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
    const camera = new PerspectiveCamera(38, 1, .05, 32);
    const unitPlane = new PlaneGeometry(1, 1);
    const box = new BoxGeometry(1, 1, .032);
    const shadowTexture = artworkShadow();
    const paintingTexture = new Texture(image);
    paintingTexture.colorSpace = SRGBColorSpace;
    paintingTexture.needsUpdate = true;
    const photoMaterial = new MeshBasicMaterial({ toneMapped: false });
    const wallMaterial = new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
    const shadowMaterial = new MeshBasicMaterial({ map: shadowTexture, transparent: true, depthWrite: false, toneMapped: false });
    const supportMaterial = new MeshBasicMaterial({ color: '#35291f', toneMapped: false });
    const paintingMaterial = new MeshBasicMaterial({ map: paintingTexture, toneMapped: false });
    const photo = new Mesh(unitPlane, photoMaterial);
    const wall = new Mesh(unitPlane, wallMaterial);
    const shadow = new Mesh(unitPlane, shadowMaterial);
    const support = new Mesh(box, supportMaterial);
    const painting = new Mesh(unitPlane, paintingMaterial);
    const artwork = new Group();
    wall.position.z = .001;
    wall.renderOrder = 1;
    shadow.position.z = .005;
    shadow.renderOrder = 2;
    artwork.position.z = .029;
    painting.position.z = .0161;
    artwork.add(support, painting);
    scene.add(photo, wall, shadow, artwork);

    const roomTextures = new Map<InteriorRoom, Promise<{ photo: Texture; mask: Texture }>>();
    function texturesFor(room: InteriorRoom) {
        const cached = roomTextures.get(room);
        if (cached) return cached;
        const loading = Promise.allSettled([loadTexture(roomImage(room), true), loadTexture(roomImage(room, true), false)])
            .then(([photo, mask]) => {
                if (photo.status === 'fulfilled' && mask.status === 'fulfilled') {
                    if (signal.aborted) {
                        photo.value.dispose();
                        mask.value.dispose();
                        signal.throwIfAborted();
                    }
                    return { photo: photo.value, mask: mask.value };
                }
                if (photo.status === 'fulfilled') photo.value.dispose();
                if (mask.status === 'fulfilled') mask.value.dispose();
                throw new Error('Immagine dell’ambiente non disponibile.');
            });
        roomTextures.set(room, loading);
        return loading;
    }

    const imageAspect = image.naturalWidth / image.naturalHeight;
    const wallBase = new Color('#c3ad90');
    let activeRoom = initialSettings.room;
    let settings = initialSettings;
    let room = paintingInRoom(activeRoom, dimensions, imageAspect);
    let angle = 0;
    let zoom = 1;
    let stageWidth = 0;
    let stageHeight = 0;
    let frame = 0;
    const observer = new ResizeObserver(scheduleRender);

    function setRoom(next: InteriorRoom, textures: { photo: Texture; mask: Texture }) {
        activeRoom = next;
        room = paintingInRoom(next, dimensions, imageAspect);
        photoMaterial.map = textures.photo;
        photoMaterial.needsUpdate = true;
        wallMaterial.map = textures.photo;
        wallMaterial.alphaMap = textures.mask;
        wallMaterial.needsUpdate = true;
        photo.scale.set(room.roomWidth, room.roomHeight, 1);
        wall.scale.copy(photo.scale);
        artwork.position.x = (room.x - .5) * room.roomWidth;
        artwork.position.y = (.5 - room.centre) * room.roomHeight;
        support.scale.set(room.width, room.height, 1);
        painting.scale.set(room.width, room.height, 1);
        shadow.position.set(artwork.position.x + .022, artwork.position.y - .016, .005);
        shadow.scale.set(room.width * 1.36 + .08, room.height * 1.36 + .08, 1);
    }

    function setWall() {
        const colour = wallMaterial.color.set(settings.wall || interiorPalettes[settings.palette].wall);
        colour.setRGB(colour.r / wallBase.r, colour.g / wallBase.g, colour.b / wallBase.b);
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
        const yaw = angle * Math.PI / 180;
        const coverHeight = Math.min(room.roomHeight, room.roomWidth / camera.aspect);
        const overscan = .98 - Math.abs(Math.sin(yaw)) * .37;
        const distance = coverHeight * overscan / (2 * Math.tan(camera.fov * Math.PI / 360));
        const viewY = Math.min((room.roomHeight - coverHeight / zoom) / 2,
            Math.max(0, artwork.position.y) * Math.min(1, .30 + (zoom - 1)));
        const viewX = artwork.position.x * Math.min(1, (zoom - 1) * 2);
        camera.position.set(viewX + distance * Math.sin(yaw), viewY, distance * Math.cos(yaw));
        camera.lookAt(viewX, viewY, 0);
        return true;
    }

    function scheduleRender() {
        if (frame || signal.aborted) return;
        frame = requestAnimationFrame(() => {
            frame = 0;
            if (frameScene()) renderer.render(scene, camera);
        });
    }

    function dispose() {
        observer.disconnect();
        cancelAnimationFrame(frame);
        for (const loading of roomTextures.values()) {
            void loading.then(({ photo, mask }) => { photo.dispose(); mask.dispose(); }, () => {});
        }
        unitPlane.dispose();
        box.dispose();
        paintingTexture.dispose();
        shadowTexture.dispose();
        for (const material of [photoMaterial, wallMaterial, shadowMaterial, supportMaterial, paintingMaterial]) material.dispose();
        void renderer.dispose().catch(() => undefined);
    }

    try {
        const [textures] = await Promise.all([texturesFor(activeRoom), renderer.init()]);
        signal.throwIfAborted();
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        paintingTexture.anisotropy = Math.min(4, renderer.getMaxAnisotropy());
        setRoom(activeRoom, textures);
        setWall();
        if (!frameScene()) throw new Error('Vista 3D senza superficie di rendering.');
        await renderer.compileAsync(scene, camera);
        signal.throwIfAborted();
        if (!frameScene()) throw new Error('Vista 3D senza superficie di rendering.');
        renderer.render(scene, camera);
        // Reveal the canvas once the first frame has been submitted in WebGPU.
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
        configure(next: InteriorSettings) {
            settings = next;
            if (next.room === activeRoom) {
                setWall();
                scheduleRender();
                return;
            }
            void texturesFor(next.room).then(textures => {
                if (signal.aborted || settings.room !== next.room || activeRoom === next.room) return;
                setRoom(next.room, textures);
                setWall();
                scheduleRender();
            }, () => {
                if (!signal.aborted && settings.room === next.room) onUnavailable();
            });
        },
        dispose,
    };
}
