import * as THREE from "three";

/**
 * Decoración Navideña Masiva, Regalos 3D y Árboles Escaneados (POO):
 * - Cajas de regalo 3D con lazos (`./assets/models/regalos_navidad_set.glb`) instanciadas por toda la metrópoli
 * - Árboles navideños escaneados (`./assets/models/arbol_navidad_escaneado_opt.glb`)
 * - Coronas navideñas con lazo rojo en entradas de fábricas
 * - Guirnaldas luminosas, esferas gigantes y tótems de identidad por meseta
 */
export class ChristmasDecorations {
    constructor(config, materialManager, terrainBuilder, modelLoader) {
        this.config = config;
        this.materials = materialManager;
        this.terrain = terrainBuilder;
        this.modelLoader = modelLoader;

        this.group = new THREE.Group();
        this.group.name = "ChristmasDecorations";

        this._scannedTreeSpots = [];
        this._giftSpots = [];
        this._twinkleMats = [];
        this._nightLightObjects = [];
        this._totemRings = [];
        this._lightSculptures = [];
        this._magicSparkles = null;
    }

    build() {
        this._collectPlacementSpots();
        this._buildFactoryWreaths();
        this._buildPlazaOrnamentsAndTotems();
        this._buildFestiveGarlands();
        this._buildLightFigures();
        this._buildOutdoorPanettoneStacks();
        this._buildMagicSparkles();

        if (this.modelLoader) {
            this._loadPresentBoxSets();
            this._loadScannedChristmasTrees();
        }
        return this.group;
    }

    _hash(n) {
        const s = Math.sin(n * 78.233 + 11.41) * 43758.5453;
        return s - Math.floor(s);
    }

    _collectPlacementSpots() {
        // 1) Árboles navideños escaneados (42 plazas y entradas emblemáticas)
        const cTree = this.config.plaza.center;
        const treeCandidates = [];

        // Pareja flanqueando la plaza central (despejados respecto al árbol principal)
        treeCandidates.push(
            { x: cTree.x - 16, z: cTree.z + 12, scale: 12.0 },
            { x: cTree.x + 18, z: cTree.z + 12, scale: 12.5 }
        );

        // En cada meseta del archipiélago (evitando centro ocupado de las megafábricas)
        for (let i = 0; i < this.config.terrain.plateaus.length; i++) {
            const p = this.config.terrain.plateaus[i];
            if (p.id === "main") continue;
            const ang = (i * 1.9) % (Math.PI * 2);
            const dist = Math.min(p.radius * 0.56, 26 + (i % 3) * 8);
            treeCandidates.push({
                x: p.x + Math.cos(ang) * dist,
                z: p.z + Math.sin(ang) * dist,
                scale: p.style === "high_citadel" ? 14.0 : 10.5 + (i % 3) * 1.4
            });
            for (const [j, offset] of [Math.PI * 0.72, Math.PI * 1.48].entries()) {
                const sideAngle = ang + offset;
                const sideDist = p.radius * (j === 0 ? 0.72 : 0.84);
                treeCandidates.push({
                    x: p.x + Math.cos(sideAngle) * sideDist,
                    z: p.z + Math.sin(sideAngle) * sideDist,
                    scale: 8.8 + ((i + j) % 4) * 0.9
                });
            }
        }

        // Árboles adicionales en plazas de Mega-Fábricas Titanes y Villas
        const extraTreeSpots = [
            { x: -295, z: -326, scale: 12.2 },
            { x: -252, z: -344, scale: 10.5 },
            { x: 225, z: -322, scale: 11.0 },
            { x: 345, z: 205, scale: 10.6 },
            { x: -400, z: 285, scale: 10.4 },
            { x: -112, z: 215, scale: 9.8 },
            { x: 415, z: 14, scale: 9.4 },
            { x: -142, z: -108, scale: 11.2 }
        ];

        for (const s of [...treeCandidates, ...extraTreeSpots]) {
            const y = this.terrain.getMeshHeightAt(s.x, s.z);
            if (y < 20) continue;
            this._scannedTreeSpots.push({ x: s.x, y: y - 0.2, z: s.z, scale: s.scale });
        }

        // 2) Cajas de regalo 3D por TODOS lados (plazas, árboles, cabañas, fábricas, kioscos)
        // A) Alrededor del Árbol Central principal
        for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2 + 0.15;
            const r = 4.4 + (i % 3) * 1.25;
            this._giftSpots.push({
                x: cTree.x + Math.cos(a) * r,
                y: cTree.y + 0.72,
                z: cTree.z + Math.sin(a) * r,
                scale: 1.45 + (i % 3) * 0.35,
                rotY: a * 1.7,
                variant: i % 3
            });
        }

        // B) Al pie de cada árbol navideño escaneado
        for (let i = 0; i < this._scannedTreeSpots.length; i++) {
            const ts = this._scannedTreeSpots[i];
            for (let g = 0; g < 2; g++) {
                const a = (i * 1.3 + g * 2.4) % (Math.PI * 2);
                const r = 2.6 + g * 0.95;
                this._giftSpots.push({
                    x: ts.x + Math.cos(a) * r,
                    y: ts.y,
                    z: ts.z + Math.sin(a) * r,
                    scale: 1.28 + ((i + g) % 3) * 0.3,
                    rotY: a,
                    variant: (i + g) % 3
                });
            }
        }

        // C) Frente e interior del recibidor de todas las Mega-Fábricas
        for (const [k, spec] of Object.entries(this.config.megaFactories)) {
            const frontZ = spec.position.z + spec.depth * 0.5 + 3.6;
            for (let g = -2; g <= 2; g += 2) {
                this._giftSpots.push({
                    x: spec.position.x + g * 5.2,
                    y: spec.position.y,
                    z: frontZ,
                    scale: 1.45 + (Math.abs(g) === 0 ? 0.35 : 0),
                    rotY: g * 0.45,
                    variant: (k.length + Math.abs(g)) % 3
                });
            }
            // Regalos también dentro de los vestíbulos de exhibición
            this._giftSpots.push({
                x: spec.position.x - 4.5,
                y: spec.position.y + 0.5,
                z: spec.position.z + spec.depth * 0.36,
                scale: 1.35,
                rotY: 0.4,
                variant: k.length % 3
            });
        }

        // C2) Escaparates de regalos frente a las plantas medianas y talleres.
        const mediumSites = [];
        for (const [type, value] of Object.entries(this.config.mediumFactories)) {
            if (value?.position) mediumSites.push({ type, position: value.position });
            if (Array.isArray(value?.extras)) mediumSites.push(...value.extras);
        }
        mediumSites.forEach((site, i) => {
            for (const dx of [-4.8, 0, 4.8]) {
                this._giftSpots.push({
                    x: site.position.x + dx,
                    y: site.position.y,
                    z: site.position.z + 11.8,
                    scale: dx === 0 ? 1.36 : 1.08,
                    rotY: dx * 0.08,
                    variant: (i + Math.round(Math.abs(dx))) % 3
                });
            }
        });

        const smallSites = [];
        for (const [type, value] of Object.entries(this.config.smallFactories)) {
            if (value?.position) smallSites.push({ type, position: value.position });
            if (Array.isArray(value?.extras)) smallSites.push(...value.extras);
        }
        smallSites.forEach((site, i) => {
            for (const dx of [-3.2, 3.2]) {
                this._giftSpots.push({
                    x: site.position.x + dx,
                    y: site.position.y,
                    z: site.position.z + 8.0,
                    scale: 0.95 + (i % 3) * 0.12,
                    rotY: dx * 0.1,
                    variant: (i + (dx > 0 ? 1 : 0)) % 3
                });
            }
        });

        // D) Parejas de regalos frente a todas las cabañas y paquetes en las fogatas.
        for (let i = 0; i < this.config.cabins.length; i++) {
            const cb = this.config.cabins[i];
            const dist = 4.6;
            for (const side of [-1, 1]) {
                const a = cb.rotY + side * 0.35;
                this._giftSpots.push({
                    x: cb.x + Math.sin(a) * dist,
                    y: cb.y,
                    z: cb.z + Math.cos(a) * dist,
                    scale: 1.0 + (((i + side + 3) % 3) * 0.18),
                    rotY: a + 0.3,
                    variant: (i + (side > 0 ? 1 : 2)) % 3
                });
            }
        }

        for (let i = 0; i < (this.config.campfires?.length ?? 0); i++) {
            const cf = this.config.campfires[i];
            this._giftSpots.push({
                x: cf.x + 2.4,
                y: cf.y,
                z: cf.z - 1.8,
                scale: 1.25,
                rotY: i * 0.9,
                variant: (i + 1) % 3
            });
        }

        // E) En cada meseta alrededor de plazas, exhibiciones, estaciones y puentes
        for (let i = 0; i < this.config.terrain.plateaus.length; i++) {
            const p = this.config.terrain.plateaus[i];
            for (let j = 0; j < 4; j++) {
                const a = i * 1.1 + j * Math.PI / 2;
                const r = p.radius * (j % 2 === 0 ? 0.64 : 0.76);
                const gx = p.x + Math.cos(a) * r;
                const gz = p.z + Math.sin(a) * r;
                const gy = this.terrain.getMeshHeightAt(gx, gz);
                if (gy >= p.y - 0.5) {
                    this._giftSpots.push({
                        x: gx,
                        y: gy,
                        z: gz,
                        scale: 1.25 + (j % 2) * 0.22,
                        rotY: a * 1.4,
                        variant: (i + j) % 3
                    });
                }
            }
        }

        // F) Junto a kioscos, estación de tren y patio logístico
        for (let i = 0; i < this.config.winterPlaza.kiosks.length; i++) {
            const k = this.config.winterPlaza.kiosks[i];
            for (const dx of [-2.6, 2.6]) {
                this._giftSpots.push({
                    x: k.x + dx,
                    y: k.y,
                    z: k.z + 1.4,
                    scale: 1.18,
                    rotY: k.rotY + dx * 0.3,
                    variant: (i + (dx > 0 ? 1 : 0)) % 3
                });
            }
        }
    }

    async _loadPresentBoxSets() {
        try {
            const gltf = await this.modelLoader.load("./assets/models/regalos_navidad_set.glb");
            gltf.scene.updateMatrixWorld(true);

            const normalizedParts = [];
            gltf.scene.traverse((child) => {
                if (!child.isMesh || !child.geometry) return;

                const geo = child.geometry.clone();
                geo.applyMatrix4(child.matrixWorld);
                geo.computeBoundingBox();

                const box = geo.boundingBox;
                const size = new THREE.Vector3();
                const center = new THREE.Vector3();
                box.getSize(size);
                box.getCenter(center);

                const invScale = 1 / Math.max(0.05, size.y);
                geo.translate(-center.x, -box.min.y, -center.z);
                geo.scale(invScale, invScale, invScale);
                geo.computeVertexNormals();

                const mat = child.material?.clone() ?? this.materials.get("christmasRed");
                mat.side = THREE.DoubleSide;
                normalizedParts.push({ geo, mat });
            });

            if (normalizedParts.length === 0) return;

            const buckets = normalizedParts.map(() => []);
            for (const sp of this._giftSpots) {
                buckets[sp.variant % buckets.length].push(sp);
            }

            const dummy = new THREE.Object3D();
            for (let b = 0; b < normalizedParts.length; b++) {
                const spots = buckets[b];
                if (spots.length === 0) continue;

                const { geo, mat } = normalizedParts[b];
                const inst = new THREE.InstancedMesh(geo, mat, spots.length);
                inst.castShadow = false;
                inst.receiveShadow = true;
                inst.name = `InstancedPresents_${b}`;

                for (let i = 0; i < spots.length; i++) {
                    const sp = spots[i];
                    dummy.position.set(sp.x, sp.y, sp.z);
                    dummy.rotation.set(0, sp.rotY, 0);
                    dummy.scale.setScalar(sp.scale);
                    dummy.updateMatrix();
                    inst.setMatrixAt(i, dummy.matrix);
                }
                inst.instanceMatrix.needsUpdate = true;
                this.group.add(inst);
            }
        } catch (err) {
            console.warn("No se pudo cargar christmas_present_box_set.glb:", err);
        }
    }

    async _loadScannedChristmasTrees() {
        try {
            const gltf = await this.modelLoader.load("./assets/models/arbol_navidad_escaneado_opt.glb");
            let treeGeo = null;
            let treeMat = null;

            gltf.scene.traverse((child) => {
                if (!child.isMesh || !child.geometry || treeGeo) return;
                treeGeo = child.geometry;
                treeMat = child.material?.clone();
            });

            if (!treeGeo || !treeMat || this._scannedTreeSpots.length === 0) return;
            treeMat.roughness = 0.78;
            treeMat.metalness = 0.05;

            const count = this._scannedTreeSpots.length;
            const inst = new THREE.InstancedMesh(treeGeo, treeMat, count);
            inst.castShadow = true;
            inst.receiveShadow = true;
            inst.name = "InstancedScannedTrees";

            const dummy = new THREE.Object3D();
            for (let i = 0; i < count; i++) {
                const s = this._scannedTreeSpots[i];
                dummy.position.set(s.x, s.y - 0.1, s.z);
                dummy.rotation.set(0, this._hash(i * 19) * Math.PI * 2, 0);
                dummy.scale.setScalar(s.scale * 1.25);
                dummy.updateMatrix();
                inst.setMatrixAt(i, dummy.matrix);
            }
            inst.instanceMatrix.needsUpdate = true;
            this.group.add(inst);
        } catch (err) {
            console.warn("No se pudo cargar tree_scan_opt.glb:", err);
        }
    }

    /**
     * Coronas navideñas monumentales sobre la entrada frontal de cada Mega-Fábrica.
     */
    _buildFactoryWreaths() {
        const ringGeo = new THREE.TorusGeometry(2.1, 0.48, 10, 22);
        const bowGeo = new THREE.BoxGeometry(1.1, 0.7, 0.4);
        const lightGeo = new THREE.SphereGeometry(0.18, 6, 6);

        for (const spec of Object.values(this.config.megaFactories)) {
            const wreath = new THREE.Group();
            wreath.position.set(spec.position.x, spec.position.y + 10.2, spec.position.z + spec.depth / 2 + 0.65);

            const scale = spec.width > 100 ? 1.45 : 1.0;
            wreath.scale.setScalar(scale);

            wreath.add(new THREE.Mesh(ringGeo, this.materials.get("christmasGreen")));

            const bow = new THREE.Mesh(bowGeo, this.materials.get("christmasRed"));
            bow.position.set(0, -1.9, 0.25);
            wreath.add(bow);

            for (let i = 0; i < 8; i++) {
                const a = (i / 8) * Math.PI * 2;
                const bulb = new THREE.Mesh(
                    lightGeo,
                    this.materials.get(i % 2 === 0 ? "lampGlow" : "christmasRed")
                );
                bulb.position.set(Math.cos(a) * 2.1, Math.sin(a) * 2.1, 0.45);
                wreath.add(bulb);
                this._nightLightObjects.push(bulb);
            }

            this.group.add(wreath);
        }
    }

    /**
     * Adornos gigantes y tótems luminosos que dan personalidad única a mesetas clave.
     */
    _buildPlazaOrnamentsAndTotems() {
        const c = this.config.plaza.center;

        // Pilares festivos tipo cascanueces / caramelos gigantes alrededor de la plaza central
        const colMat = this.materials.get("christmasRed");
        const goldMat = this.materials.get("gold");
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2 + 0.5;
            const r = 13.5;
            const px = c.x + Math.cos(a) * r;
            const pz = c.z + Math.sin(a) * r;

            const col = new THREE.Group();
            col.position.set(px, c.y, pz);
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.2, 10), colMat);
            post.position.y = 2.1;
            post.castShadow = true;
            col.add(post);

            const cap = new THREE.Mesh(new THREE.SphereGeometry(0.72, 12, 10), goldMat);
            cap.position.y = 4.55;
            col.add(cap);
            this.group.add(col);
        }

        // Esferas gigantes navideñas y tótems de identidad en mesetas destacadas
        const landmarks = [
            { plateauId: "citadelSummit", color: 0xfbbf24, icon: "star" },
            { plateauId: "cryoReactorPlateau", color: 0x38bdf8, icon: "crystal" },
            { plateauId: "glacierHarbor", color: 0x60a5fa, icon: "crystal" },
            { plateauId: "royalCocoaHighland", color: 0xf59e0b, icon: "bauble" },
            { plateauId: "santaWorkshopRidge", color: 0xef4444, icon: "bauble" },
            { plateauId: "emeraldLookout", color: 0x22c55e, icon: "bauble" },
            { plateauId: "eastCrystalPeak", color: 0xa855f7, icon: "crystal" }
        ];

        for (const lm of landmarks) {
            const p = this.config.terrain.plateaus.find((pl) => pl.id === lm.plateauId);
            if (!p) continue;

            const tx = p.x + p.radius * 0.42;
            const tz = p.z + p.radius * 0.42;
            const ty = p.y;

            const totem = new THREE.Group();
            totem.position.set(tx, ty, tz);

            const ped = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.4, 1.2, 12), this.materials.get("concrete"));
            ped.position.y = 0.6;
            totem.add(ped);

            const orbMat = new THREE.MeshStandardMaterial({
                color: lm.color,
                emissive: new THREE.Color(lm.color),
                emissiveIntensity: 0.7,
                roughness: 0.2,
                metalness: 0.6
            });
            this._twinkleMats.push(orbMat);

            const shape = lm.icon === "crystal"
                ? new THREE.OctahedronGeometry(2.1, 0)
                : new THREE.SphereGeometry(1.85, 16, 12);
            const emblem = new THREE.Mesh(shape, orbMat);
            emblem.position.y = 3.6;
            emblem.castShadow = true;
            totem.add(emblem);

            const ring = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.2, 8, 24), goldMat);
            ring.position.y = 3.6;
            totem.add(ring);
            this._totemRings.push(ring);

            this.group.add(totem);
        }
    }

    /**
     * Guirnaldas luminosas tendidas entre postes en las plazas principales y entrada de fábricas.
     */
    _buildFestiveGarlands() {
        const spans = [
            { from: { x: 14, y: 46.5, z: 14 }, to: { x: 34, y: 46.5, z: 14 } },
            { from: { x: 34, y: 46.5, z: 14 }, to: { x: 34, y: 46.5, z: 34 } },
            { from: { x: 34, y: 46.5, z: 34 }, to: { x: 14, y: 46.5, z: 34 } },
            { from: { x: 14, y: 46.5, z: 34 }, to: { x: 14, y: 46.5, z: 14 } },
            { from: { x: -22, y: 46.5, z: 4 }, to: { x: -6, y: 46.5, z: 4 } },
            { from: { x: -420, y: 58.5, z: 280 }, to: { x: -390, y: 58.5, z: 298 } },
            { from: { x: -315, y: 79, z: -326 }, to: { x: -275, y: 79, z: -326 } },
            { from: { x: 325, y: 29, z: 206 }, to: { x: 365, y: 29, z: 206 } }
        ];

        // Una guirnalda en cada puente y acceso elevado de la red alpina.
        for (const bridge of Object.values(this.config.bridges)) {
            if (!bridge?.from || !bridge?.to) continue;
            const length = Math.hypot(
                bridge.to.x - bridge.from.x,
                bridge.to.y - bridge.from.y,
                bridge.to.z - bridge.from.z
            );
            if (length < 14 || length > 320) continue;
            spans.push({
                from: { ...bridge.from, y: bridge.from.y + 5.8 },
                to: { ...bridge.to, y: bridge.to.y + 5.8 }
            });
        }

        const bulbColors = [0xef4444, 0xfacc15, 0x22c55e, 0x38bdf8];
        const bulbPosList = [];
        const wireMat = this.materials.get("darkSteel");

        for (const s of spans) {
            const p1 = new THREE.Vector3(s.from.x, s.from.y, s.from.z);
            const p2 = new THREE.Vector3(s.to.x, s.to.y, s.to.z);
            const mid = p1.clone().add(p2).multiplyScalar(0.5);
            mid.y -= 1.8;

            const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);
            const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.055, 4, false), wireMat);
            this.group.add(wire);

            for (let i = 1; i <= 9; i++) {
                bulbPosList.push(curve.getPointAt(i / 10));
            }
        }

        const bulbGeo = new THREE.SphereGeometry(0.24, 6, 6);
        const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbPosList.length);
        const dummy = new THREE.Object3D();
        const col = new THREE.Color();

        for (let i = 0; i < bulbPosList.length; i++) {
            dummy.position.copy(bulbPosList[i]);
            dummy.updateMatrix();
            bulbs.setMatrixAt(i, dummy.matrix);
            col.setHex(bulbColors[i % bulbColors.length]);
            bulbs.setColorAt(i, col);
        }
        bulbs.instanceMatrix.needsUpdate = true;
        if (bulbs.instanceColor) bulbs.instanceColor.needsUpdate = true;
        this.group.add(bulbs);
        this._nightLightObjects.push(bulbs);
    }

    /**
     * Figuras navideñas luminosas LED: renos de luz, árboles espiral LED y estrellas gigantes.
     */
    _buildLightFigures() {
        const warmGoldMat = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: new THREE.Color(0xfbbf24),
            emissiveIntensity: 1.65,
            roughness: 0.2
        });
        const iceBlueMat = new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            emissive: new THREE.Color(0x38bdf8),
            emissiveIntensity: 1.55,
            roughness: 0.2
        });
        const noseRedMat = new THREE.MeshStandardMaterial({
            color: 0xff4444,
            emissive: new THREE.Color(0xef4444),
            emissiveIntensity: 2.2
        });
        this._twinkleMats.push(warmGoldMat, iceBlueMat, noseRedMat);

        // 1) Renos Luminosos de Navidad en plazas y villas destacadas
        const reindeerSpots = [
            { x: 16, y: 42, z: 28, rotY: 0.6 },
            { x: 32, y: 42, z: 20, rotY: -0.9 },
            { x: 185, y: 40, z: 82, rotY: 0.2 },
            { x: -108, y: 36, z: 214, rotY: 1.1 },
            { x: 352, y: 48, z: -332, rotY: -0.5 },
            { x: -394, y: 54, z: 292, rotY: 0.4 },
            { x: -295, y: 74, z: -320, rotY: 0.0 },
            { x: 65, y: 60, z: -446, rotY: 0.3 }
        ];

        for (const rs of reindeerSpots) {
            const r = new THREE.Group();
            r.position.set(rs.x, rs.y, rs.z);
            r.rotation.y = rs.rotY;

            const ped = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 3.0), this.materials.get("darkSteel"));
            ped.position.y = 0.11;
            r.add(ped);

            const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.48, 1.35, 6, 12), warmGoldMat);
            body.rotation.x = Math.PI / 2;
            body.position.set(0, 1.55, 0);
            r.add(body);

            const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.05, 8), warmGoldMat);
            neck.position.set(0, 2.15, 0.72);
            neck.rotation.x = 0.35;
            r.add(neck);

            const head = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), warmGoldMat);
            head.position.set(0, 2.65, 1.0);
            r.add(head);

            const nose = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), noseRedMat);
            nose.position.set(0, 2.62, 1.32);
            r.add(nose);

            for (const lx of [-0.32, 0.32]) {
                for (const lz of [-0.55, 0.55]) {
                    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 1.2, 6), warmGoldMat);
                    leg.position.set(lx, 0.72, lz);
                    r.add(leg);
                }
                const antler = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.9, 6), warmGoldMat);
                antler.position.set(lx * 0.7, 3.15, 0.92);
                antler.rotation.z = lx > 0 ? -0.45 : 0.45;
                r.add(antler);
            }

            this.group.add(r);
        }

        // 2) Conos de Luz LED Espiral + Estrellas de Luz Flotantes
        const spiralPts = [];
        for (let i = 0; i <= 48; i++) {
            const t = i / 48;
            const a = t * Math.PI * 2 * 5.0;
            const rad = (1 - t) * 1.45;
            spiralPts.push(new THREE.Vector3(Math.cos(a) * rad, 0.4 + t * 5.2, Math.sin(a) * rad));
        }
        const spiralGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 48, 0.09, 5, false);

        const coneSpots = [
            { x: 10, y: 42, z: 18 }, { x: 38, y: 42, z: 18 },
            { x: 10, y: 42, z: 30 }, { x: 38, y: 42, z: 30 },
            { x: 168, y: 40, z: 78 }, { x: 202, y: 40, z: 78 },
            { x: 340, y: 48, z: -322 }, { x: 370, y: 48, z: -322 },
            { x: 50, y: 60, z: -446 }, { x: 80, y: 60, z: -446 }
        ];
        for (let i = 0; i < coneSpots.length; i++) {
            const cs = coneSpots[i];
            const mat = i % 2 === 0 ? warmGoldMat : iceBlueMat;
            const tower = new THREE.Group();
            tower.position.set(cs.x, cs.y, cs.z);

            tower.add(new THREE.Mesh(spiralGeo, mat));
            const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), warmGoldMat);
            topStar.position.y = 5.95;
            tower.add(topStar);

            this._lightSculptures.push(tower);
            this.group.add(tower);
        }
    }

    /**
     * Reservas exteriores masivas de panetones (empaquetados en cajas reales y sin empaquetar).
     */
    _buildOutdoorPanettoneStacks() {
        const yardSpots = [
            { x: 28, y: 42, z: 16 }, { x: 18, y: 42, z: 30 },
            { x: 170, y: 40, z: 72 }, { x: 200, y: 40, z: 72 },
            { x: -162, y: 40, z: 122 }, { x: -188, y: 40, z: 122 },
            { x: 332, y: 24, z: 222 }, { x: 358, y: 24, z: 222 },
            { x: -280, y: 74, z: -336 }, { x: 65, y: 60, z: -440 },
            { x: 350, y: 48, z: -336 }, { x: -395, y: 54, z: 282 }
        ];
        for (let i = 0; i < this.config.terrain.plateaus.length; i++) {
            const p = this.config.terrain.plateaus[i];
            if (p.id === "main") continue;
            const a = i * 2.399;
            const r = p.radius * 0.84;
            const x = p.x + Math.cos(a) * r;
            const z = p.z + Math.sin(a) * r;
            const y = this.terrain.getMeshHeightAt(x, z);
            if (y >= p.y - 0.5) yardSpots.push({ x, y, z });
        }

        const domeGeo = new THREE.SphereGeometry(0.45, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.65);
        domeGeo.translate(0, 0.3, 0);
        const panInst = new THREE.InstancedMesh(domeGeo, this.materials.get("panettoneBaked"), yardSpots.length * 4);
        panInst.castShadow = true;

        const boxGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
        const boxInst = new THREE.InstancedMesh(boxGeo, this.materials.getPanettoneBox(0), yardSpots.length * 4);
        boxInst.castShadow = true;

        const dummy = new THREE.Object3D();
        let pIdx = 0;
        let bIdx = 0;
        for (const ys of yardSpots) {
            for (let gx = -1; gx <= 1; gx += 2) {
                for (let gz = -1; gz <= 1; gz += 2) {
                    dummy.position.set(ys.x + gx * 0.85, ys.y + 0.52, ys.z + gz * 0.85);
                    dummy.rotation.set(0, gx + gz, 0);
                    dummy.scale.setScalar(1.0);
                    dummy.updateMatrix();
                    boxInst.setMatrixAt(bIdx++, dummy.matrix);

                    dummy.position.set(ys.x + gx * 0.85, ys.y + 1.05, ys.z + gz * 0.85);
                    dummy.updateMatrix();
                    panInst.setMatrixAt(pIdx++, dummy.matrix);
                }
            }
        }
        panInst.instanceMatrix.needsUpdate = true;
        boxInst.instanceMatrix.needsUpdate = true;
        this.group.add(boxInst, panInst);
    }

    /**
     * Chispas mágicas doradas flotando alrededor de las plazas y villas navideñas.
     */
    _buildMagicSparkles() {
        const count = 1600;
        const pos = new Float32Array(count * 3);
        const hubs = this.config.terrain.plateaus.map((p) => ({
            x: p.x,
            y: p.y + 1.2,
            z: p.z,
            r: Math.max(18, p.radius * 0.72)
        }));

        for (let i = 0; i < count; i++) {
            const h = hubs[i % hubs.length];
            const a = this._hash(i * 13) * Math.PI * 2;
            const d = this._hash(i * 29) * h.r;
            pos[i * 3] = h.x + Math.cos(a) * d;
            pos[i * 3 + 1] = h.y + this._hash(i * 41) * 16;
            pos[i * 3 + 2] = h.z + Math.sin(a) * d;
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
            color: 0xfef08a,
            size: 1.25,
            transparent: true,
            opacity: 0.78,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        this._magicSparkles = new THREE.Points(geo, mat);
        this.group.add(this._magicSparkles);
    }

    update(dt, elapsedTime, nightFactor) {
        const nightBlend = THREE.MathUtils.smoothstep(nightFactor, 0.18, 0.42);
        for (const light of this._nightLightObjects) light.visible = nightBlend > 0.02;
        for (const ring of this._totemRings) {
            ring.rotation.y += dt * 0.9;
            ring.rotation.x = Math.sin(elapsedTime * 0.7) * 0.35;
        }
        for (const ls of this._lightSculptures) {
            ls.rotation.y += dt * 0.55;
        }
        if (this._magicSparkles) {
            this._magicSparkles.position.y = Math.sin(elapsedTime * 1.1) * 0.9;
            this._magicSparkles.material.opacity = nightBlend * (0.55 + 0.35 * nightFactor);
        }
        for (let i = 0; i < this._twinkleMats.length; i++) {
            this._twinkleMats[i].emissiveIntensity = nightBlend *
                (1.05 + nightFactor * 1.45 + Math.sin(elapsedTime * 2.5 + i) * 0.25);
        }
    }
}
