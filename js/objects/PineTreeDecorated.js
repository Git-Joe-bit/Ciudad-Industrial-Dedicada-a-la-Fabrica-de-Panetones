import * as THREE from "three";

/**
 * Gran Árbol Navideño central de la plaza alpina (POO).
 * Carga el modelo 3D real (`arbol_central_navidad.glb`), lo escala sobre el pedestal,
 * anima sus focos emisivos de noche y coloca cajas reales de panetón al pie.
 */
export class PineTreeDecorated {
    constructor(config, materialManager, modelLoader = null) {
        this.config = config;
        this.materials = materialManager;
        this.modelLoader = modelLoader;

        this.group = new THREE.Group();
        this.group.name = "CentralChristmasTree";

        const c = config.plaza.center;
        this.group.position.set(c.x, c.y, c.z);
        this.group.scale.setScalar(config.plaza.treeScale);

        this._bulbMats = [];
        this._modelBulbGroups = [];
        this._star = null;
        this._fallbackGroup = null;
    }

    build() {
        // Pedestal circular de piedra/concreto con borde nevado
        const base = new THREE.Mesh(
            new THREE.CylinderGeometry(3.6, 4.1, 0.7, 24),
            this.materials.get("concrete")
        );
        base.position.y = 0.35;
        base.receiveShadow = true;
        this.group.add(base);

        // Cajas reales de Panetón (Amalie, D'Anafria, Gloria) + regalos al pie del árbol
        const giftCount = 8;
        for (let i = 0; i < giftCount; i++) {
            const a = (i / giftCount) * Math.PI * 2 + 0.25;
            const dist = 3.1 + (i % 2) * 0.75;
            const size = 0.85 + (i % 3) * 0.22;
            const mat = i % 2 === 0
                ? this.materials.getPanettoneBox(i >> 1)
                : this.materials.get(i % 3 === 0 ? "christmasRed" : "gold");

            const gift = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat);
            gift.position.set(Math.cos(a) * dist, 0.7 + size / 2, Math.sin(a) * dist);
            gift.rotation.y = a + 0.4;
            gift.castShadow = true;
            this.group.add(gift);
        }

        // Respaldo procedural ligero mientras termina de cargar el GLB
        this._buildFallbackTree();

        if (this.modelLoader) {
            this._loadRealTreeModel();
        }

        return this.group;
    }

    _buildFallbackTree() {
        const fb = new THREE.Group();
        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.65, 0.95, 3.2, 12),
            this.materials.get("trunk")
        );
        trunk.position.y = 2.0;
        trunk.castShadow = true;
        fb.add(trunk);

        const tiers = [
            { r: 4.4, h: 3.8, y: 4.2 },
            { r: 3.6, h: 3.4, y: 6.4 },
            { r: 2.85, h: 3.0, y: 8.4 },
            { r: 2.1, h: 2.6, y: 10.2 },
            { r: 1.35, h: 2.2, y: 11.8 }
        ];
        for (const t of tiers) {
            const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 16), this.materials.get("pineFoliage"));
            cone.position.y = t.y;
            cone.castShadow = true;
            fb.add(cone);
        }

        const starMat = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: new THREE.Color(0xf59e0b),
            emissiveIntensity: 2.0
        });
        this._star = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), starMat);
        this._star.position.y = 13.6;
        fb.add(this._star);

        this._fallbackGroup = fb;
        this.group.add(fb);
    }

    async _loadRealTreeModel() {
        try {
            const gltf = await this.modelLoader.load("./assets/models/arbol_central_navidad.glb");
            const model = gltf.scene;

            // Medir bounding box y normalizar tamaño (alto ~15.5m) apoyado sobre el pedestal (y = 0.65)
            model.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(model);
            const size = new THREE.Vector3();
            const center = new THREE.Vector3();
            box.getSize(size);
            box.getCenter(center);

            const targetHeight = 46.5;
            const scale = targetHeight / Math.max(0.01, size.y);
            model.scale.setScalar(scale);

            model.updateMatrixWorld(true);
            const scaledBox = new THREE.Box3().setFromObject(model);
            const scaledCenter = new THREE.Vector3();
            scaledBox.getCenter(scaledCenter);

            model.position.x -= scaledCenter.x;
            model.position.z -= scaledCenter.z;
            model.position.y += 0.65 - scaledBox.min.y;

            const barkTex = this.materials.textures?.createBarkTexture();
            const lightEmissiveColors = {
                Blue: 0x38bdf8,
                Green: 0x22c55e,
                Light_Emission: 0xfbbf24,
                Light_Glass: 0xef4444,
                Golden_Star: 0xfde047
            };

            const seenMats = new Set();
            model.traverse((child) => {
                if (!child.isMesh) return;
                child.castShadow = true;
                child.receiveShadow = true;

                const mats = Array.isArray(child.material) ? child.material : [child.material];
                for (const mat of mats) {
                    if (!mat || seenMats.has(mat)) continue;
                    seenMats.add(mat);

                    const mName = mat.name || "";
                    if (mName.includes("Bark") && barkTex) {
                        mat.map = barkTex;
                        mat.needsUpdate = true;
                    }

                    if (mName.includes("Needles") || mName.includes("Tinsel")) {
                        mat.side = THREE.DoubleSide;
                        mat.alphaTest = 0.35;
                    }

                    if (mName.includes("Emission") || mName.includes("Light_Glass") || mName.includes("Golden_Star")) {
                        let emColor = lightEmissiveColors.Light_Emission;
                        if (mName.includes("Blue")) emColor = lightEmissiveColors.Blue;
                        else if (mName.includes("Green")) emColor = lightEmissiveColors.Green;
                        else if (mName.includes("Light_Glass")) emColor = lightEmissiveColors.Light_Glass;
                        else if (mName.includes("Golden_Star")) emColor = lightEmissiveColors.Golden_Star;

                        mat.emissive = new THREE.Color(emColor);
                        mat.emissiveIntensity = 1.6;
                        this._modelBulbGroups.push({
                            mat,
                            phase: this._modelBulbGroups.length * 1.15
                        });
                    }
                }
            });

            if (this._fallbackGroup) {
                this.group.remove(this._fallbackGroup);
                this._fallbackGroup = null;
                this._star = null;
            }
            this.group.add(model);
        } catch (err) {
            console.warn("No se pudo cargar christmas_tree_2.glb, usando respaldo:", err);
        }
    }

    update(dt, elapsedTime, nightFactor) {
        if (this._star) {
            this._star.rotation.y += dt * 1.1;
            this._star.material.emissiveIntensity = THREE.MathUtils.smoothstep(nightFactor, 0.18, 0.42) * 2.2;
        }

        const nightBlend = THREE.MathUtils.smoothstep(nightFactor, 0.18, 0.42);
        const baseBoost = nightBlend * (0.7 + nightFactor * 2.1);
        for (const item of this._modelBulbGroups) {
            const wave = Math.sin(elapsedTime * 3.2 + item.phase) * 0.5 + 0.5;
            item.mat.emissiveIntensity = baseBoost * (0.45 + 0.85 * wave);
        }
    }
}
