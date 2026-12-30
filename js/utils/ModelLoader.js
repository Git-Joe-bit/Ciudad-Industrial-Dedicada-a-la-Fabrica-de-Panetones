import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/**
 * Plugin de compatibilidad para KHR_materials_pbrSpecularGlossiness en Three.js r180+.
 * Convierte materiales SpecularGlossiness de modelos GLB a MeshStandardMaterial.
 */
class GLTFSpecularGlossinessPlugin {
    constructor(parser) {
        this.parser = parser;
        this.name = "KHR_materials_pbrSpecularGlossiness";
    }

    getMaterialType(materialIndex) {
        const materialDef = this.parser.json.materials?.[materialIndex];
        if (!materialDef?.extensions?.[this.name]) return null;
        return THREE.MeshStandardMaterial;
    }

    extendMaterialParams(materialIndex, materialParams) {
        const materialDef = this.parser.json.materials?.[materialIndex];
        const ext = materialDef?.extensions?.[this.name];
        if (!ext) return Promise.resolve();

        const pending = [];
        materialParams.color = new THREE.Color(1, 1, 1);
        materialParams.opacity = 1.0;

        if (Array.isArray(ext.diffuseFactor)) {
            const df = ext.diffuseFactor;
            materialParams.color.fromArray(df);
            materialParams.opacity = df[3] ?? 1.0;
        }

        if (ext.diffuseTexture) {
            pending.push(
                this.parser.assignTexture(materialParams, "map", ext.diffuseTexture, THREE.SRGBColorSpace)
            );
        }

        const gloss = ext.glossinessFactor !== undefined ? ext.glossinessFactor : 1.0;
        materialParams.roughness = THREE.MathUtils.clamp(1.0 - gloss * 0.65, 0.15, 0.95);
        materialParams.metalness = 0.08;

        return Promise.all(pending);
    }
}

/**
 * Cargador centralizado de modelos 3D (.glb / .gltf) con caché (POO).
 */
export class ModelLoader {
    constructor() {
        this._loader = new GLTFLoader();
        this._loader.register((parser) => new GLTFSpecularGlossinessPlugin(parser));
        this._cache = new Map();
        this._maxAnisotropy = 1;
    }

    setMaxAnisotropy(value) {
        this._maxAnisotropy = Math.max(1, Math.floor(value || 1));
    }

    _applyAnisotropy(gltf) {
        if (!gltf?.scene || this._maxAnisotropy <= 1) return;
        const maps = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap"];
        gltf.scene.traverse((obj) => {
            if (!obj.isMesh || !obj.material) return;
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const mat of mats) {
                for (const key of maps) {
                    if (mat[key]?.isTexture) {
                        mat[key].anisotropy = this._maxAnisotropy;
                    }
                }
            }
        });
    }

    load(url) {
        const encoded = encodeURI(url);
        if (this._cache.has(encoded)) {
            return this._cache.get(encoded);
        }
        const promise = new Promise((resolve, reject) => {
            this._loader.load(
                encoded,
                (gltf) => {
                    this._applyAnisotropy(gltf);
                    resolve(gltf);
                },
                undefined,
                reject
            );
        });
        this._cache.set(encoded, promise);
        return promise;
    }
}
