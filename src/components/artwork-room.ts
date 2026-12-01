import {
    ACESFilmicToneMapping, BoxGeometry, CanvasTexture, Color, DirectionalLight, Group, HemisphereLight,
    LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PCFShadowMap,
    PerspectiveCamera, PlaneGeometry, Scene, SRGBColorSpace, Texture, Vector2, WebGLRenderer,
} from 'three';

function oakGrain() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const brush = canvas.getContext('2d');
    if (!brush) return null;

    brush.fillStyle = '#ece0cf';
    brush.fillRect(0, 0, canvas.width, canvas.height);
    for (let row = 0; row < canvas.height; row += 2) {
        brush.strokeStyle = row % 7 === 0 ? 'rgba(86, 56, 32, .15)' : 'rgba(105, 73, 47, .07)';
        brush.beginPath();
        for (let x = 0; x <= canvas.width; x += 8) {
            const y = row + Math.sin(x / 47 + row / 32) * 2.7 + Math.sin(x / 105 + row / 13) * 1.6;
            if (x === 0) brush.moveTo(x, y);
            else brush.lineTo(x, y);
        }
        brush.stroke();
    }

    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
}

export function createArtworkRoom(
    canvas: HTMLCanvasElement,
    image: HTMLImageElement,
    dimensions: { width: number; height: number } | null,
    initialAngle: number,
) {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    const scene = new Scene();
    scene.background = new Color('#e5e9e5');
    const camera = new PerspectiveCamera(38, 1, .05, 24);
    const material = (color: string) => new MeshStandardMaterial({ color, roughness: .88 });
    const woodGrain = oakGrain();
    const materials = {
        wall: material('#d9d4c6'),
        trim: material('#e4dfd1'),
        oak: new MeshStandardMaterial({ color: '#88775f', map: woodGrain, roughness: .72 }),
        walnut: material('#503628'),
        joinery: material('#3e2e24'),
        rug: material('#a49d8a'),
        book: material('#7b674d'),
        paper: material('#d4c4ae'),
        ceramic: material('#786757'),
        canvas: material('#51483d'),
    };

    function box(
        parent: Group | Scene,
        size: [number, number, number],
        position: [number, number, number],
        surface: MeshStandardMaterial,
        castsShadow = true,
    ) {
        const mesh = new Mesh(new BoxGeometry(...size), surface);
        mesh.position.set(...position);
        mesh.castShadow = castsShadow;
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
    }

    scene.add(new HemisphereLight('#f8f6ee', '#b6a48d', 1.85));
    const daylight = new DirectionalLight('#fff1d9', 2.25);
    daylight.position.set(-5.4, 5.2, 4.7);
    daylight.target.position.set(.35, 1.1, 0);
    daylight.castShadow = true;
    daylight.shadow.mapSize.set(1024, 1024);
    daylight.shadow.camera.left = -3.2;
    daylight.shadow.camera.right = 3.2;
    daylight.shadow.camera.top = 3.2;
    daylight.shadow.camera.bottom = -3.2;
    daylight.shadow.camera.far = 14;
    daylight.shadow.normalBias = .018;
    daylight.shadow.radius = 3;
    scene.add(daylight, daylight.target);

    // The rear wall is z = 0. Room geometry and artwork are measured in metres.
    box(scene, [6.4, 3.25, .16], [.55, 1.625, -.08], materials.wall, false);
    box(scene, [6.4, .105, .028], [.55, .0525, .015], materials.trim, false);
    box(scene, [7.6, .09, 8], [.7, -.05, 3.7], materials.joinery, false);
    const boards = ['#9d876c', '#9c8367', '#ab9274', '#a88d6e', '#977e62'].map(material);
    for (let index = 0; index < 24; index++) {
        box(scene, [.227, .025, 7.5], [-2.64 + index * .23, -.015, 3.75], boards[(index * 7) % boards.length], false);
    }

    const windowWall = new Group();
    windowWall.position.x = -2.35;
    box(windowWall, [.16, .79, 3.45], [0, .395, 1.725], materials.wall);
    box(windowWall, [.16, .67, 3.45], [0, 2.915, 1.725], materials.wall);
    box(windowWall, [.16, 1.79, .58], [0, 1.685, .29], materials.wall);
    box(windowWall, [.16, 1.79, .64], [0, 1.685, 3.13], materials.wall);
    box(windowWall, [.25, .055, 2.26], [.03, .81, 1.695], materials.trim);
    box(windowWall, [.18, .045, 2.26], [0, 2.55, 1.695], materials.trim);
    box(windowWall, [.16, 1.75, .045], [0, 1.68, 1.695], materials.trim);
    box(windowWall, [.16, .035, 2.25], [0, 1.4, 1.695], materials.trim);
    scene.add(windowWall);

    box(scene, [2.8, .014, 1.65], [-.08, .006, 1.25], materials.rug, false);
    const sideboard = new Group();
    sideboard.position.set(-.05, 0, .34);
    box(sideboard, [1.73, .43, .43], [0, .45, 0], materials.walnut);
    box(sideboard, [1.79, .045, .46], [0, .675, 0], materials.oak);
    for (const x of [-.57, 0, .57]) {
        box(sideboard, [.554, .392, .031], [x, .447, .22], materials.oak);
        box(sideboard, [.1, .014, .02], [x, .56, .244], materials.joinery);
    }
    for (const x of [-.73, .73]) {
        for (const z of [-.15, .15]) box(sideboard, [.052, .23, .052], [x, .125, z], materials.joinery);
    }
    scene.add(sideboard);

    const book = box(scene, [.25, .045, .16], [-.58, .72, .38], materials.book);
    book.rotation.y = -.14;
    box(scene, [.22, .025, .14], [-.54, .752, .37], materials.paper).rotation.y = .09;
    const vase = new Mesh(new LatheGeometry([
        [0, 0], [.068, 0], [.089, .028], [.095, .085], [.084, .145],
        [.054, .191], [.039, .218], [.043, .225], [.031, .225], [.03, .195],
    ].map(([x, y]) => new Vector2(x, y)), 40), materials.ceramic);
    vase.position.set(.55, .697, .32);
    vase.castShadow = true;
    scene.add(vase);

    const imageRatio = image.naturalWidth / image.naturalHeight;
    const width = dimensions ? dimensions.width / 100 : Math.min(.95, .88 * imageRatio);
    const height = dimensions ? dimensions.height / 100 : Math.min(.88, .95 / imageRatio);
    const centreY = Math.max(1.66, .86 + height / 2);
    const art = new Group();
    art.position.set(-.05, centreY, .029);
    box(art, [width, height, .042], [0, 0, 0], materials.canvas);
    const texture = new Texture(image);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    texture.needsUpdate = true;
    const artImage = new Mesh(
        new PlaneGeometry(Math.min(width, height * imageRatio), Math.min(height, width / imageRatio)),
        new MeshBasicMaterial({ map: texture, toneMapped: false }),
    );
    artImage.position.z = .022;
    art.add(artImage);
    scene.add(art);

    let angle = initialAngle;
    let zoom = 1;
    function render() {
        const stage = canvas.parentElement;
        if (!stage || !stage.clientWidth || !stage.clientHeight) return;
        const { clientWidth, clientHeight } = stage;
        renderer.setSize(clientWidth, clientHeight, false);
        camera.aspect = clientWidth / clientHeight;
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
        const frameWidth = Math.max(3, width + .9);
        const frameHeight = Math.max(2.5, centreY + height * .65);
        const span = 2 * Math.tan(camera.fov * Math.PI / 360);
        const distance = Math.max(frameHeight, frameWidth / camera.aspect) / span;
        const yaw = angle * Math.PI / 180;
        camera.position.set(distance * Math.sin(yaw) - .05, 1.46, distance * Math.cos(yaw));
        const framingY = Math.max(1.13, centreY - .51);
        camera.lookAt(-.05, framingY + (centreY - framingY) * Math.min(1, zoom - 1), 0);
        renderer.render(scene, camera);
    }

    const observer = new ResizeObserver(render);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    render();

    return {
        setAngle(value: number) {
            angle = value;
            render();
        },
        setZoom(value: number) {
            zoom = value;
            render();
        },
        dispose() {
            observer.disconnect();
            scene.traverse(object => {
                if (object instanceof Mesh) object.geometry.dispose();
            });
            for (const material of [...Object.values(materials), ...boards, artImage.material]) material.dispose();
            texture.dispose();
            woodGrain?.dispose();
            daylight.shadow.dispose();
            renderer.dispose();
            renderer.forceContextLoss();
        },
    };
}
