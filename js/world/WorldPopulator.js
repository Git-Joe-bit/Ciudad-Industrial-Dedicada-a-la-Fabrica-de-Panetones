import * as THREE from "three";

/**
 * Poblamiento ambiental optimizado del archipiélago alpino:
 * - Bosque variado de pinos nevados (InstancedMesh) en múltiples mesetas y laderas
 * - Rocas alpinas irregulares y troncos caídos decorativos
 * - Caminos y plaza central
 * - Barandas perimetrales alrededor de las mesetas
 */
export class WorldPopulator {
    constructor(config, materialManager, terrainBuilder, modelLoader = null) {
        this.config = config;
        this.materials = materialManager;
        this.terrain = terrainBuilder;
        this.modelLoader = modelLoader;

        this.group = new THREE.Group();
        this.group.name = "WorldPopulator";
        this._pineMatrices = [];
        this._fallbackPineMeshes = [];

        // Zonas ocupadas donde no crecen árboles/rocas
        this.occupiedZones = [
            { x: -10, z: -13, r: 30 },  // Mega-Fábrica principal
            { x: 24, z: 24, r: 22 },    // Plaza central del árbol navideño
            { x: 40, z: 16, r: 14 },    // Pista de patinaje sobre hielo
            { x: 46, z: 32, r: 12 },    // Estación de tren Alpino
            { x: 24, z: -8, r: 14 },    // Cinta transportadora
            { x: -86, z: -68, r: 28 },  // Planta Silos (Meseta B)
            { x: 92, z: -8, r: 32 },    // Logística y Bodega (Meseta C)
            { x: 126, z: -2, r: 13 },   // Helipuerto
            { x: -78, z: 60, r: 22 },   // Cabañas y Fogatas (Meseta D)
            { x: -16, z: 86, r: 12 },   // Mirador Sur (Meseta E)
            { x: -14, z: 46, r: 9 },    // Estación Central Teleférico
            { x: -68, z: 74, r: 9 },    // Estación Villa Teleférico
            { x: 52, z: 54, r: 16 },    // Torre Corporativa & Faro del Panetón
            { x: 305, z: 72, r: 22 },   // Gran Rueda de la Fortuna
            { x: 305, z: 120, r: 16 },  // Globo de Nieve Gigante Parque
            { x: 152, z: 86, r: 15 },   // Globo de Nieve Exhibición
            { x: -134, z: -90, r: 28 }, // Torres de Refrigeración Hiperboloides NW
            { x: 68, z: -390, r: 28 }   // Torres de Refrigeración Hiperboloides N
        ];
        for (const factory of Object.values(config.megaFactories)) {
            const p = factory.position;
            this.occupiedZones.push({ x: p.x, z: p.z, r: Math.hypot(factory.width, factory.depth) * 0.5 + 9 });
        }
        for (const factory of Object.values(config.mediumFactories)) {
            if (Array.isArray(factory)) {
                factory.forEach((f) => this.occupiedZones.push({ x: f.position.x, z: f.position.z, r: 22 }));
            } else if (factory.position) {
                this.occupiedZones.push({ x: factory.position.x, z: factory.position.z, r: 22 });
            }
        }
        for (const factory of Object.values(config.smallFactories)) {
            if (Array.isArray(factory)) {
                factory.forEach((f) => this.occupiedZones.push({ x: f.position.x, z: f.position.z, r: 12 }));
            } else if (factory.position) {
                this.occupiedZones.push({ x: factory.position.x, z: factory.position.z, r: 12 });
            }
        }
        for (const cabin of config.cabins) {
            this.occupiedZones.push({ x: cabin.x, z: cabin.z, r: 8.5 });
        }
        for (const fire of config.campfires || []) {
            this.occupiedZones.push({ x: fire.x, z: fire.z, r: 6.5 });
        }
        for (const pt of config.trucks?.portals || []) {
            this.occupiedZones.push({ x: pt.x, z: pt.z, r: 14.0 });
        }
    }

    _hash(seed) {
        const s = Math.sin(seed * 91.3458) * 47453.5453;
        return s - Math.floor(s);
    }

    _isNearInteriorMountain(x, z) {
        for (const m of this.config.terrain.interiorMountains || []) {
            if (Math.hypot(x - m.x, z - m.z) < m.radius * 1.5) return true;
        }
        return false;
    }

    _isOccupied(x, z) {
        for (const zc of this.occupiedZones) {
            if (Math.hypot(x - zc.x, z - zc.z) < zc.r) return true;
        }
        return false;
    }

    _isFlatGroundForProp(x, z, y, radius = 2.4, maxDiff = 1.15) {
        if (this.terrain.getCellHeightVariance(x, z) > 2.6) return false;
        for (const [dx, dz] of [[radius, 0], [-radius, 0], [0, radius], [0, -radius]]) {
            if (Math.abs(this.terrain.getMeshHeightAt(x + dx, z + dz) - y) > maxDiff) {
                return false;
            }
        }
        return true;
    }

    build() {
        this._buildPathways();
        this._buildInstancedPines();
        this._buildMountainSidePines();
        this._buildInstancedRocks();
        this._buildFallenLogs();
        this._buildCliffSafetyFences();
        return this.group;
    }

    _buildPathways() {
        const pathMat = this.materials.get("concrete");

        // Plaza circular en Meseta A (alrededor del Árbol Central GLB)
        const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 14.0, 0.18, 36), pathMat);
        plazaDisc.position.set(24, 42.09, 24);
        plazaDisc.receiveShadow = true;
        this.group.add(plazaDisc);

        // Sendero plaza -> entrada frontal fábrica
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.16, 16), pathMat);
        p1.position.set(-4, 42.08, 9);
        p1.rotation.y = -0.35;
        p1.receiveShadow = true;
        this.group.add(p1);

        // Sendero plaza -> puente colgante Meseta D
        const p2 = new THREE.Mesh(new THREE.BoxGeometry(24, 0.16, 5.2), pathMat);
        p2.position.set(-16, 42.08, 28);
        p2.rotation.y = -0.45;
        p2.receiveShadow = true;
        this.group.add(p2);

        // Camino asfalto en Meseta A conectando patio -> puente carretero Meseta C
        const roadA = new THREE.Mesh(new THREE.BoxGeometry(22, 0.16, 9.5), this.materials.get("asphalt"));
        roadA.position.set(32, 42.08, -6);
        roadA.receiveShadow = true;
        this.group.add(roadA);
    }

    _buildInstancedPines() {
        const count = this.config.population.pineCount;

        const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 2.2, 7);
        trunkGeo.translate(0, 1.1, 0);

        const foliageGeo = new THREE.ConeGeometry(1.9, 5.4, 8);
        foliageGeo.translate(0, 4.2, 0);

        const snowGeo = new THREE.ConeGeometry(1.38, 2.7, 8);
        snowGeo.translate(0, 5.6, 0);

        const trunks = new THREE.InstancedMesh(trunkGeo, this.materials.get("trunk"), count);
        const foliage = new THREE.InstancedMesh(foliageGeo, this.materials.get("pineFoliage"), count);
        const snowCaps = new THREE.InstancedMesh(snowGeo, this.materials.get("snowCap"), count);

        trunks.castShadow = false;
        foliage.castShadow = false;
        foliage.receiveShadow = true;
        snowCaps.castShadow = false;

        const dummy = new THREE.Object3D();
        let placed = 0;
        let attempt = 0;

        while (placed < count && attempt < count * 18) {
            attempt++;
            const angle = this._hash(attempt * 3 + 1) * Math.PI * 2;
            const r = 18 + this._hash(attempt * 7 + 2) * 790;
            const x = Math.cos(angle) * r;
            const z = Math.sin(angle) * r;

            if (this._isOccupied(x, z) || this._isNearAnyBridgeOrPortal(x, z) || this._isNearInteriorMountain(x, z)) {
                continue;
            }

            const y = this.terrain.getMeshHeightAt(x, z);
            if (y < 23 || !this._isFlatGroundForProp(x, z, y, 2.3, 1.1)) continue;

            const scaleXZ = 0.65 + this._hash(attempt * 13) * 0.85;
            const scaleY = scaleXZ * (0.88 + this._hash(attempt * 29) * 0.35);
            dummy.position.set(x, y - 0.35, z);
            dummy.rotation.set(
                (this._hash(attempt * 17) - 0.5) * 0.04,
                this._hash(attempt * 19) * Math.PI * 2,
                (this._hash(attempt * 23) - 0.5) * 0.04
            );
            dummy.scale.set(scaleXZ, scaleY, scaleXZ);
            dummy.updateMatrix();

            trunks.setMatrixAt(placed, dummy.matrix);
            foliage.setMatrixAt(placed, dummy.matrix);
            snowCaps.setMatrixAt(placed, dummy.matrix);
            this._pineMatrices.push(dummy.matrix.clone());
            placed++;
        }

        trunks.count = placed;
        foliage.count = placed;
        snowCaps.count = placed;

        trunks.instanceMatrix.needsUpdate = true;
        foliage.instanceMatrix.needsUpdate = true;
        snowCaps.instanceMatrix.needsUpdate = true;

        this._fallbackPineMeshes = [trunks, foliage, snowCaps];
        this.group.add(trunks, foliage, snowCaps);

        if (this.modelLoader && this._pineMatrices.length > 0) {
            this._upgradePinesWithRealModel();
        }
    }

    _buildMountainSidePines() {
        const count = this.config.population.slopePineCount ?? 0;
        if (count <= 0) return;

        const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 2.2, 7);
        trunkGeo.translate(0, 1.1, 0);
        const foliageGeo = new THREE.ConeGeometry(1.9, 5.4, 8);
        foliageGeo.translate(0, 4.2, 0);
        const snowGeo = new THREE.ConeGeometry(1.38, 2.7, 8);
        snowGeo.translate(0, 5.6, 0);

        const trunks = new THREE.InstancedMesh(trunkGeo, this.materials.get("trunk"), count);
        const foliage = new THREE.InstancedMesh(foliageGeo, this.materials.get("pineFoliage"), count);
        const snowCaps = new THREE.InstancedMesh(snowGeo, this.materials.get("snowCap"), count);
        trunks.castShadow = false;
        foliage.castShadow = false;
        foliage.receiveShadow = true;
        snowCaps.castShadow = false;

        const dummy = new THREE.Object3D();
        const peaks = this.config.terrain.interiorMountains || [];
        let placed = 0;
        const maxAttempts = count * 32;

        for (let attempt = 1; attempt <= maxAttempts && placed < count; attempt++) {
            let x;
            let z;
            const region = attempt % 3;

            if (region === 0 && peaks.length > 0) {
                const peak = peaks[Math.floor(this._hash(attempt * 7) * peaks.length)];
                const a = this._hash(attempt * 13) * Math.PI * 2;
                const radius = peak.radius * (0.62 + this._hash(attempt * 19) * 0.74);
                x = peak.x + Math.cos(a) * radius;
                z = peak.z + Math.sin(a) * radius;
            } else if (region === 1) {
                const plateau = this.config.terrain.plateaus[
                    Math.floor(this._hash(attempt * 23) * this.config.terrain.plateaus.length)
                ];
                const a = this._hash(attempt * 29) * Math.PI * 2;
                const radius = plateau.radius + 4 + this._hash(attempt * 31) *
                    Math.max(4, plateau.slopeRadius - plateau.radius - 8);
                x = plateau.x + Math.cos(a) * radius;
                z = plateau.z + Math.sin(a) * radius;
            } else {
                const a = this._hash(attempt * 37) * Math.PI * 2;
                const radius = this.config.terrain.mountainRingInner + 60 +
                    this._hash(attempt * 41) * (this.config.terrain.mountainRingOuter - this.config.terrain.mountainRingInner - 420);
                x = Math.cos(a) * radius;
                z = Math.sin(a) * radius;
            }

            if (this._isOccupied(x, z) || this._isNearAnyBridgeOrPortal(x, z)) continue;
            const y = this.terrain.getMeshHeightAt(x, z);
            const slope = this.terrain.getCellHeightVariance(x, z);
            // El bosque llano ya cubre las cimas; estas instancias se reservan para pendientes.
            if (y < 12 || slope < 2.7 || slope > 90) continue;

            const scaleXZ = 0.52 + this._hash(attempt * 43) * 0.52;
            const scaleY = scaleXZ * (0.9 + this._hash(attempt * 47) * 0.28);
            dummy.position.set(x, y - 0.3, z);
            dummy.rotation.set(0, this._hash(attempt * 53) * Math.PI * 2, 0);
            dummy.scale.set(scaleXZ, scaleY, scaleXZ);
            dummy.updateMatrix();

            trunks.setMatrixAt(placed, dummy.matrix);
            foliage.setMatrixAt(placed, dummy.matrix);
            snowCaps.setMatrixAt(placed, dummy.matrix);
            this._pineMatrices.push(dummy.matrix.clone());
            placed++;
        }

        trunks.count = placed;
        foliage.count = placed;
        snowCaps.count = placed;
        for (const mesh of [trunks, foliage, snowCaps]) mesh.instanceMatrix.needsUpdate = true;
        this._fallbackPineMeshes.push(trunks, foliage, snowCaps);
        this.group.add(trunks, foliage, snowCaps);
    }

    async _upgradePinesWithRealModel() {
        try {
            const gltf = await this.modelLoader.load("./assets/models/pino_alpino_instanciado.glb");
            let barkGeo = null;
            let leavesGeo = null;

            gltf.scene.traverse((child) => {
                if (!child.isMesh) return;
                const matName = child.material?.name || "";
                const meshName = child.name || "";
                if (matName.includes("Bark") || meshName.includes("Bark")) {
                    barkGeo = child.geometry;
                } else if (matName.includes("Leaves") || meshName.includes("Leaves")) {
                    leavesGeo = child.geometry;
                }
            });

            if (!barkGeo || !leavesGeo) return;

            const total = this._pineMatrices.length;
            const realBarkMat = this.materials.get("trunk");
            const realLeafMat = new THREE.MeshStandardMaterial({
                color: 0x2d7349,
                roughness: 0.82,
                metalness: 0.02,
                side: THREE.DoubleSide
            });
            this.materials.register("pineRealLeaves", realLeafMat);

            const barkInst = new THREE.InstancedMesh(barkGeo, realBarkMat, total);
            const leafInst = new THREE.InstancedMesh(leavesGeo, realLeafMat, total);
            barkInst.castShadow = false;
            leafInst.castShadow = false;
            leafInst.receiveShadow = true;

            for (let i = 0; i < total; i++) {
                barkInst.setMatrixAt(i, this._pineMatrices[i]);
                leafInst.setMatrixAt(i, this._pineMatrices[i]);
            }
            barkInst.instanceMatrix.needsUpdate = true;
            leafInst.instanceMatrix.needsUpdate = true;

            for (const m of this._fallbackPineMeshes) {
                this.group.remove(m);
            }
            this._fallbackPineMeshes = [];
            this.group.add(barkInst, leafInst);
        } catch (err) {
            console.warn("No se pudo cargar pine_normal.glb, manteniendo pinos base:", err);
        }
    }

    _buildInstancedRocks() {
        const count = this.config.population.rockCount;
        const rockGeo = new THREE.DodecahedronGeometry(1.4, 0);
        const rocks = new THREE.InstancedMesh(rockGeo, this.materials.get("rock"), count);
        rocks.castShadow = false;
        rocks.receiveShadow = true;

        const dummy = new THREE.Object3D();
        let placed = 0;

        for (let i = 0; i < count * 8 && placed < count; i++) {
            const angle = this._hash(i * 11 + 5) * Math.PI * 2;
            const r = 38 + this._hash(i * 17 + 7) * 790;
            const x = Math.cos(angle) * r;
            const z = Math.sin(angle) * r;
            if (this._isOccupied(x, z) || this._isNearAnyBridgeOrPortal(x, z) || this._isNearInteriorMountain(x, z)) continue;

            const y = this.terrain.getMeshHeightAt(x, z);
            if (y < 16 || !this._isFlatGroundForProp(x, z, y, 1.8, 1.6)) continue;

            dummy.position.set(x, y - 0.4, z);
            dummy.rotation.set(this._hash(i * 3) * 3, this._hash(i * 5) * 3, this._hash(i * 7) * 3);
            dummy.scale.set(
                0.7 + this._hash(i * 13) * 2.1,
                0.55 + this._hash(i * 19) * 1.6,
                0.7 + this._hash(i * 23) * 2.1
            );
            dummy.updateMatrix();
            rocks.setMatrixAt(placed, dummy.matrix);
            placed++;
        }

        rocks.count = placed;
        rocks.instanceMatrix.needsUpdate = true;
        this.group.add(rocks);
    }

    _buildFallenLogs() {
        const logGeo = new THREE.CylinderGeometry(0.32, 0.36, 3.6, 8);
        logGeo.rotateZ(Math.PI / 2);

        const spots = [
            { x: -56, z: 68, rotY: 0.4 },
            { x: -64, z: 78, rotY: -0.7 },
            { x: -12, z: 42, rotY: 1.1 },
            { x: 24, z: 26, rotY: 0.2 }
        ];

        for (const s of spots) {
            const y = this.terrain.getMeshHeightAt(s.x, s.z);
            const log = new THREE.Mesh(logGeo, this.materials.get("trunk"));
            log.position.set(s.x, y + 0.25, s.z);
            log.rotation.y = s.rotY;
            log.castShadow = true;
            this.group.add(log);
        }
    }

    _isNearAnyBridgeOrPortal(x, z) {
        const b = this.config.bridges;
        for (const val of Object.values(b)) {
            if (Array.isArray(val)) {
                for (let i = 0; i < val.length - 1; i++) {
                    if (this._distToSegment2D(x, z, val[i], val[i + 1]) < 9.5) return true;
                }
            } else if (val && val.from && val.to) {
                const margin = (val.width ?? 8) * 0.65 + 4.5;
                if (this._distToSegment2D(x, z, val.from, val.to) < margin) return true;
            }
        }
        // Helipuerto, estaciones de teleférico y estación de tren
        if (Math.hypot(x - 152, z + 2) < 12) return true;
        if (Math.hypot(x + 14, z - 54) < 10) return true;
        if (Math.hypot(x + 78, z - 84) < 10) return true;
        if (Math.hypot(x + 90, z + 52) < 10) return true;
        if (Math.hypot(x - 96, z + 36) < 10) return true;
        if (Math.hypot(x - 46, z - 32) < 10) return true;
        return false;
    }

    _distToSegment2D(px, pz, a, b) {
        const vx = b.x - a.x;
        const vz = b.z - a.z;
        const lenSq = vx * vx + vz * vz;
        if (lenSq < 0.001) return Math.hypot(px - a.x, pz - a.z);
        const t = THREE.MathUtils.clamp(((px - a.x) * vx + (pz - a.z) * vz) / lenSq, 0, 1);
        return Math.hypot(px - (a.x + vx * t), pz - (a.z + vz * t));
    }

    _buildCliffSafetyFences() {
        const postGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.3, 6);
        const railGeo = new THREE.BoxGeometry(0.08, 0.12, 4.4);

        const dummy = new THREE.Object3D();
        const fenceMatrices = [];
        const railMatrices = [];

        for (const p of this.config.terrain.plateaus) {
            const rimR = p.radius - 1.5;
            const segs = Math.max(16, Math.floor((2 * Math.PI * rimR) / 5.5));
            for (let i = 0; i < segs; i++) {
                const a = (i / segs) * Math.PI * 2;
                const x = p.x + Math.cos(a) * rimR;
                const z = p.z + Math.sin(a) * rimR;

                if (this._isNearAnyBridgeOrPortal(x, z)) continue;

                dummy.position.set(x, p.y + 0.65, z);
                dummy.rotation.set(0, -a, 0);
                dummy.scale.set(1, 1, 1);
                dummy.updateMatrix();
                fenceMatrices.push(dummy.matrix.clone());

                dummy.position.set(x, p.y + 1.15, z);
                dummy.updateMatrix();
                railMatrices.push(dummy.matrix.clone());
            }
        }

        const posts = new THREE.InstancedMesh(postGeo, this.materials.get("darkSteel"), fenceMatrices.length);
        const rails = new THREE.InstancedMesh(railGeo, this.materials.get("gold"), railMatrices.length);

        for (let i = 0; i < fenceMatrices.length; i++) {
            posts.setMatrixAt(i, fenceMatrices[i]);
            rails.setMatrixAt(i, railMatrices[i]);
        }
        posts.instanceMatrix.needsUpdate = true;
        rails.instanceMatrix.needsUpdate = true;
        this.group.add(posts, rails);
    }
}
