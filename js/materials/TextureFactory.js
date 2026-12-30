import * as THREE from "three";

/**
 * Fábrica procedural de texturas en Canvas2D.
 * Permite reemplazar cualquier textura por imágenes reales en el futuro sin tocar los objetos 3D.
 */
export class TextureFactory {
    constructor() {
        this._cache = new Map();
        this._maxAnisotropy = 1;
    }

    setMaxAnisotropy(value) {
        this._maxAnisotropy = Math.max(1, Math.floor(value || 1));
        for (const tex of this._cache.values()) {
            if (tex && tex.isTexture) {
                tex.anisotropy = this._maxAnisotropy;
                tex.needsUpdate = true;
            }
        }
    }

    _getOrCreate(key, creator) {
        if (this._cache.has(key)) {
            return this._cache.get(key);
        }
        const tex = creator();
        if (tex && tex.isTexture) {
            tex.anisotropy = this._maxAnisotropy;
        }
        this._cache.set(key, tex);
        return tex;
    }

    _makeCanvas(width, height) {
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        return { canvas, ctx: canvas.getContext("2d") };
    }

    /**
     * Albedo mate para nieve alpina, sin puntos blancos especulares.
     */
    createSnowTexture() {
        return this._getOrCreate("snow", () => {
            const { canvas, ctx } = this._makeCanvas(256, 256);
            ctx.fillStyle = "#e3eaf0";
            ctx.fillRect(0, 0, 256, 256);

            for (let i = 0; i < 650; i++) {
                const x = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 256;
                const y = (Math.sin(i * 78.233) * 19341.123 % 1 + 1) % 1 * 256;
                ctx.fillStyle = i % 2 === 0 ? "rgba(169,184,199,0.12)" : "rgba(255,255,255,0.08)";
                ctx.fillRect(x, y, 1, 1);
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(16, 16);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Textura de mar congelado con grietas y vetas de hielo profundo.
     */
    createFrozenSeaTexture() {
        return this._getOrCreate("frozenSea", () => {
            const { canvas, ctx } = this._makeCanvas(512, 512);
            const grad = ctx.createLinearGradient(0, 0, 512, 512);
            grad.addColorStop(0, "#17304d");
            grad.addColorStop(0.5, "#1f446b");
            grad.addColorStop(1, "#162d47");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 512, 512);

            // Grietas heladas
            ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
            ctx.lineWidth = 1.5;
            for (let i = 0; i < 42; i++) {
                ctx.beginPath();
                let x = ((i * 73) % 512);
                let y = ((i * 139) % 512);
                ctx.moveTo(x, y);
                for (let s = 0; s < 5; s++) {
                    x += Math.sin(i * 2.1 + s) * 48;
                    y += Math.cos(i * 1.7 + s * 2) * 48;
                    ctx.lineTo(x, y);
                }
                ctx.stroke();
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(10, 10);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Textura alpha radial suave para capas del mar de niebla y humo.
     */
    createCloudLayerTexture() {
        return this._getOrCreate("cloudLayer", () => {
            const { canvas, ctx } = this._makeCanvas(512, 512);
            ctx.clearRect(0, 0, 512, 512);

            for (let i = 0; i < 55; i++) {
                const cx = 64 + ((Math.sin(i * 19.3) * 0.5 + 0.5) * 384);
                const cy = 64 + ((Math.cos(i * 31.7) * 0.5 + 0.5) * 384);
                const r = 45 + ((i * 29) % 75);
                const grad = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r);
                grad.addColorStop(0, "rgba(235, 245, 255, 0.28)");
                grad.addColorStop(0.55, "rgba(215, 230, 248, 0.12)");
                grad.addColorStop(1, "rgba(215, 230, 248, 0)");
                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fill();
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Textura suave para copos de nieve y partículas de humo.
     */
    createSoftParticleTexture() {
        return this._getOrCreate("softParticle", () => {
            const { canvas, ctx } = this._makeCanvas(64, 64);
            const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
            grad.addColorStop(0, "rgba(255, 255, 255, 1)");
            grad.addColorStop(0.45, "rgba(240, 248, 255, 0.7)");
            grad.addColorStop(1, "rgba(240, 248, 255, 0)");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 64, 64);
            return new THREE.CanvasTexture(canvas);
        });
    }

    /**
     * Ladrillo industrial alpino con mortero sutil.
     */
    createBrickTexture() {
        return this._getOrCreate("brick", () => {
            const { canvas, ctx } = this._makeCanvas(256, 256);
            ctx.fillStyle = "#5b241c";
            ctx.fillRect(0, 0, 256, 256);

            const rows = 12;
            const cols = 6;
            const bh = 256 / rows;
            const bw = 256 / cols;

            for (let r = 0; r < rows; r++) {
                const offset = (r % 2) * (bw * 0.5);
                for (let c = -1; c <= cols; c++) {
                    const shade = 125 + ((r * 17 + c * 31) % 32);
                    ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.42)}, ${Math.floor(shade * 0.34)})`;
                    ctx.fillRect(c * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
                }
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(4, 2);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Chapa metálica acanalada para contenedores navales.
     */
    createCorrugatedMetalTexture(hexColor = "#dc2626") {
        return this._getOrCreate(`corrugated_${hexColor}`, () => {
            const { canvas, ctx } = this._makeCanvas(256, 128);
            ctx.fillStyle = hexColor;
            ctx.fillRect(0, 0, 256, 128);

            for (let x = 0; x < 256; x += 16) {
                ctx.fillStyle = "rgba(0, 0, 0, 0.22)";
                ctx.fillRect(x, 0, 5, 128);
                ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
                ctx.fillRect(x + 6, 0, 4, 128);
            }

            // Marco superior/inferior
            ctx.fillStyle = "rgba(0,0,0,0.28)";
            ctx.fillRect(0, 0, 256, 8);
            ctx.fillRect(0, 120, 256, 8);

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Textura real de corteza de árbol (`assets/textures/corteza_tronco.jpg`) con respaldo procedural.
     */
    createBarkTexture() {
        return this._getOrCreate("barkReal", () => {
            const { canvas, ctx } = this._makeCanvas(256, 256);
            ctx.fillStyle = "#5c3a21";
            ctx.fillRect(0, 0, 256, 256);
            for (let x = 0; x < 256; x += 8) {
                ctx.fillStyle = x % 16 === 0 ? "rgba(32,18,8,0.35)" : "rgba(120,85,55,0.2)";
                ctx.fillRect(x, 0, 4, 256);
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.colorSpace = THREE.SRGBColorSpace;

            const img = new Image();
            img.onload = () => {
                ctx.drawImage(img, 0, 0, 256, 256);
                tex.needsUpdate = true;
            };
            img.src = "./assets/textures/corteza_tronco.jpg";
            return tex;
        });
    }

    /**
     * Genera las 6 caras (right, left, top, bottom, front, back) recortadas y orientadas
     * desde las 3 plantillas reales de cajas de panetón en `assets/textures/`.
     */
    createPanettoneBrandFaceTextures(brandIndex = 0) {
        const specs = [
            {
                key: "amalie",
                src: "./assets/textures/caja_paneton_amalie.png",
                fallback: "#b91c1c",
                faces: [
                    { x: 0.695, y: 0.585, w: 0.215, h: 0.245, rot: 0 },           // +X right
                    { x: 0.090, y: 0.585, w: 0.215, h: 0.245, rot: 0 },           // -X left
                    { x: 0.308, y: 0.376, w: 0.384, h: 0.205, rot: 0 },           // +Y top (stripes)
                    null,                                                          // -Y bottom
                    { x: 0.308, y: 0.586, w: 0.384, h: 0.246, rot: 0 },           // +Z front
                    { x: 0.308, y: 0.146, w: 0.384, h: 0.226, rot: Math.PI }      // -Z back
                ]
            },
            {
                key: "danafria",
                src: "./assets/textures/caja_paneton_danafria.png",
                fallback: "#0284a8",
                faces: [
                    { x: 0.400, y: 0.678, w: 0.200, h: 0.292, rot: 0 },           // +X right (tree)
                    { x: 0.400, y: 0.030, w: 0.200, h: 0.292, rot: Math.PI },     // -X left (tree)
                    { x: 0.400, y: 0.326, w: 0.200, h: 0.346, rot: -Math.PI / 2 },// +Y top (logo)
                    null,                                                          // -Y bottom
                    { x: 0.184, y: 0.326, w: 0.212, h: 0.346, rot: -Math.PI / 2 },// +Z front
                    { x: 0.604, y: 0.326, w: 0.212, h: 0.346, rot: Math.PI / 2 }  // -Z back
                ]
            },
            {
                key: "gloria",
                src: "./assets/textures/caja_paneton_gloria.png",
                fallback: "#9f1224",
                faces: [
                    { x: 0.682, y: 0.586, w: 0.225, h: 0.250, rot: 0 },           // +X right
                    { x: 0.093, y: 0.586, w: 0.225, h: 0.250, rot: 0 },           // -X left
                    { x: 0.322, y: 0.382, w: 0.356, h: 0.200, rot: 0 },           // +Y top
                    null,                                                          // -Y bottom
                    { x: 0.322, y: 0.586, w: 0.356, h: 0.250, rot: 0 },           // +Z front
                    { x: 0.322, y: 0.146, w: 0.356, h: 0.232, rot: Math.PI }      // -Z back
                ]
            }
        ];

        const spec = specs[brandIndex % specs.length];
        return this._getOrCreate(`panettoneBrand_${spec.key}`, () => {
            const faceEntries = spec.faces.map((crop) => {
                const { canvas, ctx } = this._makeCanvas(256, 256);
                ctx.fillStyle = spec.fallback;
                ctx.fillRect(0, 0, 256, 256);
                const tex = new THREE.CanvasTexture(canvas);
                tex.colorSpace = THREE.SRGBColorSpace;
                return { canvas, ctx, tex, crop };
            });

            const img = new Image();
            img.onload = () => {
                const iw = img.naturalWidth || img.width;
                const ih = img.naturalHeight || img.height;
                for (const entry of faceEntries) {
                    if (!entry.crop) continue;
                    const { ctx, tex, crop } = entry;
                    const sx = crop.x * iw;
                    const sy = crop.y * ih;
                    const sw = crop.w * iw;
                    const sh = crop.h * ih;

                    ctx.save();
                    ctx.fillStyle = spec.fallback;
                    ctx.fillRect(0, 0, 256, 256);
                    ctx.translate(128, 128);
                    if (crop.rot) ctx.rotate(crop.rot);
                    ctx.drawImage(img, sx, sy, sw, sh, -128, -128, 256, 256);
                    ctx.restore();
                    tex.needsUpdate = true;
                }
            };
            img.src = encodeURI(spec.src);

            return faceEntries.map((e) => e.tex);
        });
    }

    /**
     * Diseño navideño de caja de Panetón Alpino (respaldo procedural).
     */
    createPanettoneBoxTexture() {
        return this._getOrCreate("panettoneBox", () => {
            const { canvas, ctx } = this._makeCanvas(256, 256);
            // Fondo rojo navideño con banda dorada
            ctx.fillStyle = "#b91c1c";
            ctx.fillRect(0, 0, 256, 256);

            ctx.fillStyle = "#f59e0b";
            ctx.fillRect(0, 24, 256, 14);
            ctx.fillRect(0, 218, 256, 14);

            // Óvalo central verde oscuro
            ctx.fillStyle = "#14532d";
            ctx.beginPath();
            ctx.ellipse(128, 128, 86, 62, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 4;
            ctx.strokeStyle = "#fde68a";
            ctx.stroke();

            // Texto
            ctx.fillStyle = "#fef3c7";
            ctx.font = "bold 22px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("PANETÓN", 128, 122);
            ctx.fillStyle = "#fbbf24";
            ctx.font = "bold 17px Inter, sans-serif";
            ctx.fillText("ALPINO", 128, 146);

            // Estrellitas
            ctx.fillStyle = "#fef08a";
            ctx.font = "16px sans-serif";
            ctx.fillText("★   ★   ★", 128, 172);

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Letrero luminoso para la fachada de la fábrica.
     */
    createFactorySignTexture() {
        return this._getOrCreate("factorySign", () => {
            const { canvas, ctx } = this._makeCanvas(512, 128);
            ctx.fillStyle = "#1e1b2e";
            ctx.fillRect(0, 0, 512, 128);

            ctx.strokeStyle = "#f59e0b";
            ctx.lineWidth = 6;
            ctx.strokeRect(6, 6, 500, 116);

            ctx.fillStyle = "#fde68a";
            ctx.font = "bold 34px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("CENTRAL PANETONERA", 256, 58);

            ctx.fillStyle = "#f87171";
            ctx.font = "bold 24px Inter, sans-serif";
            ctx.fillText("★  CUMBRE ALPINA  ★", 256, 98);

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Banda transportadora industrial con chevrones.
     */
    createConveyorBeltTexture() {
        return this._getOrCreate("conveyorBelt", () => {
            const { canvas, ctx } = this._makeCanvas(128, 128);
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(0, 0, 128, 128);

            ctx.strokeStyle = "#475569";
            ctx.lineWidth = 6;
            for (let x = -32; x < 160; x += 32) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x + 24, 64);
                ctx.lineTo(x, 128);
                ctx.stroke();
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(8, 1);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Plataforma del helipuerto de carga.
     */
    createHelipadTexture() {
        return this._getOrCreate("helipad", () => {
            const { canvas, ctx } = this._makeCanvas(256, 256);
            ctx.fillStyle = "#334155";
            ctx.fillRect(0, 0, 256, 256);

            ctx.strokeStyle = "#eab308";
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.arc(128, 128, 108, 0, Math.PI * 2);
            ctx.stroke();

            ctx.strokeStyle = "#dc2626";
            ctx.lineWidth = 4;
            ctx.setLineDash([14, 10]);
            ctx.beginPath();
            ctx.arc(128, 128, 92, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(86, 68, 20, 120);
            ctx.fillRect(150, 68, 20, 120);
            ctx.fillRect(86, 118, 84, 20);

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Textura de ventanales industriales cálidos.
     */
    createWindowGridTexture() {
        return this._getOrCreate("windowGrid", () => {
            const { canvas, ctx } = this._makeCanvas(256, 128);
            ctx.fillStyle = "#ffcf70";
            ctx.fillRect(0, 0, 256, 128);

            // Degradado cálido interior
            const grad = ctx.createLinearGradient(0, 0, 0, 128);
            grad.addColorStop(0, "#ffe4a0");
            grad.addColorStop(1, "#f59e0b");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, 256, 128);

            // Marcos metálicos
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(0, 0, 256, 8);
            ctx.fillRect(0, 120, 256, 8);
            for (let x = 0; x <= 256; x += 64) {
                ctx.fillRect(x - 4, 0, 8, 128);
            }
            ctx.fillRect(0, 60, 256, 6);

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Textura rayada diagonal rojo/blanco para bastones de caramelo luminosos.
     */
    createCandyCaneTexture() {
        return this._getOrCreate("candyCane", () => {
            const { canvas, ctx } = this._makeCanvas(128, 128);
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(0, 0, 128, 128);

            ctx.fillStyle = "#dc2626";
            for (let i = -128; i < 256; i += 32) {
                ctx.beginPath();
                ctx.moveTo(i, 0);
                ctx.lineTo(i + 16, 0);
                ctx.lineTo(i + 144, 128);
                ctx.lineTo(i + 128, 128);
                ctx.closePath();
                ctx.fill();
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(3, 1);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Tablas de madera alpina para cabañas, troncos y puentes colgantes.
     */
    createWoodPlankTexture() {
        return this._getOrCreate("woodPlank", () => {
            const { canvas, ctx } = this._makeCanvas(256, 256);
            ctx.fillStyle = "#6b3e21";
            ctx.fillRect(0, 0, 256, 256);

            for (let y = 0; y < 256; y += 32) {
                const shade = 92 + ((y * 7) % 24);
                ctx.fillStyle = `rgb(${shade + 18}, ${Math.floor(shade * 0.65)}, ${Math.floor(shade * 0.36)})`;
                ctx.fillRect(0, y + 2, 256, 28);
                ctx.fillStyle = "rgba(25, 12, 4, 0.35)";
                ctx.fillRect(0, y, 256, 2);
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(2, 2);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Piso epóxico industrial con cuadrícula y líneas amarillas de seguridad.
     */
    createFactoryFloorTexture() {
        return this._getOrCreate("factoryFloor", () => {
            const { canvas, ctx } = this._makeCanvas(256, 256);
            ctx.fillStyle = "#334155";
            ctx.fillRect(0, 0, 256, 256);

            ctx.strokeStyle = "#475569";
            ctx.lineWidth = 2;
            for (let i = 0; i <= 256; i += 64) {
                ctx.beginPath();
                ctx.moveTo(i, 0);
                ctx.lineTo(i, 256);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(0, i);
                ctx.lineTo(256, i);
                ctx.stroke();
            }

            ctx.fillStyle = "rgba(234, 179, 8, 0.55)";
            ctx.fillRect(0, 0, 256, 6);

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(6, 4);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Asfalto de carretera con línea central amarilla discontinua.
     */
    createAsphaltTexture() {
        return this._getOrCreate("asphalt", () => {
            const { canvas, ctx } = this._makeCanvas(256, 256);
            ctx.fillStyle = "#262c36";
            ctx.fillRect(0, 0, 256, 256);

            // Líneas laterales blancas
            ctx.fillStyle = "rgba(241, 245, 249, 0.65)";
            ctx.fillRect(0, 14, 256, 6);
            ctx.fillRect(0, 236, 256, 6);

            // Línea central discontinua amarilla
            ctx.fillStyle = "#facc15";
            for (let x = 16; x < 256; x += 64) {
                ctx.fillRect(x, 124, 34, 8);
            }

            const tex = new THREE.CanvasTexture(canvas);
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.ClampToEdgeWrapping;
            tex.repeat.set(4, 1);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }

    /**
     * Remolque refrigerado de camión con branding Panetón Alpino.
     */
    createTruckTrailerTexture() {
        return this._getOrCreate("truckTrailer", () => {
            const { canvas, ctx } = this._makeCanvas(512, 256);
            ctx.fillStyle = "#f8fafc";
            ctx.fillRect(0, 0, 512, 256);

            ctx.fillStyle = "#b91c1c";
            ctx.fillRect(0, 175, 512, 46);
            ctx.fillStyle = "#f59e0b";
            ctx.fillRect(0, 168, 512, 8);

            ctx.fillStyle = "#14532d";
            ctx.font = "bold 36px Inter, sans-serif";
            ctx.textAlign = "center";
            ctx.fillText("PANETÓN ALPINO", 256, 98);

            ctx.fillStyle = "#dc2626";
            ctx.font = "bold 22px Inter, sans-serif";
            ctx.fillText("LOGÍSTICA DE MONTAÑA ★", 256, 136);

            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        });
    }
}
