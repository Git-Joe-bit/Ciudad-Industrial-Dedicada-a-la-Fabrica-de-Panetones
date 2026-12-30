import * as THREE from "three";

/**
 * Ruta Exclusiva del Espectador — "Expreso Panorámico Real" (POO).
 * Teleférico / monorriel panorámico de cristal exclusivo para el usuario que recorre
 * toda la Ciudad Panetonera Alpina a través de 12 paradas panorámicas, con riel doble,
 * pilonas de soporte, cabina interior iluminada, telemetría en vivo y 3 ángulos de cámara.
 */
export class SpectatorPanoramicLine {
    constructor(config, materialManager, terrainBuilder, collisionWorld = null) {
        this.config = config;
        this.materials = materialManager;
        this.terrain = terrainBuilder;
        this.collisionWorld = collisionWorld;

        this.group = new THREE.Group();
        this.group.name = "SpectatorPanoramicLine";

        // Circuito cerrado panorámico diseñado para rodear los edificios sin atravesar paredes ni picos
        this.stops = [
            {
                id: "plaza",
                name: "1. Plaza Central & Árbol Real",
                desc: "Vista panorámica del Árbol Central 3D, pista de patinaje, regalos y guirnaldas.",
                x: 34, y: 50, z: 38
            },
            {
                id: "tower",
                name: "2. Torre Faro & Mega-Fábrica 1",
                desc: "La Torre Alpina Magna (74 m) y el corazón de horneado y empaque central.",
                x: 68, y: 66, z: 24
            },
            {
                id: "silos",
                name: "3. Distrito de Silos & Torres",
                desc: "Baterías de silos de harina y las torres hiperbólicas de refrigeración.",
                x: -66, y: 68, z: -50
            },
            {
                id: "corona",
                name: "4. Megamegafábrica Corona",
                desc: "Complejo integral de 5 líneas paralelas, claraboyas y azotea solar.",
                x: -140, y: 80, z: -98
            },
            {
                id: "citadel",
                name: "5. Ciudadela Suprema Titán",
                desc: "La megafábrica más alta de la cordillera (y = 74 m) con estrella giratoria.",
                x: -238, y: 118, z: -312
            },
            {
                id: "mill",
                name: "6. Molino Real & Estrella Norte",
                desc: "Los grandes colosos del norte con la Gran Torre Molino de 48 m.",
                x: -12, y: 98, z: -422
            },
            {
                id: "cryo",
                name: "7. Complejo Criogénico Ártico",
                desc: "Cúpulas criogénicas luminosas y turbinas de enfriamiento a 64 m.",
                x: 222, y: 102, z: -306
            },
            {
                id: "eastMega",
                name: "8. Mega-Planta Oriental",
                desc: "Corredor de exportación con grúas, silos exteriores y viaductos carreteros.",
                x: 288, y: 74, z: 36
            },
            {
                id: "ferris",
                name: "9. Gran Noria Estrella de los Andes",
                desc: "La rueda de la fortuna iluminada de 48 m y el Globo de Nieve gigante.",
                x: 266, y: 74, z: 112
            },
            {
                id: "exhibition",
                name: "10. Palacio de Exhibición del Panetón",
                desc: "Vitrina monumental con panetones recién horneados y cajas reales.",
                x: 185, y: 60, z: 98
            },
            {
                id: "harbor",
                name: "11. Gran Puerto Glaciar Bajo",
                desc: "Desnivel hacia la costa helada (y = 24 m) y pórticos portuarios.",
                x: 274, y: 62, z: 214
            },
            {
                id: "southVilla",
                name: "12. Villa Navideña & Regreso",
                desc: "Cabañas de troncos humeantes, fogatas y luces mágicas hacia la plaza.",
                x: -66, y: 60, z: 122
            }
        ];

        const curvePts = this.stops.map((s) => new THREE.Vector3(s.x, s.y, s.z));
        this.curve = new THREE.CatmullRomCurve3(curvePts, true, "catmullrom", 0.35);
        this.length = this.curve.getLength();

        this.active = false;
        this.paused = false;
        this.speedMultiplier = 1.0;
        this.baseSpeed = 30;
        this.cameraMode = "cabin"; // "cabin" | "chase" | "side"
        this.progress = 0;

        this._lookYaw = 0;
        this._lookPitch = -0.08;
        this._isDragging = false;
        this._lastMouse = { x: 0, y: 0 };

        this._cabin = null;
        this._cabinLightMat = null;
        this._beaconMat = null;
        this._currentStopIdx = 0;
        this._uiCallback = null;
        this._uiAccum = 0;

        this._bindLookControls();
    }

    _bindLookControls() {
        window.addEventListener("mousedown", (e) => {
            if (!this.active) return;
            if (e.target && e.target.closest?.(".glass-panel")) return;
            if (e.button === 0 || e.button === 2) {
                this._isDragging = true;
                this._lastMouse = { x: e.clientX, y: e.clientY };
            }
        });
        window.addEventListener("mouseup", () => {
            this._isDragging = false;
        });
        window.addEventListener("mousemove", (e) => {
            if (!this.active || !this._isDragging) return;
            const dx = e.clientX - this._lastMouse.x;
            const dy = e.clientY - this._lastMouse.y;
            this._lastMouse = { x: e.clientX, y: e.clientY };
            this._lookYaw -= dx * 0.0045;
            this._lookPitch = THREE.MathUtils.clamp(this._lookPitch - dy * 0.004, -0.75, 0.55);
        });
    }

    build(onBoardingRequest = null) {
        this._buildTrackAndPylons();
        this._buildCentralBoardingStation(onBoardingRequest);
        this._buildPanoramicCabin();
        return this.group;
    }

    _buildTrackAndPylons() {
        const up = new THREE.Vector3(0, 1, 0);
        const railMat = new THREE.MeshStandardMaterial({
            color: 0x38bdf8,
            emissive: new THREE.Color(0x0284c7),
            emissiveIntensity: 0.55,
            roughness: 0.3,
            metalness: 0.7
        });
        this._beaconMat = railMat;
        this.materials.register("spectatorRail", railMat, { nightMaxIntensity: 1.5, nightMinIntensity: 0.45 });

        const samples = 140;
        const leftPts = [];
        const rightPts = [];
        for (let i = 0; i <= samples; i++) {
            const t = (i % samples) / samples;
            const p = this.curve.getPointAt(t);
            const tan = this.curve.getTangentAt(t).normalize();
            const right = new THREE.Vector3().crossVectors(tan, up).normalize();
            leftPts.push(p.clone().addScaledVector(right, -1.05));
            rightPts.push(p.clone().addScaledVector(right, 1.05));
        }

        for (const pts of [leftPts, rightPts]) {
            const c = new THREE.CatmullRomCurve3(pts, true);
            const tube = new THREE.Mesh(
                new THREE.TubeGeometry(c, 160, 0.14, 5, true),
                railMat
            );
            this.group.add(tube);
        }

        // Travesaños luminosos instanciados cada ~22m para dar sensación real de vía aérea
        const tieCount = 96;
        const tieGeo = new THREE.BoxGeometry(2.5, 0.22, 0.36);
        const ties = new THREE.InstancedMesh(tieGeo, this.materials.get("gold"), tieCount);
        const dummy = new THREE.Object3D();
        const pylonPoints = [];

        for (let i = 0; i < tieCount; i++) {
            const t = i / tieCount;
            const pos = this.curve.getPointAt(t);
            const ahead = this.curve.getPointAt((t + 0.005) % 1);
            dummy.position.copy(pos);
            dummy.lookAt(ahead);
            dummy.updateMatrix();
            ties.setMatrixAt(i, dummy.matrix);
            if (i % 8 === 0) pylonPoints.push(pos);
        }
        ties.instanceMatrix.needsUpdate = true;
        this.group.add(ties);

        // Pilonas altas esbeltas apoyadas sobre el terreno real
        const pillarSpecs = [];
        for (const p of pylonPoints) {
            const gy = this.terrain.getMeshHeightAt
                ? this.terrain.getMeshHeightAt(p.x, p.z)
                : this.terrain.getHeightAt(p.x, p.z);
            const h = p.y - gy;
            if (h > 3) {
                pillarSpecs.push({ x: p.x, y: gy + h * 0.5 - 0.5, z: p.z, h: h + 1.0 });
            }
        }
        if (pillarSpecs.length > 0) {
            const pylons = new THREE.InstancedMesh(
                new THREE.CylinderGeometry(0.45, 0.85, 1, 7),
                this.materials.get("darkSteel"),
                pillarSpecs.length
            );
            const pd = new THREE.Object3D();
            for (let i = 0; i < pillarSpecs.length; i++) {
                const s = pillarSpecs[i];
                pd.position.set(s.x, s.y, s.z);
                pd.rotation.set(0, 0, 0);
                pd.scale.set(1, s.h, 1);
                pd.updateMatrix();
                pylons.setMatrixAt(i, pd.matrix);
            }
            pylons.instanceMatrix.needsUpdate = true;
            this.group.add(pylons);
        }
    }

    _buildCentralBoardingStation(onBoardingRequest) {
        const s0 = this.stops[0];
        const gy = this.terrain.getMeshHeightAt
            ? this.terrain.getMeshHeightAt(s0.x, s0.z)
            : 42;

        const st = new THREE.Group();
        st.position.set(s0.x, gy, s0.z);

        // Kiosco / portal de embarque en la Plaza Central
        const pad = new THREE.Mesh(
            new THREE.BoxGeometry(6.8, 0.4, 4.6),
            this.materials.get("concrete")
        );
        pad.position.y = 0.2;
        pad.receiveShadow = true;
        st.add(pad);

        const colGeo = new THREE.BoxGeometry(0.32, 4.2, 0.32);
        for (const sx of [-2.9, 2.9]) {
            for (const sz of [-1.8, 1.8]) {
                const col = new THREE.Mesh(colGeo, this.materials.get("gold"));
                col.position.set(sx, 2.3, sz);
                st.add(col);
            }
        }

        const roof = new THREE.Mesh(
            new THREE.BoxGeometry(7.4, 0.45, 5.2),
            this.materials.get("christmasRed")
        );
        roof.position.y = 4.55;
        st.add(roof);

        const signCanvas = document.createElement("canvas");
        signCanvas.width = 512;
        signCanvas.height = 96;
        const ctx = signCanvas.getContext("2d");
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, 512, 96);
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, 504, 88);
        ctx.fillStyle = "#fde68a";
        ctx.font = "bold 30px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("EXPRESO PANORÁMICO", 256, 42);
        ctx.fillStyle = "#7dd3fc";
        ctx.font = "600 20px Inter, sans-serif";
        ctx.fillText("RUTA DEL ESPECTADOR · [E] / [R]", 256, 74);

        const tex = new THREE.CanvasTexture(signCanvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(5.6, 1.15),
            new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide })
        );
        sign.position.set(0, 5.25, 0);
        st.add(sign);

        this.group.add(st);

        if (this.collisionWorld && onBoardingRequest) {
            this.collisionWorld.addInteractable(
                new THREE.Vector3(s0.x, gy + 1.5, s0.z),
                6.0,
                "Expreso Panorámico: Abordar Ruta del Espectador",
                () => {
                    onBoardingRequest();
                    return "🚡 ¡Bienvenido al Expreso Panorámico Real!";
                }
            );
        }
    }

    _buildPanoramicCabin() {
        const cabin = new THREE.Group();
        cabin.name = "SpectatorPanoramicCabin";

        // Brazo colgante sujeto a los rieles superiores
        const yoke = new THREE.Mesh(
            new THREE.BoxGeometry(2.4, 0.35, 0.65),
            this.materials.get("gold")
        );
        yoke.position.set(0, 0.1, 0);
        cabin.add(yoke);

        const arm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 1.8, 8),
            this.materials.get("darkSteel")
        );
        arm.position.set(0, -0.8, 0);
        cabin.add(arm);

        // Cuerpo panorámico inferior burdeos + franja dorada
        const body = new THREE.Group();
        body.position.set(0, -3.2, 0);

        const floor = new THREE.Mesh(
            new THREE.BoxGeometry(3.2, 0.35, 5.2),
            this.materials.get("darkSteel")
        );
        floor.position.y = -0.95;
        body.add(floor);

        const skirt = new THREE.Mesh(
            new THREE.BoxGeometry(3.25, 0.9, 5.25),
            this.materials.get("christmasRed")
        );
        skirt.position.y = -0.35;
        body.add(skirt);

        // Ventanales panorámicos 360° de cristal translúcido (permiten ver claramente hacia afuera)
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.22,
            roughness: 0.08,
            metalness: 0.35,
            depthWrite: false,
            side: THREE.DoubleSide
        });
        const glassShell = new THREE.Mesh(
            new THREE.BoxGeometry(3.15, 2.0, 5.05),
            glassMat
        );
        glassShell.position.y = 0.95;
        body.add(glassShell);

        // Montantes dorados en las esquinas (estética de lujo alpino)
        const pillarGeo = new THREE.BoxGeometry(0.16, 2.1, 0.16);
        for (const sx of [-1.56, 1.56]) {
            for (const sz of [-2.48, 0, 2.48]) {
                const p = new THREE.Mesh(pillarGeo, this.materials.get("gold"));
                p.position.set(sx, 0.95, sz);
                body.add(p);
            }
        }

        // Techo acristalado con borde dorado
        const roofFrame = new THREE.Mesh(
            new THREE.BoxGeometry(3.4, 0.22, 5.4),
            this.materials.get("gold")
        );
        roofFrame.position.y = 2.02;
        body.add(roofFrame);

        // Faro frontal LED
        this._cabinLightMat = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: new THREE.Color(0xfbbf24),
            emissiveIntensity: 1.8
        });
        const headlamp = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.26, 0.18),
            this._cabinLightMat
        );
        headlamp.position.set(0, -0.35, 2.66);
        body.add(headlamp);

        // Bancos internos rojos y baranda de observación
        for (const sx of [-1.15, 1.15]) {
            const seat = new THREE.Mesh(
                new THREE.BoxGeometry(0.55, 0.5, 3.6),
                this.materials.get("cabinWood")
            );
            seat.position.set(sx, -0.5, -0.2);
            body.add(seat);
        }

        cabin.add(body);
        this._cabin = cabin;
        this.group.add(cabin);
        this._placeCabin();
    }

    _placeCabin() {
        if (!this._cabin) return;
        const pos = this.curve.getPointAt(this.progress);
        const ahead = this.curve.getPointAt((this.progress + 0.006) % 1);
        this._cabin.position.copy(pos);
        this._cabin.lookAt(ahead);
    }

    start(uiCallback = null) {
        this._uiCallback = uiCallback;
        this.active = true;
        this.paused = false;
        this._lookYaw = 0;
        this._lookPitch = -0.10;
        this._notifyUI();
    }

    stop() {
        this.active = false;
        this._isDragging = false;
    }

    togglePause() {
        this.paused = !this.paused;
        this._notifyUI();
        return this.paused;
    }

    cycleSpeed() {
        const speeds = [0.6, 1.0, 1.8, 3.0];
        const idx = speeds.indexOf(this.speedMultiplier);
        this.speedMultiplier = speeds[(idx + 1) % speeds.length];
        this._notifyUI();
        return this.speedMultiplier;
    }

    setCameraMode(mode) {
        this.cameraMode = mode;
        this._lookYaw = 0;
        this._lookPitch = mode === "cabin" ? -0.08 : -0.18;
        this._notifyUI();
    }

    jumpToStop(deltaOrIndex, isRelative = true) {
        const n = this.stops.length;
        let idx = isRelative ? (this._currentStopIdx + deltaOrIndex + n) % n : (deltaOrIndex % n);
        this._currentStopIdx = idx;
        this.progress = idx / n;
        this._placeCabin();
        this._notifyUI();
    }

    getCabinWorldPosition() {
        return this._cabin ? this._cabin.position : null;
    }

    _notifyUI() {
        if (!this._uiCallback) return;
        const n = this.stops.length;
        const idx = Math.floor(this.progress * n) % n;
        this._currentStopIdx = idx;
        const stop = this.stops[idx];
        const pos = this._cabin ? this._cabin.position : new THREE.Vector3();
        this._uiCallback({
            stop,
            index: idx,
            total: n,
            progress: this.progress,
            altitude: Math.round(3800 + pos.y),
            paused: this.paused,
            speed: this.speedMultiplier,
            cameraMode: this.cameraMode
        });
    }

    update(dt, camera = null, nightFactor = 0) {
        if (this._cabinLightMat) {
            this._cabinLightMat.emissiveIntensity = 1.0 + nightFactor * 2.2;
        }

        const shouldMove = !this.active || !this.paused;
        if (shouldMove) {
            const mult = this.active ? this.speedMultiplier : 0.65;
            this.progress = (this.progress + (this.baseSpeed * mult * dt) / Math.max(1, this.length)) % 1;
        }

        this._placeCabin();

        if (!this.active || !camera || !this._cabin) return;

        const pos = this.curve.getPointAt(this.progress);
        const ahead = this.curve.getPointAt((this.progress + 0.015) % 1);
        const forward = ahead.clone().sub(pos).normalize();
        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

        if (this.cameraMode === "cabin") {
            // Vista interior panorámica dentro de la cápsula de cristal mirando hacia el recorrido
            const eye = pos.clone().add(new THREE.Vector3(0, -2.15, 0)).addScaledVector(forward, 0.7);
            camera.position.copy(eye);

            const baseYaw = Math.atan2(-forward.x, -forward.z);
            const euler = new THREE.Euler(this._lookPitch, baseYaw + this._lookYaw, 0, "YXZ");
            camera.quaternion.setFromEuler(euler);
        } else if (this.cameraMode === "chase") {
            // Vista de seguimiento exterior trasera-elevada
            const camPos = pos.clone()
                .addScaledVector(forward, -16)
                .add(new THREE.Vector3(0, 4.5, 0))
                .addScaledVector(right, Math.sin(this._lookYaw) * 10);
            camera.position.lerp(camPos, Math.min(1, dt * 8));
            camera.lookAt(pos.clone().addScaledVector(forward, 8).add(new THREE.Vector3(0, -1.5, 0)));
        } else {
            // Vista lateral cinematográfica
            const camPos = pos.clone()
                .addScaledVector(right, 22)
                .addScaledVector(forward, -6)
                .add(new THREE.Vector3(0, 6.5, 0));
            camera.position.lerp(camPos, Math.min(1, dt * 8));
            camera.lookAt(pos.clone().add(new THREE.Vector3(0, -2.0, 0)));
        }

        this._uiAccum += dt;
        if (this._uiAccum >= 0.12) {
            this._uiAccum = 0;
            this._notifyUI();
        }
    }
}
