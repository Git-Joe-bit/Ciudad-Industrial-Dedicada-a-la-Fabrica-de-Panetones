import * as THREE from "three";

/**
 * Villa Alpina de Cabañas de Madera hechas con Troncos Apilados (POO),
 * interiores 100% explorables y amoblados, fogatas interactivas, pilas de leña
 * y bastones de caramelo luminosos.
 */
export class LogCabinsAndVillage {
    constructor(config, materialManager, collisionWorld, lightPool = null) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;
        this.lightPool = lightPool;

        this.group = new THREE.Group();
        this.group.name = "LogCabinsAndVillage";

        this._chimneyWorldPositions = [];
        this._campfires = [];
        this._logMatrices = [];
        this._roofMeshes = [];
        this._candyLanternMat = new THREE.MeshStandardMaterial({
            color: 0xfff3c4,
            emissive: new THREE.Color(0xffbd59),
            emissiveIntensity: 1.5,
            roughness: 0.2
        });
        this.materials.register("candyLantern", this._candyLanternMat, {
            nightMaxIntensity: 2.3,
            nightMinIntensity: 0
        });
    }

    build() {
        for (let i = 0; i < this.config.cabins.length; i++) {
            const c = this.config.cabins[i];
            this._buildLogCabin(c.x, c.y, c.z, c.rotY, i);
        }

        // Un solo InstancedMesh para todos los troncos de las 12 cabañas (~500 draw calls -> 1!)
        if (this._logMatrices.length > 0) {
            const unitLogGeo = new THREE.CylinderGeometry(0.24, 0.24, 1, 7);
            unitLogGeo.rotateZ(Math.PI / 2);
            const instLogs = new THREE.InstancedMesh(
                unitLogGeo,
                this.materials.get("trunk"),
                this._logMatrices.length
            );
            instLogs.castShadow = true;
            for (let i = 0; i < this._logMatrices.length; i++) {
                instLogs.setMatrixAt(i, this._logMatrices[i]);
            }
            instLogs.instanceMatrix.needsUpdate = true;
            this.group.add(instLogs);
        }

        for (let i = 0; i < this.config.campfires.length; i++) {
            const cf = this.config.campfires[i];
            this._buildCampfire(cf.x, cf.y, cf.z, i);
        }

        for (const cc of this.config.candyCanePositions) {
            this._buildCandyCaneLamp(cc.x, cc.y, cc.z);
        }

        return this.group;
    }

    _pushWorldLog(cabin, lx, ly, lz, length, rotYOffset = 0) {
        cabin.updateMatrixWorld(true);
        const dummy = new THREE.Object3D();
        dummy.position.set(lx, ly, lz);
        dummy.rotation.set(0, rotYOffset, 0);
        dummy.scale.set(length, 1, 1);
        dummy.updateMatrix();
        this._logMatrices.push(cabin.matrixWorld.clone().multiply(dummy.matrix));
    }

    /**
     * Cabaña construida con troncos cilíndricos apilados horizontalmente e interior amoblado.
     */
    _buildLogCabin(x, y, z, rotY, index) {
        const cabin = new THREE.Group();
        cabin.position.set(x, y, z);
        cabin.rotation.y = rotY;

        const w = 7.4;
        const d = 6.2;
        const wallH = 3.5;
        const logRadius = 0.25;
        const logStep = 0.45;
        const frontSideW = (w - 2.0) / 2;
        const woodMat = this.materials.get("cabinWood");
        const trunkMat = this.materials.get("trunk");

        // Piso de tablones de madera
        const floor = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.28, d + 2.0), woodMat);
        floor.position.set(0, 0.14, 0.6);
        floor.receiveShadow = true;
        cabin.add(floor);

        // Registrar superficie ligeramente elevada del piso de cabaña
        if (this.collisionWorld) {
            this.collisionWorld.addWalkableBox(
                x - 4.2, x + 4.2, y + 0.28, z - 4.2, z + 4.2
            );
            this._addCabinCollider(cabin, 0, wallH / 2, -d / 2, w, wallH, 0.5);
            this._addCabinCollider(cabin, -w / 2, wallH / 2, 0, 0.5, wallH, d);
            this._addCabinCollider(cabin, w / 2, wallH / 2, 0, 0.5, wallH, d);
            for (const sideX of [-(1 + frontSideW / 2), 1 + frontSideW / 2]) {
                this._addCabinCollider(cabin, sideX, 1.15, d / 2, frontSideW, 2.3, 0.5);
            }
        }

        // Troncos apilados instanciados en muro trasero (Norte), laterales (Oeste/Este) y frontal
        const layers = Math.floor(wallH / logStep);
        for (let l = 0; l < layers; l++) {
            const ly = 0.35 + l * logStep;

            this._pushWorldLog(cabin, 0, ly, -d / 2, w + 0.9, 0);
            for (const sx of [-w / 2, w / 2]) {
                this._pushWorldLog(cabin, sx, ly, 0, d + 0.9, Math.PI / 2);
            }

            if (l < 5) {
                for (const fx of [-(1.0 + frontSideW / 2), 1.0 + frontSideW / 2]) {
                    this._pushWorldLog(cabin, fx, ly, d / 2, frontSideW + 0.4, 0);
                }
            } else {
                this._pushWorldLog(cabin, 0, ly, d / 2, w + 0.9, 0);
            }
        }

        // Ventanas cálidas en los costados
        for (const sx of [-w / 2 - 0.22, w / 2 + 0.22]) {
            const win = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.2), this.materials.get("windowLit"));
            win.position.set(sx, 1.9, 0);
            win.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
            cabin.add(win);
        }

        // Techo a dos aguas con vigas y nieve gruesa
        for (const side of [-1, 1]) {
            const slope = new THREE.Mesh(
                new THREE.BoxGeometry(w + 1.6, 0.32, 4.4),
                this.materials.get("christmasRed")
            );
            slope.position.set(0, 4.55, side * 1.7);
            slope.rotation.x = side * 0.50;
            slope.castShadow = true;
            cabin.add(slope);
            this._roofMeshes.push(slope);

            const snow = new THREE.Mesh(
                new THREE.BoxGeometry(w + 1.8, 0.36, 4.55),
                this.materials.get("snowCap")
            );
            snow.position.set(0, 4.88, side * 1.7);
            snow.rotation.x = side * 0.50;
            cabin.add(snow);
            this._roofMeshes.push(snow);
        }

        // --- INTERIOR AMOBLADO EXPLORABLE ---
        // 1) Chimenea interior de piedra al fondo con fuego y luz cálida
        const hearth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.8, 1.1), this.materials.get("rock"));
        hearth.position.set(0, 2.0, -d / 2 + 0.65);
        cabin.add(hearth);

        const innerFire = new THREE.Mesh(
            new THREE.ConeGeometry(0.45, 0.85, 6),
            this.materials.get("emberGlow")
        );
        innerFire.position.set(0, 0.72, -d / 2 + 0.95);
        cabin.add(innerFire);

        const cabinLightState = { level: 12 };
        this.lightPool?.registerEmitter({
            position: new THREE.Vector3(x, y + 2.8, z),
            color: 0xffb86b,
            intensity: 12,
            distance: 13,
            getIntensity: () => cabinLightState.level
        });

        // 2) Alfombra navideña roja
        const rug = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 2.4), this.materials.get("christmasRed"));
        rug.position.set(0, 0.29, 0.4);
        cabin.add(rug);

        // 3) Mesa rústica de madera + panetón navideño + sillas
        const table = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.14, 1.1), woodMat);
        table.position.set(1.9, 0.95, 0.6);
        cabin.add(table);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.7), trunkMat);
        leg.position.set(1.9, 0.6, 0.6);
        cabin.add(leg);

        const miniPan = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.2, 0.34, 8),
            this.materials.get("panettoneBaked")
        );
        miniPan.position.set(1.9, 1.19, 0.6);
        cabin.add(miniPan);

        const miniBox = new THREE.Mesh(
            new THREE.BoxGeometry(0.38, 0.42, 0.38),
            this.materials.getPanettoneBox(index)
        );
        miniBox.position.set(1.35, 1.22, 0.6);
        cabin.add(miniBox);

        // 4) Cama acogedora de madera con colcha navideña (lado oeste)
        const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 2.4), woodMat);
        bedFrame.position.set(-2.2, 0.5, -0.6);
        cabin.add(bedFrame);
        const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.18, 1.8), this.materials.get("christmasGreen"));
        blanket.position.set(-2.2, 0.78, -0.35);
        cabin.add(blanket);
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.45), this.materials.get("snowCap"));
        pillow.position.set(-2.2, 0.82, -1.45);
        cabin.add(pillow);

        // Pila de leña afuera al costado
        this._addLogPile(cabin, w / 2 + 0.9, 0, 0.6);

        // Chimenea exterior sobresaliendo del techo + humo
        const extChimney = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.2, 1.0), this.materials.get("rock"));
        extChimney.position.set(0, 5.2, -1.8);
        cabin.add(extChimney);

        this.group.add(cabin);
        cabin.updateMatrixWorld(true);
        const mouthWorld = new THREE.Vector3(0, 6.4, -1.8).applyMatrix4(cabin.matrixWorld);
        this._chimneyWorldPositions.push(mouthWorld);

        if (this.collisionWorld) {
            this.collisionWorld.addInteractable(
                new THREE.Vector3(x, y + 1.5, z),
                4.2,
                `Cabaña de Troncos #${index + 1}: Encender / Atenuar luz interior`,
                () => {
                    cabinLightState.level = cabinLightState.level > 5 ? 2 : 12;
                    return cabinLightState.level > 5
                        ? `🏡 Cabaña #${index + 1}: Luz cálida y chimenea avivada.`
                        : `🌙 Cabaña #${index + 1}: Modo descanso nocturno.`;
                }
            );
        }
    }

    _addLogPile(parent, x, y, z) {
        const logGeo = new THREE.CylinderGeometry(0.22, 0.24, 1.8, 7);
        logGeo.rotateX(Math.PI / 2);
        for (let row = 0; row < 3; row++) {
            const cols = 3 - row;
            for (let c = 0; c < cols; c++) {
                const log = new THREE.Mesh(logGeo, this.materials.get("trunk"));
                log.position.set(x + (c - (cols - 1) / 2) * 0.46, y + 0.24 + row * 0.38, z);
                log.castShadow = true;
                parent.add(log);
            }
        }
    }

    _addCabinCollider(cabin, lx, ly, lz, width, height, depth) {
        const c = Math.abs(Math.cos(cabin.rotation.y));
        const s = Math.abs(Math.sin(cabin.rotation.y));
        const centerX = lx * Math.cos(cabin.rotation.y) + lz * Math.sin(cabin.rotation.y);
        const centerZ = -lx * Math.sin(cabin.rotation.y) + lz * Math.cos(cabin.rotation.y);
        const worldWidth = c * width + s * depth;
        const worldDepth = s * width + c * depth;
        this.collisionWorld.addBoxColliderCenter(
            cabin.position.x + centerX,
            cabin.position.y + ly,
            cabin.position.z + centerZ,
            worldWidth, height, worldDepth
        );
    }

    _buildCampfire(x, y, z, idx) {
        const g = new THREE.Group();
        g.position.set(x, y, z);

        const stoneGeo = new THREE.DodecahedronGeometry(0.32, 0);
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            const st = new THREE.Mesh(stoneGeo, this.materials.get("rock"));
            st.position.set(Math.cos(a) * 1.1, 0.22, Math.sin(a) * 1.1);
            g.add(st);
        }

        const logGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.7, 7);
        for (let i = 0; i < 4; i++) {
            const log = new THREE.Mesh(logGeo, this.materials.get("trunk"));
            log.position.y = 0.22;
            log.rotation.z = Math.PI / 2 - 0.25;
            log.rotation.y = (i / 4) * Math.PI;
            g.add(log);
        }

        const embers = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), this.materials.get("emberGlow"));
        embers.scale.set(1.2, 0.4, 1.2);
        embers.position.y = 0.18;
        g.add(embers);

        const innerFlame = new THREE.Mesh(
            new THREE.ConeGeometry(0.36, 1.35, 7),
            new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.88 })
        );
        innerFlame.position.y = 0.85;
        g.add(innerFlame);

        const outerFlame = new THREE.Mesh(
            new THREE.ConeGeometry(0.54, 1.7, 7),
            new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.72 })
        );
        outerFlame.position.y = 0.95;
        g.add(outerFlame);

        const cfObj = { innerFlame, outerFlame, phase: Math.random() * 6, boost: 1.0, flicker: 1.0 };
        this._campfires.push(cfObj);

        this.lightPool?.registerEmitter({
            position: new THREE.Vector3(x, y + 1.4, z),
            color: 0xff7b1c,
            intensity: 16,
            distance: 20,
            getIntensity: (_t, nightFactor) => (8 + nightFactor * 14) * cfObj.flicker * cfObj.boost
        });

        const benchGeo = new THREE.CylinderGeometry(0.32, 0.34, 2.4, 8);
        benchGeo.rotateZ(Math.PI / 2);
        for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI * 2 + 0.5;
            const bench = new THREE.Mesh(benchGeo, this.materials.get("cabinWood"));
            bench.position.set(Math.cos(a) * 2.8, 0.32, Math.sin(a) * 2.8);
            bench.rotation.y = -a + Math.PI / 2;
            g.add(bench);
        }

        this.group.add(g);

        if (this.collisionWorld) {
            this.collisionWorld.addInteractable(
                new THREE.Vector3(x, y + 1.0, z),
                4.2,
                `Fogata #${idx + 1}: Avivar / Bajar el fuego`,
                () => {
                    cfObj.boost = cfObj.boost > 1.3 ? 0.5 : 1.7;
                    return cfObj.boost > 1.3 ? "🔥 ¡Fogata avivada con más leña!" : "🪵 Fuego de fogata suavizado.";
                }
            );
        }
    }

    _buildCandyCaneLamp(x, y, z) {
        const g = new THREE.Group();
        g.position.set(x, y, z);

        const caneCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 3.6, 0),
            new THREE.Vector3(0.25, 4.35, 0),
            new THREE.Vector3(0.85, 4.55, 0),
            new THREE.Vector3(1.25, 4.1, 0)
        ]);

        const cane = new THREE.Mesh(new THREE.TubeGeometry(caneCurve, 22, 0.16, 10, false), this.materials.get("candyCane"));
        cane.castShadow = true;
        g.add(cane);

        const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 6), this.materials.get("darkSteel"));
        chain.position.set(1.25, 3.85, 0);
        g.add(chain);

        const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.46, 8), this._candyLanternMat);
        lantern.position.set(1.25, 3.48, 0);
        g.add(lantern);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 8), this.materials.get("christmasRed"));
        cap.position.set(1.25, 3.78, 0);
        g.add(cap);

        g.rotation.y = ((x * 13 + z * 7) % 6.28);
        this.group.add(g);
    }

    setRoofXRay(enabled) {
        for (const m of this._roofMeshes) {
            m.visible = !enabled;
        }
    }

    getChimneyWorldPositions() {
        return this._chimneyWorldPositions;
    }

    update(_dt, elapsedTime) {
        for (const cf of this._campfires) {
            const flicker = 0.85 + Math.sin(elapsedTime * 11 + cf.phase) * 0.15 + Math.cos(elapsedTime * 17) * 0.08;
            cf.flicker = flicker;
            cf.innerFlame.scale.set(flicker * cf.boost, (0.8 + flicker * 0.35) * cf.boost, flicker * cf.boost);
            cf.outerFlame.scale.set((0.95 + flicker * 0.1) * cf.boost, (0.85 + flicker * 0.3) * cf.boost, (0.95 + flicker * 0.1) * cf.boost);
        }
    }
}
