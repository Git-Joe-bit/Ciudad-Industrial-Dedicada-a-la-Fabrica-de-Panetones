import * as THREE from "three";

/**
 * Administrador centralizado de materiales (POO).
 * Gestiona caché, modo enmallado (wireframe) y transición emisiva día/noche.
 */
export class MaterialManager {
    constructor(config, textureFactory) {
        this.config = config;
        this.textures = textureFactory;
        this._materials = new Map();
        this._nightTargets = []; // { material, maxIntensity }
        this._wireframeLocked = new Set();
        this.isWireframe = false;

        this._initSharedMaterials();
    }

    _initSharedMaterials() {
        const p = this.config.palette;

        // Terreno con vertexColors (nieve + roca alpina)
        this.register("terrain", new THREE.MeshStandardMaterial({
            vertexColors: true,
            map: this.textures.createSnowTexture(),
            roughness: 1.0,
            metalness: 0.0
        }));

        // Mar congelado profundo
        this.register("frozenSea", new THREE.MeshStandardMaterial({
            map: this.textures.createFrozenSeaTexture(),
            roughness: 0.25,
            metalness: 0.15,
            color: 0x93c5fd
        }));

        // Icebergs translúcidos / cristalinos
        this.register("iceberg", new THREE.MeshStandardMaterial({
            color: p.iceberg,
            roughness: 0.18,
            metalness: 0.1,
            flatShading: true
        }));

        // Nieve en techos y copas
        this.register("snowCap", new THREE.MeshStandardMaterial({
            color: p.snow,
            map: this.textures.createSnowTexture(),
            roughness: 1.0,
            metalness: 0.0
        }));

        // Concreto / asfalto de patio
        this.register("concrete", new THREE.MeshStandardMaterial({
            color: p.concrete,
            roughness: 0.9,
            metalness: 0.05
        }));

        // Ladrillo fábrica
        this.register("brick", new THREE.MeshStandardMaterial({
            map: this.textures.createBrickTexture(),
            roughness: 0.85,
            metalness: 0.05
        }));

        // Acero industrial y oscuro
        this.register("steel", new THREE.MeshStandardMaterial({
            color: p.industrialSteel,
            roughness: 0.42,
            metalness: 0.72
        }));

        this.register("darkSteel", new THREE.MeshStandardMaterial({
            color: p.darkSteel,
            roughness: 0.5,
            metalness: 0.78
        }));

        // Cobre / dorado navideño
        this.register("gold", new THREE.MeshStandardMaterial({
            color: p.gold,
            roughness: 0.28,
            metalness: 0.82
        }));

        this.register("christmasRed", new THREE.MeshStandardMaterial({
            color: p.christmasRed,
            roughness: 0.45,
            metalness: 0.2
        }));

        this.register("christmasGreen", new THREE.MeshStandardMaterial({
            color: p.christmasGreen,
            roughness: 0.55,
            metalness: 0.1
        }));

        this.register("pineFoliage", new THREE.MeshStandardMaterial({
            color: p.pineGreen,
            roughness: 0.85,
            metalness: 0.02
        }));

        this.register("trunk", new THREE.MeshStandardMaterial({
            color: 0xd6d3d1,
            map: this.textures.createBarkTexture(),
            roughness: 0.92,
            metalness: 0.02
        }));

        this.register("rock", new THREE.MeshStandardMaterial({
            color: p.rock,
            roughness: 0.9,
            metalness: 0.05,
            flatShading: true
        }));

        // Cajas reales de panetón (3 marcas: Amalie, D'Anafria, Gloria) en arreglos de 6 caras
        for (let b = 0; b < 3; b++) {
            const faceTextures = this.textures.createPanettoneBrandFaceTextures(b);
            const faceMats = faceTextures.map((tex) => new THREE.MeshStandardMaterial({
                map: tex,
                roughness: 0.48,
                metalness: 0.06
            }));
            this.register(`panettoneBox_${b}`, faceMats);
        }
        this.register("panettoneBox", this.get("panettoneBox_0"));

        // Cinta transportadora
        this.register("conveyorBelt", new THREE.MeshStandardMaterial({
            map: this.textures.createConveyorBeltTexture(),
            roughness: 0.7,
            metalness: 0.2
        }));

        // Helipuerto
        this.register("helipad", new THREE.MeshStandardMaterial({
            map: this.textures.createHelipadTexture(),
            roughness: 0.75,
            metalness: 0.15
        }));

        // Ventanas iluminadas de noche
        const windowMat = new THREE.MeshStandardMaterial({
            map: this.textures.createWindowGridTexture(),
            emissive: new THREE.Color(0xffb347),
            emissiveMap: this.textures.createWindowGridTexture(),
            emissiveIntensity: 0.8,
            roughness: 0.25,
            metalness: 0.2
        });
        this.register("windowLit", windowMat, { nightMaxIntensity: 1.5 });

        // Letrero de fábrica
        const signTex = this.textures.createFactorySignTexture();
        const signMat = new THREE.MeshStandardMaterial({
            map: signTex,
            emissive: new THREE.Color(0xffd27d),
            emissiveMap: signTex,
            emissiveIntensity: 0.9,
            roughness: 0.35
        });
        this.register("factorySign", signMat, { nightMaxIntensity: 1.4 });

        // Faroles cálidos
        const lampGlow = new THREE.MeshStandardMaterial({
            color: 0xfff3c4,
            emissive: new THREE.Color(0xffc966),
            emissiveIntensity: 1.2,
            roughness: 0.2
        });
        this.register("lampGlow", lampGlow, { nightMaxIntensity: 2.1, nightMinIntensity: 0 });

        // Contenedores en varios colores
        const containerPalette = {
            red: "#b91c1c",
            green: "#15803d",
            gold: "#d97706",
            blue: "#1d4ed8",
            slate: "#475569"
        };
        for (const [name, hex] of Object.entries(containerPalette)) {
            this.register(`container_${name}`, new THREE.MeshStandardMaterial({
                map: this.textures.createCorrugatedMetalTexture(hex),
                roughness: 0.55,
                metalness: 0.45
            }));
        }

        // Acero inoxidable para tolvas, batidoras y hornos
        this.register("stainless", new THREE.MeshStandardMaterial({
            color: p.stainlessSteel,
            roughness: 0.25,
            metalness: 0.88
        }));

        // Piso industrial de la Mega-Fábrica
        this.register("factoryFloor", new THREE.MeshStandardMaterial({
            map: this.textures.createFactoryFloorTexture(),
            roughness: 0.65,
            metalness: 0.15
        }));

        // Madera para cabañas, troncos y puente colgante
        this.register("cabinWood", new THREE.MeshStandardMaterial({
            map: this.textures.createWoodPlankTexture(),
            roughness: 0.86,
            metalness: 0.04
        }));

        // Asfalto para puentes carreteros y vías de montaña
        this.register("asphalt", new THREE.MeshStandardMaterial({
            map: this.textures.createAsphaltTexture(),
            roughness: 0.88,
            metalness: 0.05
        }));

        // Bastón de caramelo
        this.register("candyCane", new THREE.MeshStandardMaterial({
            map: this.textures.createCandyCaneTexture(),
            roughness: 0.32,
            metalness: 0.08
        }));

        // Masa horneada dorada de panetón
        this.register("panettoneBaked", new THREE.MeshStandardMaterial({
            color: 0xd97706,
            roughness: 0.68
        }));

        // Calor incandescente del horno túnel
        this.register("ovenGlow", new THREE.MeshStandardMaterial({
            color: 0xff7b00,
            emissive: new THREE.Color(0xff4500),
            emissiveIntensity: 2.0,
            roughness: 0.3
        }));

        // Brasas de fogatas
        this.register("emberGlow", new THREE.MeshStandardMaterial({
            color: 0xf97316,
            emissive: new THREE.Color(0xea580c),
            emissiveIntensity: 2.2,
            roughness: 0.4
        }));

        // Tráiler de camión realista
        this.register("truckTrailer", new THREE.MeshStandardMaterial({
            map: this.textures.createTruckTrailerTexture(),
            roughness: 0.42,
            metalness: 0.18
        }));
    }

    register(key, material, options = {}) {
        this._materials.set(key, material);
        if (options.nightMaxIntensity !== undefined) {
            this._nightTargets.push({
                material,
                maxIntensity: options.nightMaxIntensity,
                minIntensity: options.nightMinIntensity ?? 0.12
            });
        }
        if (options.ignoreWireframe) {
            this._wireframeLocked.add(key);
        }
        return material;
    }

    get(key) {
        return this._materials.get(key);
    }

    getPanettoneBox(variantIndex = 0) {
        const idx = Math.abs(Math.floor(variantIndex)) % 3;
        return this._materials.get(`panettoneBox_${idx}`) || this._materials.get("panettoneBox");
    }

    /**
     * Ajusta automáticamente las luces emisivas según qué tan de noche sea (0 = mediodía, 1 = noche cerrada).
     */
    setNightFactor(nightFactor) {
        const clamped = Math.max(0, Math.min(1, nightFactor));
        for (const item of this._nightTargets) {
            item.material.emissiveIntensity =
                item.minIntensity + (item.maxIntensity - item.minIntensity) * clamped;
        }
    }

    setWireframe(enabled) {
        this.isWireframe = Boolean(enabled);
        for (const [key, mat] of this._materials.entries()) {
            if (this._wireframeLocked.has(key)) continue;
            if (Array.isArray(mat)) {
                for (const m of mat) {
                    if ("wireframe" in m) m.wireframe = this.isWireframe;
                }
            } else if ("wireframe" in mat) {
                mat.wireframe = this.isWireframe;
            }
        }
    }

    dispose() {
        for (const mat of this._materials.values()) {
            if (Array.isArray(mat)) {
                mat.forEach((m) => m.dispose());
            } else {
                mat.dispose();
            }
        }
        this._materials.clear();
    }
}
