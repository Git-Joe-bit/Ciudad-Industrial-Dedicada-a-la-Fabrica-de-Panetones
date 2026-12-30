import * as THREE from "three";

/**
 * Construye las 2 Mega-Fábricas ENORMES de 2 plantas 100% explorables por dentro (POO).
 * Incluye colisiones de muros respetando portones abiertos, rampas/escaleras caminables
 * hacia el 2.º piso, oficinas/salas de control arriba y maquinaria animada abajo.
 */
export class MegaFactories {
    constructor(config, materialManager, collisionWorld, lightPool = null) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;
        this.lightPool = lightPool;

        this.group = new THREE.Group();
        this.group.name = "MegaFactories";

        this.speedMultiplier = 1.0;
        this._chimneyMouthWorlds = [];
        this._giantPanettone = null;
        this._mixers = [];
        this._bakedBatches = [];
        this._packedBoxes = [];
        this._packerPresses = [];
        this._spiralPanettones = [];
        this._rotaryDrums = [];
        this._jibCrane = null;
        this._weldingLight = null;
        this._serverLeds = [];
        this._mega3Lines = [];
        this._roofMeshes = [];

        this._beaconMat = new THREE.MeshStandardMaterial({
            color: 0xff2222,
            emissive: new THREE.Color(0xff0000),
            emissiveIntensity: 2.0,
            roughness: 0.2
        });
        this.materials.register("megaBeacon", this._beaconMat);

        const signCanvas = document.createElement("canvas");
        signCanvas.width = 1024;
        signCanvas.height = 256;
        const signContext = signCanvas.getContext("2d");
        signContext.fillStyle = "#111827";
        signContext.fillRect(0, 0, signCanvas.width, signCanvas.height);
        signContext.strokeStyle = "#f59e0b";
        signContext.lineWidth = 12;
        signContext.strokeRect(10, 10, signCanvas.width - 20, signCanvas.height - 20);
        signContext.textAlign = "center";
        signContext.fillStyle = "#fde68a";
        signContext.font = "bold 54px Inter, sans-serif";
        signContext.fillText("MEGAMEGAFÁBRICA CORONA", signCanvas.width / 2, 120);
        signContext.fillStyle = "#f87171";
        signContext.font = "bold 30px Inter, sans-serif";
        signContext.fillText("PANETONES · PRODUCCIÓN INTEGRAL", signCanvas.width / 2, 195);
        const signTexture = new THREE.CanvasTexture(signCanvas);
        signTexture.colorSpace = THREE.SRGBColorSpace;
        this._mega3SignMaterial = new THREE.MeshStandardMaterial({
            map: signTexture,
            emissiveMap: signTexture,
            emissive: new THREE.Color(0xffc15b),
            emissiveIntensity: 0.55,
            roughness: 0.38
        });
        this.materials.register("mega3Sign", this._mega3SignMaterial, { nightMaxIntensity: 1.6 });
    }

    build() {
        this._buildMega1();
        this._buildMega2();
        this._buildMega3();
        for (const [key, spec] of Object.entries(this.config.megaFactories)) {
            if (key === "mega1" || key === "mega2" || key === "mega3") continue;
            this._buildExtraMegaPlant(spec, spec.label || `Mega-Planta ${key.toUpperCase()}`);
        }
        return this.group;
    }

    _registerWorldCollider(origin, lx, ly, lz, w, h, d) {
        if (!this.collisionWorld) return;
        this.collisionWorld.addBoxColliderCenter(origin.x + lx, origin.y + ly, origin.z + lz, w, h, d);
    }

    _buildShellWithSecondFloor(root, origin, spec, signMatKey, hasEastChute = false) {
        const { width, height, depth } = spec;
        const floorH = 0.5;
        const secondFloorY = 8.4;

        // Piso 1
        const floor = new THREE.Mesh(
            new THREE.BoxGeometry(width + 4, floorH, depth + 4),
            this.materials.get("factoryFloor")
        );
        floor.position.set(0, 0.25, 0);
        floor.receiveShadow = true;
        root.add(floor);
        if (this.collisionWorld) {
            this.collisionWorld.addWalkableBox(
                origin.x - (width + 4) / 2,
                origin.x + (width + 4) / 2,
                origin.y + 0.5,
                origin.z - (depth + 4) / 2,
                origin.z + (depth + 4) / 2
            );
        }

        // Pared Norte (sólida en Mega1, con portón abierto de 10m en Mega2)
        if (!hasEastChute) {
            const sideW = (width - 10) / 2;
            for (const sx of [-(5 + sideW / 2), 5 + sideW / 2]) {
                const seg = new THREE.Mesh(new THREE.BoxGeometry(sideW, height, 0.8), this.materials.get("brick"));
                seg.position.set(sx, height / 2 + 0.5, -depth / 2);
                seg.castShadow = true;
                seg.receiveShadow = true;
                root.add(seg);
                this._registerWorldCollider(origin, sx, height / 2 + 0.5, -depth / 2, sideW, height, 0.9);
            }
            const lintelN = new THREE.Mesh(new THREE.BoxGeometry(10.2, height - 7, 0.85), this.materials.get("brick"));
            lintelN.position.set(0, 7 + (height - 7) / 2 + 0.5, -depth / 2);
            root.add(lintelN);
        } else {
            const northWall = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.8), this.materials.get("brick"));
            northWall.position.set(0, height / 2 + 0.5, -depth / 2);
            northWall.castShadow = true;
            northWall.receiveShadow = true;
            root.add(northWall);
            this._registerWorldCollider(origin, 0, height / 2 + 0.5, -depth / 2, width, height, 0.9);
        }

        // Pared Sur con portón enorme abierto (12m ancho x 7.5m alto)
        const southSideW = (width - 12) / 2;
        for (const sx of [-(6 + southSideW / 2), 6 + southSideW / 2]) {
            const wall = new THREE.Mesh(new THREE.BoxGeometry(southSideW, height, 0.8), this.materials.get("brick"));
            wall.position.set(sx, height / 2 + 0.5, depth / 2);
            wall.castShadow = true;
            wall.receiveShadow = true;
            root.add(wall);
            this._registerWorldCollider(origin, sx, height / 2 + 0.5, depth / 2, southSideW, height, 0.9);
            this._roofMeshes.push(wall);

            const win = new THREE.Mesh(new THREE.PlaneGeometry(southSideW - 3, 4.2), this.materials.get("windowLit"));
            win.position.set(sx, 13.5, depth / 2 + 0.45);
            root.add(win);
            this._roofMeshes.push(win);
        }

        const southLintel = new THREE.Mesh(new THREE.BoxGeometry(12.2, height - 7.5, 0.9), this.materials.get("brick"));
        southLintel.position.set(0, 7.5 + (height - 7.5) / 2 + 0.5, depth / 2);
        root.add(southLintel);
        this._roofMeshes.push(southLintel);

        // Letrero frontal
        const mega3 = root.name === "MegaMegaFactoryCorona";
        const signWidth = mega3 ? 30 : 17.6;
        const signHeight = mega3 ? 7.8 : 4.2;
        const signY = mega3 ? 21 : 15.6;
        const signZ = depth / 2 + (mega3 ? 1.1 : 0.6);
        const signFrame = new THREE.Mesh(new THREE.BoxGeometry(signWidth, signHeight, 0.75), this.materials.get("darkSteel"));
        signFrame.position.set(0, signY, signZ);
        root.add(signFrame);
        this._roofMeshes.push(signFrame);
        const signFace = new THREE.Mesh(new THREE.PlaneGeometry(signWidth - 1.5, signHeight - 0.7), this.materials.get(signMatKey));
        signFace.position.set(0, signY, depth / 2 + (mega3 ? 1.52 : 0.95));
        root.add(signFace);
        this._roofMeshes.push(signFace);

        // Paredes Oeste y Este con portones abiertos (8m ancho x 6.8m alto)
        const endSideD = (depth - 8) / 2;
        for (const sx of [-width / 2, width / 2]) {
            for (const sz of [-(4 + endSideD / 2), 4 + endSideD / 2]) {
                const seg = new THREE.Mesh(new THREE.BoxGeometry(0.8, height, endSideD), this.materials.get("brick"));
                seg.position.set(sx, height / 2 + 0.5, sz);
                seg.castShadow = true;
                seg.receiveShadow = true;
                root.add(seg);
                this._registerWorldCollider(origin, sx, height / 2 + 0.5, sz, 0.9, height, endSideD);
            }
            const sideLintel = new THREE.Mesh(new THREE.BoxGeometry(0.9, height - 6.8, 8.2), this.materials.get("brick"));
            sideLintel.position.set(sx, 6.8 + (height - 6.8) / 2 + 0.5, 0);
            root.add(sideLintel);
        }

        // Techo a dos aguas con nieve y lucernario central
        const roofSpan = depth / 2 + 2.2;
        const roofAngle = 0.28;
        const slopeLen = roofSpan / Math.cos(roofAngle);
        for (const side of [-1, 1]) {
            const panel = new THREE.Mesh(new THREE.BoxGeometry(width + 2.6, 0.65, slopeLen), this.materials.get("steel"));
            panel.position.set(0, height + 0.5 + Math.sin(roofAngle) * (slopeLen / 2) - 0.15, side * (roofSpan / 2));
            panel.rotation.x = side * roofAngle;
            panel.castShadow = true;
            root.add(panel);
            this._roofMeshes.push(panel);

            const snow = new THREE.Mesh(new THREE.BoxGeometry(width + 2.9, 0.5, slopeLen + 0.2), this.materials.get("snowCap"));
            snow.position.copy(panel.position);
            snow.position.y += 0.45;
            snow.rotation.x = panel.rotation.x;
            root.add(snow);
            this._roofMeshes.push(snow);
        }
        const skylight = new THREE.Mesh(new THREE.BoxGeometry(width - 8, 1.2, 3.6), this.materials.get("windowLit"));
        skylight.position.set(0, height + 0.5 + Math.sin(roofAngle) * slopeLen, 0);
        root.add(skylight);
        this._roofMeshes.push(skylight);

        // Detalle industrial profesional exterior en todas las megafábricas
        this._buildProfessionalIndustrialExterior(root, origin, width, height, depth, roofAngle, slopeLen);

        // Segundo Piso / Mezzanine lateral (lado Sur interior) mirando hacia las máquinas del Piso 1
        const mezzW = width - 4;
        const mezzD = 9.5;
        const mezzZ = depth / 2 - mezzD / 2 - 1.2;
        const mezzanine = new THREE.Mesh(
            new THREE.BoxGeometry(mezzW, 0.45, mezzD),
            this.materials.get("steel")
        );
        mezzanine.position.set(0, secondFloorY, mezzZ);
        mezzanine.receiveShadow = true;
        mezzanine.castShadow = true;
        root.add(mezzanine);

        // Baranda interior del 2.º piso
        const baluster = new THREE.Mesh(
            new THREE.BoxGeometry(mezzW, 1.1, 0.18),
            this.materials.get("gold")
        );
        baluster.position.set(0, secondFloorY + 0.75, mezzZ - mezzD / 2 + 0.1);
        root.add(baluster);

        // Registrar superficie caminable del 2.º piso
        if (this.collisionWorld) {
            this.collisionWorld.addWalkableBox(
                origin.x - mezzW / 2,
                origin.x + mezzW / 2,
                origin.y + secondFloorY + 0.25,
                origin.z + mezzZ - mezzD / 2,
                origin.z + mezzZ + mezzD / 2
            );
        }

        // Rampa / escalera ancha en el lado Este-Sur subiendo desde Piso 1 al Mezzanine (Piso 2)
        const rampStart = new THREE.Vector3(width / 2 - 4.2, 0.5, mezzZ - mezzD / 2 - 11.5);
        const rampEnd = new THREE.Vector3(width / 2 - 4.2, secondFloorY + 0.22, mezzZ - mezzD / 2 + 0.2);
        const rLen = rampStart.distanceTo(rampEnd);
        const rMid = rampStart.clone().add(rampEnd).multiplyScalar(0.5);
        const pitch = Math.atan2(rampEnd.y - rampStart.y, rampEnd.z - rampStart.z);

        const rampMesh = new THREE.Mesh(
            new THREE.BoxGeometry(3.4, 0.35, rLen + 0.8),
            this.materials.get("darkSteel")
        );
        rampMesh.position.copy(rMid);
        rampMesh.rotation.x = -pitch;
        rampMesh.castShadow = true;
        rampMesh.receiveShadow = true;
        root.add(rampMesh);

        if (this.collisionWorld) {
            this.collisionWorld.addRamp(
                { x: origin.x + rampStart.x, y: origin.y + rampStart.y, z: origin.z + rampStart.z },
                { x: origin.x + rampEnd.x, y: origin.y + rampEnd.y, z: origin.z + rampEnd.z },
                3.6
            );
        }

        // Iluminación interior eficiente: lámparas emisivas + 1 emisor en LightPool por nave
        const bulbGeo = new THREE.BoxGeometry(2.6, 0.25, 0.9);
        for (const [lx, ly, lz] of [[-12, 16, -4], [0, 16, -4], [12, 16, -4], [0, 14, 7]]) {
            const panel = new THREE.Mesh(bulbGeo, this.materials.get("lampGlow"));
            panel.position.set(lx, ly, lz);
            root.add(panel);
        }
        this.lightPool?.registerEmitter({
            position: new THREE.Vector3(origin.x, origin.y + 11, origin.z),
            color: 0xffdfb0,
            intensity: 34,
            distance: 48
        });

        return { secondFloorY: secondFloorY + 0.22, mezzZ };
    }

    /**
     * Mega-Fábrica 1 (Central Panetonera Magna): 2 pisos explorables en Meseta Central.
     */
    _buildMega1() {
        const spec = this.config.megaFactories.mega1;
        const origin = spec.position;
        const root = new THREE.Group();
        root.name = "MegaFactory1";
        root.position.set(origin.x, origin.y, origin.z);

        const { secondFloorY, mezzZ } = this._buildShellWithSecondFloor(root, origin, spec, "factorySign", true);

        // Torre Monumental con Panetón Giratorio exterior
        this._buildMonumentalPanettoneTower(root);

        // 3 Chimeneas con balizas
        this._buildChimneys(root, origin, [
            { x: -14, z: -17.5, h: 32 },
            { x: 0, z: -17.5, h: 35 },
            { x: 14, z: -17.5, h: 31 }
        ]);

        // --- PLANTA BAJA: Amasadoras + Horno Túnel + Empacadora + Racks + Taller ---
        this._buildMixingStation(root, origin, -16, -8);
        this._buildTunnelOven(root, origin, -2, -8.5);
        this._buildPackagingLine(root);
        this._buildStorageRacks(root, origin, 13, 1.0);
        this._buildMaintenanceWorkshop(root, origin, -15, 7.5);
        this._buildPanettoneReserveAndExhibition(root, origin, spec.width, spec.depth, "mega1");

        // --- SEGUNDO PISO: Sala de Control + Laboratorio de Calidad + Oficinas ---
        this._buildSecondFloorControlAndOffices(root, origin, secondFloorY, mezzZ, "Control Mega-Fábrica 1");

        this.group.add(root);
    }

    /**
     * Mega-Fábrica 2 (Planta Norte de Horneado y Enfriamiento Espiral): 2 pisos explorables.
     */
    _buildMega2() {
        const spec = this.config.megaFactories.mega2;
        const origin = spec.position;
        const root = new THREE.Group();
        root.name = "MegaFactory2";
        root.position.set(origin.x, origin.y, origin.z);

        const { secondFloorY, mezzZ } = this._buildShellWithSecondFloor(root, origin, spec, "factorySign", false);

        // 2 Chimeneas altas
        this._buildChimneys(root, origin, [
            { x: -10, z: -16.5, h: 30 },
            { x: 10, z: -16.5, h: 30 }
        ]);

        // --- PLANTA BAJA: 4 Hornos Rotativos + Torre de Enfriamiento Espiral + Racks ---
        for (let i = 0; i < 4; i++) {
            const ox = -15 + i * 5.2;
            const drum = new THREE.Mesh(
                new THREE.CylinderGeometry(1.7, 1.7, 3.8, 16),
                this.materials.get("darkSteel")
            );
            drum.position.set(ox, 2.4, -7.5);
            drum.castShadow = true;
            root.add(drum);
            this._rotaryDrums.push(drum);

            const glowBand = new THREE.Mesh(
                new THREE.CylinderGeometry(1.74, 1.74, 0.85, 16),
                this.materials.get("ovenGlow")
            );
            glowBand.position.set(ox, 2.2, -7.5);
            root.add(glowBand);

            this._registerWorldCollider(origin, ox, 2.4, -7.5, 3.6, 4.2, 3.6);
        }

        // Torre de enfriamiento en espiral (centro-este)
        const spiralCenter = new THREE.Vector3(10, 0.5, -5);
        const coreCol = new THREE.Mesh(
            new THREE.CylinderGeometry(1.1, 1.2, 9.5, 12),
            this.materials.get("stainless")
        );
        coreCol.position.set(spiralCenter.x, 5.2, spiralCenter.z);
        root.add(coreCol);
        this._registerWorldCollider(origin, spiralCenter.x, 4.5, spiralCenter.z, 5.4, 9.0, 5.4);

        const spiralPts = [];
        for (let i = 0; i <= 70; i++) {
            const p = i / 70;
            const a = p * Math.PI * 2 * 3.5;
            const y = 8.5 - p * 7.0;
            spiralPts.push(new THREE.Vector3(spiralCenter.x + Math.cos(a) * 2.5, y, spiralCenter.z + Math.sin(a) * 2.5));
        }
        const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
        const spiralTrack = new THREE.Mesh(
            new THREE.TubeGeometry(spiralCurve, 64, 0.35, 8, false),
            this.materials.get("gold")
        );
        root.add(spiralTrack);

        const panGeo = new THREE.CylinderGeometry(0.42, 0.38, 0.6, 10);
        for (let i = 0; i < 14; i++) {
            const m = new THREE.Mesh(panGeo, this.materials.get("panettoneBaked"));
            root.add(m);
            this._spiralPanettones.push({ mesh: m, curve: spiralCurve, progress: i / 14 });
        }

        // Racks en lado Oeste + reserva interior de panetones
        this._buildStorageRacks(root, origin, -12, 1.2);
        this._buildPanettoneReserveAndExhibition(root, origin, spec.width, spec.depth, "mega2");

        // --- SEGUNDO PISO: Sala de Servidores + Oficinas de Supervisión ---
        this._buildSecondFloorControlAndOffices(root, origin, secondFloorY, mezzZ, "Automatización Planta 2");

        this.group.add(root);
    }

    _buildMega3() {
        const spec = this.config.megaFactories.mega3;
        const origin = spec.position;
        const root = new THREE.Group();
        root.name = "MegaMegaFactoryCorona";
        root.position.set(origin.x, origin.y, origin.z);

        const { secondFloorY, mezzZ } = this._buildShellWithSecondFloor(root, origin, spec, "mega3Sign", false);
        this._buildChimneys(root, origin, [
            { x: -34, z: -21, h: 38 }, { x: -17, z: -21, h: 42 },
            { x: 0, z: -21, h: 45 }, { x: 17, z: -21, h: 42 }, { x: 34, z: -21, h: 38 }
        ]);

        // Tres lÃ­neas paralelas de mezcla, horneado, empaquetado y despacho.
        for (const x of [-42, -21, 0, 21, 42]) {
            this._buildMixingStation(root, origin, x, -13);
            this._buildTunnelOven(root, origin, x, -2.5);
            this._buildMega3PackagingLine(root, x);
        }
        for (const x of [-46, -23, 0, 23, 46]) this._buildStorageRacks(root, origin, x, 25);

        this._buildMaintenanceWorkshop(root, origin, -37, 4);
        this._buildPanettoneReserveAndExhibition(root, origin, spec.width, spec.depth, "mega3");
        this._buildSecondFloorControlAndOffices(root, origin, secondFloorY, mezzZ, "Centro de Control Corona");

        // Seis silos interiores alimentan las lÃ­neas de producciÃ³n.
        for (let i = 0; i < 6; i++) {
            const x = -35 + i * 14;
            const silo = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 11, 14), this.materials.get("stainless"));
            silo.position.set(x, 5.7, -28);
            silo.castShadow = true;
            root.add(silo);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(2.25, 2.4, 14), this.materials.get("steel"));
            cap.position.set(x, 12.4, -28);
            root.add(cap);
        }

        const crown = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.36, 10, 24), this.materials.get("gold"));
        crown.position.set(-spec.width / 2 - 1, 18, spec.depth / 2 + 0.8);
        crown.rotation.y = Math.PI / 2;
        root.add(crown);

        // Detalles industriales en la azotea de Megamegafábrica Corona
        const roofBaseY = spec.height + 7.5;
        const ventFans = [];
        for (let vx = -36; vx <= 36; vx += 24) {
            for (const vz of [-14, 14]) {
                const hvac = new THREE.Mesh(new THREE.BoxGeometry(5.5, 2.2, 4.4), this.materials.get("darkSteel"));
                hvac.position.set(vx, roofBaseY + 1.0, vz);
                hvac.castShadow = true;
                root.add(hvac);

                const fan = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.55), this.materials.get("gold"));
                fan.position.set(vx, roofBaseY + 2.2, vz);
                root.add(fan);
                ventFans.push(fan);
            }
        }

        const solarMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.8 });
        for (let sx = -42; sx <= 42; sx += 14) {
            const panel = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.28, 5.2), solarMat);
            panel.position.set(sx, roofBaseY + 0.8, 25);
            panel.rotation.x = 0.28;
            root.add(panel);
        }

        const roofCrown = new THREE.Group();
        roofCrown.position.set(0, roofBaseY + 5.0, 0);
        const crownBase = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.8, 1.8, 16), this.materials.get("christmasRed"));
        roofCrown.add(crownBase);
        const crownRing = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.55, 10, 24), this.materials.get("gold"));
        crownRing.rotation.x = Math.PI / 2;
        crownRing.position.y = 1.6;
        roofCrown.add(crownRing);
        for (let i = 0; i < 6; i++) {
            const a = (i / 6) * Math.PI * 2;
            const spire = new THREE.Mesh(new THREE.ConeGeometry(0.75, 3.2, 6), this.materials.get("gold"));
            spire.position.set(Math.cos(a) * 4.5, 3.2, Math.sin(a) * 4.5);
            roofCrown.add(spire);
        }
        root.add(roofCrown);
        this._rotaryDrums.push(roofCrown, ...ventFans);

        this.collisionWorld?.addInteractable(
            new THREE.Vector3(origin.x, origin.y + 2, origin.z + spec.depth / 2 + 5),
            10,
            "MegamegafÃ¡brica Corona: supervisar producciÃ³n",
            () => "ðŸ­ Corona activa: 5 lÃ­neas de producciÃ³n y 5 corredores de despacho."
        );
        this.group.add(root);
    }

    _buildExtraMegaPlant(spec, title) {
        const origin = spec.position;
        const root = new THREE.Group();
        root.name = title.replace(/\s+/g, "");
        root.position.set(origin.x, origin.y, origin.z);

        const isTitan = Boolean(spec.style);
        const { secondFloorY, mezzZ } = this._buildShellWithSecondFloor(
            root,
            origin,
            spec,
            isTitan ? "mega3Sign" : "factorySign",
            false
        );

        // Reservas masivas y exhibición interior de panetones (empaquetados y sin empaquetar)
        this._buildPanettoneReserveAndExhibition(root, origin, spec.width, spec.depth, spec.style);

        if (isTitan) {
            const halfW = spec.width * 0.42;
            const chCount = spec.style === "citadel" ? 6 : 4;
            const chSpecs = [];
            for (let i = 0; i < chCount; i++) {
                const cx = -halfW + (i / (chCount - 1)) * (halfW * 2);
                chSpecs.push({ x: cx, z: -spec.depth * 0.28, h: spec.height + 16 + (i % 2) * 5 });
            }
            this._buildChimneys(root, origin, chSpecs);

            const bayCount = spec.bayCount ?? 5;
            const span = spec.width * 0.72;
            for (let i = 0; i < bayCount; i++) {
                const lx = -span / 2 + (i / Math.max(1, bayCount - 1)) * span;
                this._buildMixingStation(root, origin, lx, -spec.depth * 0.16);
                this._buildTunnelOven(root, origin, lx, -spec.depth * 0.03);
                this._buildMega3PackagingLine(root, lx);
                this._buildStorageRacks(root, origin, lx, spec.depth * 0.29);
            }

            // Silos interiores de harina y cacao
            const siloCount = spec.style === "citadel" ? 8 : 6;
            for (let i = 0; i < siloCount; i++) {
                const sx = -span / 2 + (i / (siloCount - 1)) * span;
                const silo = new THREE.Mesh(
                    new THREE.CylinderGeometry(2.3, 2.5, 13, 14),
                    this.materials.get("stainless")
                );
                silo.position.set(sx, 6.8, -spec.depth * 0.34);
                silo.castShadow = true;
                root.add(silo);
                const cap = new THREE.Mesh(
                    new THREE.ConeGeometry(2.5, 2.8, 14),
                    this.materials.get(spec.style === "cryo" ? "cyanLed" : "gold")
                );
                cap.position.set(sx, 14.7, -spec.depth * 0.34);
                root.add(cap);
            }

            this._buildMaintenanceWorkshop(root, origin, -span * 0.48, 5.5);
            this._buildSecondFloorControlAndOffices(root, origin, secondFloorY, mezzZ, title);

            // Personalidad única en azotea según estilo de Titán
            const roofBaseY = spec.height + 7.5;
            if (spec.style === "citadel") {
                const royalHall = new THREE.Mesh(
                    new THREE.BoxGeometry(44, 10, 26),
                    this.materials.get("brick")
                );
                royalHall.position.set(0, roofBaseY + 4.5, 0);
                royalHall.castShadow = true;
                root.add(royalHall);

                const roofRing = new THREE.Mesh(
                    new THREE.TorusGeometry(9.5, 0.85, 12, 28),
                    this.materials.get("gold")
                );
                roofRing.rotation.x = Math.PI / 2;
                roofRing.position.set(0, roofBaseY + 12.5, 0);
                root.add(roofRing);

                const giantStar = new THREE.Mesh(
                    new THREE.OctahedronGeometry(5.2, 0),
                    this.materials.get("gold")
                );
                giantStar.position.set(0, roofBaseY + 16.5, 0);
                root.add(giantStar);
                this._rotaryDrums.push(roofRing, giantStar);
            } else if (spec.style === "cryo") {
                const cryoMat = new THREE.MeshStandardMaterial({
                    color: 0x38bdf8,
                    emissive: new THREE.Color(0x0284c7),
                    emissiveIntensity: 0.75,
                    roughness: 0.18,
                    metalness: 0.35
                });
                for (const dx of [-32, -11, 11, 32]) {
                    const dome = new THREE.Mesh(new THREE.SphereGeometry(6.8, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.6), cryoMat);
                    dome.position.set(dx, roofBaseY + 0.5, 0);
                    root.add(dome);
                    const rotor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.25, 0.9), this.materials.get("stainless"));
                    rotor.position.set(dx, roofBaseY + 8.0, 0);
                    root.add(rotor);
                    this._rotaryDrums.push(rotor);
                }
            } else if (spec.style === "harbor") {
                // Torres de grúa portuaria ancladas en la cumbrera del puerto glaciar
                for (const gx of [-34, 34]) {
                    const gantry = new THREE.Mesh(new THREE.BoxGeometry(10, 12, 16), this.materials.get("christmasRed"));
                    gantry.position.set(gx, roofBaseY + 3.5, 0);
                    root.add(gantry);
                    const boom = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 34), this.materials.get("gold"));
                    boom.position.set(gx, roofBaseY + 10.5, 10);
                    root.add(boom);
                }
            } else if (spec.style === "northstar") {
                const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(5.6, 0), this.materials.get("gold"));
                beacon.position.set(0, roofBaseY + 11.5, 0);
                root.add(beacon);
                const ring = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.7, 10, 24), this.materials.get("christmasRed"));
                ring.position.set(0, roofBaseY + 11.5, 0);
                root.add(ring);
                this._rotaryDrums.push(beacon, ring);
            } else if (spec.style === "exhibition") {
                // Cúpula dorada y monumento piramidal de panetones en Palacio de Exhibición
                const dome = new THREE.Mesh(
                    new THREE.SphereGeometry(8.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
                    this.materials.get("gold")
                );
                dome.position.set(0, roofBaseY + 0.5, 0);
                root.add(dome);
                this._roofMeshes.push(dome);
            } else if (spec.style === "foundry") {
                // Puente grúa exterior gigante + torres extractoras industriales
                const bridgeGantry = new THREE.Mesh(
                    new THREE.BoxGeometry(spec.width * 0.82, 4.5, 12),
                    this.materials.get("gold")
                );
                bridgeGantry.position.set(0, roofBaseY + 4.5, 0);
                bridgeGantry.castShadow = true;
                root.add(bridgeGantry);
                for (const fx of [-spec.width * 0.3, 0, spec.width * 0.3]) {
                    const fanUnit = new THREE.Mesh(
                        new THREE.CylinderGeometry(3.8, 4.2, 5.2, 14),
                        this.materials.get("darkSteel")
                    );
                    fanUnit.position.set(fx, roofBaseY + 3.0, -14);
                    root.add(fanUnit);
                    const rotor = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.3, 0.8), this.materials.get("stainless"));
                    rotor.position.set(fx, roofBaseY + 5.8, -14);
                    root.add(rotor);
                    this._rotaryDrums.push(rotor);
                }
            } else if (spec.style === "mill_colossus") {
                // Gran Torre Molino Real de 48m coronando el complejo norte
                const tower = new THREE.Mesh(
                    new THREE.BoxGeometry(24, 24, 24),
                    this.materials.get("stainless")
                );
                tower.position.set(0, roofBaseY + 11.0, -10);
                tower.castShadow = true;
                root.add(tower);

                const topCrown = new THREE.Mesh(
                    new THREE.CylinderGeometry(11, 13, 6, 16),
                    this.materials.get("christmasRed")
                );
                topCrown.position.set(0, roofBaseY + 25.5, -10);
                root.add(topCrown);

                const panStar = new THREE.Mesh(
                    new THREE.OctahedronGeometry(6.2, 0),
                    this.materials.get("gold")
                );
                panStar.position.set(0, roofBaseY + 32.5, -10);
                root.add(panStar);
                this._rotaryDrums.push(panStar);
            }

            this.collisionWorld?.addInteractable(
                new THREE.Vector3(origin.x, origin.y + 2, origin.z + spec.depth / 2 + 5),
                11,
                `${title}: Supervisar Complejo`,
                () => `🏭 ${title} al 100% de capacidad con ${bayCount} líneas navideñas.`
            );
        } else {
            this._buildChimneys(root, origin, [
                { x: -12, z: -17, h: 31 },
                { x: 12, z: -17, h: 33 }
            ]);
            this._buildMixingStation(root, origin, -15, -8);
            this._buildTunnelOven(root, origin, -1, -8.5);
            this._buildStorageRacks(root, origin, 13, 1.0);
            this._buildMaintenanceWorkshop(root, origin, -15, 7.5);
            this._buildSecondFloorControlAndOffices(root, origin, secondFloorY, mezzZ, `Control ${title}`);
        }

        this.group.add(root);
    }

    _buildMega3PackagingLine(root, laneX) {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.42, 25), this.materials.get("conveyorBelt"));
        belt.position.set(laneX, 1.25, 11.5);
        root.add(belt);

        const frame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.8, 3.8), this.materials.get("steel"));
        frame.position.set(laneX, 2.8, 13.5);
        root.add(frame);

        const presses = [];
        for (const offset of [-0.95, 0.95]) {
            const press = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.6, 1.8), this.materials.get("christmasRed"));
            press.position.set(laneX + offset, 3.2, 13.5);
            root.add(press);
            presses.push(press);
        }

        const panettones = [];
        const boxes = [];
        for (let i = 0; i < 8; i++) {
            const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.6, 10), this.materials.get("panettoneBaked"));
            root.add(pan);
            panettones.push({ mesh: pan, progress: i / 8 });
            const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.95, 0.95), this.materials.getPanettoneBox(i + Math.round(laneX)));
            root.add(box);
            boxes.push({ mesh: box, progress: i / 8 });
        }
        this._mega3Lines.push({ laneX, presses, panettones, boxes });
    }

    _buildSecondFloorControlAndOffices(root, origin, floorY, mezzZ, controlLabel) {
        const g = new THREE.Group();
        g.position.set(0, floorY, mezzZ);

        // Consola principal de control con pantallas iluminadas (lado oeste del mezzanine)
        const desk = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 1.8), this.materials.get("darkSteel"));
        desk.position.set(-10, 0.55, -1.6);
        g.add(desk);
        this._registerWorldCollider(origin, -10, floorY + 0.6, mezzZ - 1.6, 8.6, 1.5, 2.0);

        for (let i = -2; i <= 2; i++) {
            const screenMat = new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                emissive: new THREE.Color(i % 2 === 0 ? 0x0ea5e9 : 0x22c55e),
                emissiveIntensity: 1.4
            });
            const scr = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.9, 0.12), screenMat);
            scr.position.set(-10 + i * 1.65, 1.6, -1.9);
            scr.rotation.x = -0.15;
            g.add(scr);
            this._serverLeds.push(screenMat);
        }

        // Interactivo [E] en la consola del 2.º piso
        if (this.collisionWorld) {
            this.collisionWorld.addInteractable(
                new THREE.Vector3(origin.x - 10, origin.y + floorY + 1.4, origin.z + mezzZ - 1.2),
                4.2,
                `${controlLabel}: Alternar Turbo de Producción`,
                () => {
                    this.speedMultiplier = this.speedMultiplier > 1.2 ? 1.0 : 2.1;
                    return this.speedMultiplier > 1.2
                        ? "⚡ Producción acelerada al 210%!"
                        : "⚙️ Producción restablecida a velocidad nominal.";
                }
            );
        }

        // Oficina con mesa de juntas / laboratorio de cata (centro-oeste)
        const table = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.18, 2.6), this.materials.get("cabinWood"));
        table.position.set(2, 0.95, 0.4);
        g.add(table);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.9, 1.6), this.materials.get("darkSteel"));
        leg.position.set(2, 0.45, 0.4);
        g.add(leg);

        // Panetón de muestra sobre la mesa
        const sample = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.36, 0.65, 10), this.materials.get("panettoneBaked"));
        sample.position.set(2, 1.38, 0.4);
        g.add(sample);

        // Sillas alrededor
        const chairGeo = new THREE.BoxGeometry(0.65, 0.85, 0.65);
        for (const cx of [0.2, 2.0, 3.8]) {
            for (const cz of [-1.4, 2.2]) {
                const chair = new THREE.Mesh(chairGeo, this.materials.get("christmasRed"));
                chair.position.set(cx, 0.45, cz);
                g.add(chair);
            }
        }

        // Racks de servidores de automatización (lado este junto a baranda)
        for (let i = 0; i < 3; i++) {
            const rack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 3.2, 1.2), this.materials.get("darkSteel"));
            rack.position.set(9 + i * 2.2, 1.6, 2.2);
            g.add(rack);
        }

        root.add(g);
    }

    _buildMonumentalPanettoneTower(root) {
        const tower = new THREE.Group();
        tower.position.set(-19, 0.5, 19.5);

        const base = new THREE.Mesh(new THREE.CylinderGeometry(4.0, 4.6, 13.5, 14), this.materials.get("steel"));
        base.position.y = 6.75;
        base.castShadow = true;
        tower.add(base);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.35, 10, 24), this.materials.get("gold"));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 13.5;
        tower.add(ring);

        const panettone = new THREE.Group();
        panettone.position.y = 14.0;
        const wrapper = new THREE.Mesh(
            new THREE.CylinderGeometry(2.7, 2.4, 3.1, 20),
            new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.85 })
        );
        wrapper.position.y = 1.55;
        panettone.add(wrapper);

        const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(2.76, 2.66, 0.52, 20), this.materials.get("gold"));
        ribbon.position.y = 1.95;
        panettone.add(ribbon);

        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(2.68, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
            this.materials.get("panettoneBaked")
        );
        dome.position.y = 3.0;
        panettone.add(dome);

        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), this.materials.get("gold"));
        star.position.y = 6.6;
        panettone.add(star);

        this._giantPanettone = panettone;
        tower.add(panettone);
        root.add(tower);
    }

    _buildChimneys(root, origin, specs) {
        root.updateMatrixWorld(true);
        for (const s of specs) {
            const g = new THREE.Group();
            g.position.set(s.x, 0.5, s.z);

            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.2, s.h, 16), this.materials.get("darkSteel"));
            shaft.position.y = s.h / 2;
            shaft.castShadow = true;
            g.add(shaft);

            const band = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.54, 2.6, 16), this.materials.get("christmasRed"));
            band.position.y = s.h - 2.6;
            g.add(band);

            const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10), this._beaconMat);
            beacon.position.set(1.5, s.h + 0.2, 0);
            g.add(beacon);

            root.add(g);
            this._chimneyMouthWorlds.push(new THREE.Vector3(origin.x + s.x, origin.y + 0.5 + s.h + 0.5, origin.z + s.z));
        }
    }

    _buildMixingStation(root, origin, ox, oz) {
        const zone = new THREE.Group();
        zone.position.set(ox, 0.5, oz);
        for (let i = 0; i < 3; i++) {
            const x = (i - 1) * 4.4;
            const vat = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 2.8, 16), this.materials.get("stainless"));
            vat.position.set(x, 1.4, 0);
            vat.castShadow = true;
            zone.add(vat);
            this._registerWorldCollider(origin, ox + x, 1.9, oz, 3.1, 3.2, 3.1);

            const rotor = new THREE.Group();
            rotor.position.set(x, 3.0, 0);
            rotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1.8, 8), this.materials.get("darkSteel")));
            const blade = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.25, 0.22), this.materials.get("gold"));
            blade.position.y = -0.35;
            rotor.add(blade);
            zone.add(rotor);
            this._mixers.push(rotor);
        }
        root.add(zone);
    }

    _buildTunnelOven(root, origin, ox, oz) {
        const oven = new THREE.Group();
        oven.position.set(ox, 0.5, oz);

        const body = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.8, 3.8), this.materials.get("darkSteel"));
        body.position.y = 2.4;
        body.castShadow = true;
        oven.add(body);
        this._registerWorldCollider(origin, ox, 2.5, oz, 13.5, 4.2, 3.8);

        const coreGlow = new THREE.Mesh(new THREE.BoxGeometry(13.7, 1.4, 2.4), this.materials.get("ovenGlow"));
        coreGlow.position.y = 1.9;
        oven.add(coreGlow);

        this.lightPool?.registerEmitter({
            position: new THREE.Vector3(origin.x + ox + 6.5, origin.y + 2.7, origin.z + oz),
            color: 0xff6b00,
            intensity: 20,
            distance: 18
        });

        root.add(oven);
    }

    _buildPackagingLine(root) {
        const line = new THREE.Group();
        line.position.set(0, 0.5, 0);

        const belt1 = new THREE.Mesh(new THREE.BoxGeometry(27, 0.4, 2.4), this.materials.get("conveyorBelt"));
        belt1.position.set(10, 1.4, -8.5);
        line.add(belt1);

        const packFrame = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.8, 3.6), this.materials.get("steel"));
        packFrame.position.set(11, 2.4, -8.5);
        line.add(packFrame);

        for (const px of [10.1, 11.9]) {
            const press = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 2.0), this.materials.get("christmasRed"));
            press.position.set(px, 3.1, -8.5);
            line.add(press);
            this._packerPresses.push(press);
        }

        const belt2 = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.4, 14.5), this.materials.get("conveyorBelt"));
        belt2.position.set(19.5, 1.4, -2.0);
        line.add(belt2);

        const panGeo = new THREE.CylinderGeometry(0.45, 0.4, 0.65, 10);
        for (let i = 0; i < 18; i++) {
            const pan = new THREE.Mesh(panGeo, this.materials.get("panettoneBaked"));
            line.add(pan);
            this._bakedBatches.push({ mesh: pan, progress: i / 18, laneZ: i % 2 === 0 ? -9.0 : -8.0 });
        }

        const boxGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
        for (let i = 0; i < 16; i++) {
            const box = new THREE.Mesh(boxGeo, this.materials.getPanettoneBox(i));
            line.add(box);
            this._packedBoxes.push({ mesh: box, progress: i / 16, laneX: i % 2 === 0 ? 19.0 : 20.0 });
        }

        root.add(line);
    }

    _buildStorageRacks(root, origin, ox, oz) {
        const racks = new THREE.Group();
        racks.position.set(ox, 0.5, oz);

        const shelfGeo = new THREE.BoxGeometry(10.6, 0.16, 1.9);
        const shelves = new THREE.InstancedMesh(shelfGeo, this.materials.get("steel"), 6);

        const boxGeo = new THREE.BoxGeometry(1.1, 1.1, 1.2);
        const boxes = new THREE.InstancedMesh(boxGeo, this.materials.getPanettoneBox(Math.abs(Math.round(ox))), 42);

        const dummy = new THREE.Object3D();
        let sIdx = 0;
        let bIdx = 0;

        for (let row = 0; row < 2; row++) {
            const rz = row * 4.2 - 2.1;
            for (const levelY of [0.8, 2.8, 4.8]) {
                dummy.position.set(0, levelY, rz);
                dummy.updateMatrix();
                shelves.setMatrixAt(sIdx++, dummy.matrix);
                for (let bx = -4.2; bx <= 4.2; bx += 1.4) {
                    dummy.position.set(bx, levelY + 0.65, rz);
                    dummy.updateMatrix();
                    boxes.setMatrixAt(bIdx++, dummy.matrix);
                }
            }
            this._registerWorldCollider(origin, ox, 3.0, oz + rz, 10.6, 5.5, 2.0);
        }
        shelves.instanceMatrix.needsUpdate = true;
        boxes.instanceMatrix.needsUpdate = true;
        racks.add(shelves, boxes);
        root.add(racks);
    }

    _buildMaintenanceWorkshop(root, origin, ox, oz) {
        const shop = new THREE.Group();
        shop.position.set(ox, 0.5, oz);

        const bench = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.2, 1.8), this.materials.get("darkSteel"));
        bench.position.set(0, 0.6, -2.0);
        shop.add(bench);
        this._registerWorldCollider(origin, ox, 1.0, oz - 2.0, 5.5, 1.5, 1.8);

        const cabinet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.8, 1.2), this.materials.get("christmasRed"));
        cabinet.position.set(-4.2, 1.4, -2.0);
        shop.add(cabinet);

        const cranePost = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.35, 5.2, 10),
            this.materials.get("gold")
        );
        cranePost.position.set(4.5, 2.6, 0);
        shop.add(cranePost);

        this._jibCrane = new THREE.Group();
        this._jibCrane.position.set(4.5, 5.0, 0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.35, 0.35), this.materials.get("gold"));
        arm.position.x = -2.0;
        this._jibCrane.add(arm);
        shop.add(this._jibCrane);

        this.lightPool?.registerEmitter({
            position: new THREE.Vector3(origin.x + ox, origin.y + 2.2, origin.z + oz - 2.0),
            color: 0x60a5fa,
            intensity: 18,
            distance: 14,
            getIntensity: (t) => (Math.sin(t * 37) * Math.sin(t * 19) > 0.45 ? 18 : 0)
        });

        root.add(shop);
    }

    setRoofXRay(enabled) {
        for (const m of this._roofMeshes) {
            m.visible = !enabled;
        }
    }

    /**
     * Reservas masivas y exhibiciones interiores de panetones (sin empaquetar y con cajas reales).
     */
    _buildPanettoneReserveAndExhibition(root, origin, width, depth, style) {
        const isEx = style === "exhibition";
        const gallery = new THREE.Group();
        gallery.position.set(0, 0.5, 0);

        // 1) Carritos de enfriamiento llenos de panetones recién horneados SIN empaquetar (InstancedMesh)
        const domeGeo = new THREE.SphereGeometry(0.36, 9, 7, 0, Math.PI * 2, 0, Math.PI * 0.65);
        domeGeo.translate(0, 0.25, 0);
        const trays = isEx ? 48 : 32;
        const unpackedInst = new THREE.InstancedMesh(domeGeo, this.materials.get("panettoneBaked"), trays);
        unpackedInst.castShadow = true;

        // Mesas de exhibición / carritos en la nave
        const showZ = isEx ? 0 : depth * 0.14;
        const showX = isEx ? 0 : width * 0.28;
        const table = new THREE.Mesh(
            new THREE.BoxGeometry(isEx ? 14 : 8.5, 1.05, isEx ? 8 : 4.2),
            this.materials.get("christmasRed")
        );
        table.position.set(showX, 0.52, showZ);
        gallery.add(table);

        // Vitrina dorada central con panetón gigante de exhibición
        const plinth = new THREE.Mesh(
            new THREE.CylinderGeometry(1.15, 1.35, 1.2, 14),
            this.materials.get("gold")
        );
        plinth.position.set(showX, 1.65, showZ);
        gallery.add(plinth);
        const heroPan = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.68),
            this.materials.get("panettoneBaked")
        );
        heroPan.position.set(showX, 2.35, showZ);
        gallery.add(heroPan);

        const dummy = new THREE.Object3D();
        for (let i = 0; i < trays; i++) {
            const cols = isEx ? 8 : 6;
            const row = Math.floor(i / cols);
            const col = i % cols;
            const px = showX - (cols - 1) * 0.45 + col * 0.9;
            const pz = showZ - 1.5 + row * 0.95;
            dummy.position.set(px, 1.15 + (i % 2) * 0.04, pz);
            dummy.rotation.set(0, i * 0.7, 0);
            dummy.scale.setScalar(1.0);
            dummy.updateMatrix();
            unpackedInst.setMatrixAt(i, dummy.matrix);
        }
        unpackedInst.instanceMatrix.needsUpdate = true;
        gallery.add(unpackedInst);

        // 2) Palets de reservas con pirámides de cajas reales de panetón (3 marcas)
        const boxGeo = new THREE.BoxGeometry(1.05, 1.05, 1.05);
        for (let brand = 0; brand < 3; brand++) {
            const palletX = isEx ? -14 + brand * 14 : -width * 0.28 + brand * 2.6;
            const palletZ = isEx ? -8 : depth * 0.22;
            const stackInst = new THREE.InstancedMesh(boxGeo, this.materials.getPanettoneBox(brand), 9);
            stackInst.castShadow = true;
            let idx = 0;
            for (let ly = 0; ly < 2; ly++) {
                const n = ly === 0 ? 3 : 2;
                for (let ix = 0; ix < n; ix++) {
                    for (let iz = 0; iz < 2 && idx < 9; iz++) {
                        dummy.position.set(
                            palletX + (ix - (n - 1) * 0.5) * 1.12,
                            0.55 + ly * 1.06,
                            palletZ + (iz - 0.5) * 1.12
                        );
                        dummy.rotation.set(0, 0, 0);
                        dummy.scale.setScalar(1);
                        dummy.updateMatrix();
                        stackInst.setMatrixAt(idx++, dummy.matrix);
                    }
                }
            }
            stackInst.count = idx;
            stackInst.instanceMatrix.needsUpdate = true;
            gallery.add(stackInst);
        }

        root.add(gallery);
        void origin;
    }

    /**
     * Detalles arquitectónicos industriales de gran escala visibles a distancia:
     * contrafuertes de acero, claraboyas en diente de sierra, silos exteriores y puente de tuberías.
     */
    _buildProfessionalIndustrialExterior(root, origin, width, height, depth, roofAngle, slopeLen) {
        const darkMat = this.materials.get("darkSteel");
        const steelMat = this.materials.get("stainless");
        const accentMat = this.materials.get("gold");

        // 1) Pilastras/contrafuertes estructurales de acero alrededor del perímetro
        const colCount = Math.max(4, Math.floor(width / 18));
        const colGeo = new THREE.BoxGeometry(1.1, height + 1.2, 1.35);
        for (let i = 0; i < colCount; i++) {
            const lx = -width * 0.44 + (i / (colCount - 1)) * (width * 0.88);
            for (const lz of [-depth / 2 - 0.35, depth / 2 + 0.35]) {
                if (lz > 0 && Math.abs(lx) < 8) continue;
                const pilaster = new THREE.Mesh(colGeo, darkMat);
                pilaster.position.set(lx, height / 2 + 0.6, lz);
                pilaster.castShadow = true;
                root.add(pilaster);
            }
        }

        // 2) Monitores de techo en diente de sierra (claraboyas industriales) en naves grandes
        if (width >= 60) {
            const topY = height + 0.5 + Math.sin(roofAngle) * (slopeLen * 0.55);
            const sawCount = Math.min(5, Math.max(2, Math.floor(width / 26)));
            const sawW = (width * 0.78) / sawCount - 3;
            for (let i = 0; i < sawCount; i++) {
                const sx = -width * 0.36 + (i / Math.max(1, sawCount - 1)) * (width * 0.72);
                const monitor = new THREE.Mesh(
                    new THREE.BoxGeometry(Math.max(10, sawW), 4.2, depth * 0.42),
                    this.materials.get("steel")
                );
                monitor.position.set(sx, topY + 2.0, 0);
                monitor.castShadow = true;
                root.add(monitor);
                this._roofMeshes.push(monitor);

                const glassBand = new THREE.Mesh(
                    new THREE.BoxGeometry(Math.max(9, sawW - 1.2), 1.8, depth * 0.42 + 0.25),
                    this.materials.get("windowLit")
                );
                glassBand.position.set(sx, topY + 2.3, 0);
                root.add(glassBand);
                this._roofMeshes.push(glassBand);
            }
        }

        // 3) Batería de silos exteriores gigantes + puente aéreo de tuberías en el costado Este/Oeste
        const sideSign = 1;
        const tankX = sideSign * (width / 2 + 4.4);
        const siloCount = width >= 100 ? 4 : 2;
        const siloH = Math.min(26, height * 0.88);
        for (let i = 0; i < siloCount; i++) {
            const sz = -depth * 0.32 + (siloCount > 1 ? (i / (siloCount - 1)) * depth * 0.64 : 0);
            const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, siloH, 14), steelMat);
            cyl.position.set(tankX, siloH / 2 + 0.5, sz);
            cyl.castShadow = true;
            root.add(cyl);

            const cap = new THREE.Mesh(new THREE.ConeGeometry(2.45, 2.8, 14), accentMat);
            cap.position.set(tankX, siloH + 1.9, sz);
            root.add(cap);

            // Pasarela/tubería conectando los silos con el edificio principal
            const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5.2, 8), steelMat);
            pipe.rotation.z = Math.PI / 2;
            pipe.position.set(tankX - 2.2, siloH * 0.72, sz);
            root.add(pipe);
        }

        // Tanque presurizado horizontal industrial en el costado Oeste
        const hTank = new THREE.Mesh(
            new THREE.CylinderGeometry(2.4, 2.4, Math.min(18, depth * 0.45), 14),
            steelMat
        );
        hTank.rotation.x = Math.PI / 2;
        hTank.position.set(-(width / 2 + 4.2), 3.4, -depth * 0.14);
        hTank.castShadow = true;
        root.add(hTank);

        const stripe = new THREE.Mesh(
            new THREE.CylinderGeometry(2.46, 2.46, 1.4, 14),
            this.materials.get("christmasRed")
        );
        stripe.rotation.x = Math.PI / 2;
        stripe.position.copy(hTank.position);
        root.add(stripe);

        void origin;
    }

    getChimneyWorldPositions() {
        return this._chimneyMouthWorlds;
    }

    update(dt, elapsedTime) {
        const s = this.speedMultiplier;
        if (this._giantPanettone) {
            this._giantPanettone.rotation.y += dt * 0.55 * s;
        }
        for (let i = 0; i < this._mixers.length; i++) {
            this._mixers[i].rotation.y += dt * (2.5 + i * 0.4) * s;
        }
        for (const drum of this._rotaryDrums) {
            drum.rotation.y += dt * 0.8 * s;
        }
        for (const item of this._bakedBatches) {
            item.progress = (item.progress + dt * 0.24 * s) % 1;
            item.mesh.position.set(THREE.MathUtils.lerp(4.0, 12.0, item.progress), 1.92, item.laneZ);
        }
        for (const sp of this._spiralPanettones) {
            sp.progress = ((sp.progress + dt * 0.12 * s) % 1 + 1) % 1;
            const safeT = THREE.MathUtils.clamp(sp.progress, 0.0001, 0.9995);
            sp.mesh.position.copy(sp.curve.getPointAt(safeT));
            sp.mesh.position.y += 0.35;
        }
        for (let i = 0; i < this._packerPresses.length; i++) {
            this._packerPresses[i].position.y = 2.85 + Math.sin(elapsedTime * 4.5 * s + i * Math.PI) * 0.45;
        }
        for (const item of this._packedBoxes) {
            item.progress = (item.progress + dt * 0.18 * s) % 1;
            item.mesh.position.set(item.laneX, 2.08, THREE.MathUtils.lerp(-8.5, 5.2, item.progress));
        }
        for (const line of this._mega3Lines) {
            for (const pan of line.panettones) {
                pan.progress = (pan.progress + dt * 0.16 * s) % 1;
                pan.mesh.position.set(line.laneX, 1.95, THREE.MathUtils.lerp(1, 12, pan.progress));
            }
            for (const box of line.boxes) {
                box.progress = (box.progress + dt * 0.13 * s) % 1;
                box.mesh.position.set(line.laneX, 2.0, THREE.MathUtils.lerp(16, 28, box.progress));
            }
            for (let i = 0; i < line.presses.length; i++) {
                line.presses[i].position.y = 3.0 + Math.sin(elapsedTime * 4.0 * s + i * Math.PI) * 0.38;
            }
        }
        if (this._jibCrane) {
            this._jibCrane.rotation.y = Math.sin(elapsedTime * 0.5) * 0.55;
        }
        if (this._weldingLight) {
            const flicker = Math.sin(elapsedTime * 37) * Math.sin(elapsedTime * 19);
            this._weldingLight.intensity = flicker > 0.45 ? 18 : 0.2;
        }
        this._beaconMat.emissiveIntensity = Math.sin(elapsedTime * 3.8) > 0 ? 2.4 : 0.3;
    }
}
