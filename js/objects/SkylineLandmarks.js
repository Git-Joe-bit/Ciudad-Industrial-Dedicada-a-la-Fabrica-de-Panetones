import * as THREE from "three";

/**
 * Atractivos y Estructuras Colosales de Horizonte (POO):
 * 1) Gran Rueda de la Fortuna Panetonera "Estrella de los Andes" (70 m altura)
 * 2) Torre Corporativa & Faro Monumental del Panetón (74 m altura)
 * 3) 4 Torres de Refrigeración Hiperboloides Industriales (38 m) + Tanques Esféricos
 * 4) 2 Globos de Nieve Cristalinos Geodésicos Gigantes (26 m diámetro)
 * 5) Arcos Triunfales Industriales Navideños sobre las avenidas principales
 */
export class SkylineLandmarks {
    constructor(config, materialManager, collisionWorld = null) {
        this.config = config;
        this.materials = materialManager;
        this.collisionWorld = collisionWorld;

        this.group = new THREE.Group();
        this.group.name = "SkylineLandmarks";

        this._ferrisWheel = null;
        this._ferrisCabins = [];
        this._beaconTop = null;
        this._clockHands = [];
        this._emissiveMats = [];
        this._nightLightObjects = [];
        this._coolingSteam = null;
        this._steamData = [];
        this._coolingMouths = [];
    }

    build() {
        this._buildFerrisWheel(305, 42, 72);
        this._buildCorporateTowerAndClock(52, 42, 54);
        this._buildHyperbolicCoolingTowers([
            { x: -124, y: 46, z: -98, scale: 1.0 },
            { x: -144, y: 46, z: -84, scale: 0.92 },
            { x: 48, y: 26, z: -385, scale: 1.08 },
            { x: 88, y: 26, z: -395, scale: 1.0 }
        ]);
        this._buildGiantSnowGlobes([
            { x: 305, y: 42, z: 120, radius: 13.5 },
            { x: 152, y: 40, z: 86, radius: 11.5 },
            { x: 348, y: 42, z: 120, radius: 18.5 }
        ]);
        this._buildGiantPanettoneTower(260, 42, 122);
        this._buildTriumphalAvenueArches([
            { x: 56, y: 42, z: -6, rotY: Math.PI / 2, label: "DISTRITO LOGÍSTICO" },
            { x: 8, y: 42, z: -50, rotY: 0, label: "METRÓPOLI PANETONERA" }
        ]);
        this._buildDistrictBeaconForest();
        this._buildCoolingTowerSteam();
        return this.group;
    }

    /**
     * Gran Rueda de la Fortuna Panetonera ("Estrella de los Andes", 48 m altura).
     */
    _buildFerrisWheel(x, y, z) {
        const fw = new THREE.Group();
        fw.position.set(x, y, z);
        fw.scale.setScalar(1.48);

        const basePad = new THREE.Mesh(
            new THREE.CylinderGeometry(16, 17.5, 1.0, 28),
            this.materials.get("concrete")
        );
        basePad.position.y = 0.5;
        basePad.receiveShadow = true;
        fw.add(basePad);

        const steel = this.materials.get("stainless");
        const dark = this.materials.get("darkSteel");
        const gold = this.materials.get("gold");
        const red = this.materials.get("christmasRed");
        const green = this.materials.get("christmasGreen");

        const hubY = 26.5;
        const radius = 20.5;

        // Soportes en A monumentales
        const legGeo = new THREE.CylinderGeometry(0.65, 0.95, 29, 10);
        for (const sz of [-3.4, 3.4]) {
            for (const ang of [-0.34, 0.34]) {
                const leg = new THREE.Mesh(legGeo, dark);
                leg.position.set(Math.sin(ang) * 9.5, hubY * 0.52, sz);
                leg.rotation.z = ang;
                leg.castShadow = true;
                fw.add(leg);
            }
        }

        // Eje horizontal central
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 9.0, 14), gold);
        axle.rotation.x = Math.PI / 2;
        axle.position.y = hubY;
        fw.add(axle);

        // Rueda giratoria doble + estrella LED central
        const wheel = new THREE.Group();
        wheel.position.set(0, hubY, 0);

        const rimMat = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: new THREE.Color(0xf59e0b),
            emissiveIntensity: 1.35,
            roughness: 0.25
        });
        this._emissiveMats.push(rimMat);

        for (const wz of [-2.2, 2.2]) {
            const outerRim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.45, 8, 36), rimMat);
            outerRim.position.z = wz;
            wheel.add(outerRim);

            const innerRim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.68, 0.32, 8, 32), red);
            innerRim.position.z = wz;
            wheel.add(innerRim);
        }

        const hubStar = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 0), rimMat);
        hubStar.position.z = 2.6;
        wheel.add(hubStar);

        // 16 radios + 16 góndolas navideñas colgantes
        const spokeGeo = new THREE.CylinderGeometry(0.16, 0.16, radius * 2, 6);
        const gondolaColors = [red, green, gold];

        for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            if (i < 8) {
                for (const wz of [-2.2, 2.2]) {
                    const spoke = new THREE.Mesh(spokeGeo, steel);
                    spoke.position.z = wz;
                    spoke.rotation.z = a;
                    wheel.add(spoke);
                }
            }

            const cx = Math.cos(a) * radius;
            const cy = Math.sin(a) * radius;

            const cab = new THREE.Group();
            cab.position.set(cx, cy, 0);

            const hanger = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 3.6), steel);
            cab.add(hanger);

            const body = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.4, 2.8), gondolaColors[i % 3]);
            body.position.y = -2.2;
            body.castShadow = true;
            cab.add(body);

            const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.1, 4), gold);
            roof.rotation.y = Math.PI / 4;
            roof.position.y = -0.6;
            cab.add(roof);

            const win = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.0, 1.6), this.materials.get("windowLit"));
            win.position.y = -1.9;
            cab.add(win);

            wheel.add(cab);
            this._ferrisCabins.push(cab);
        }

        this._ferrisWheel = wheel;
        fw.add(wheel);
        this.group.add(fw);

        this.collisionWorld?.addInteractable(
            new THREE.Vector3(x, y + 2, z + 15),
            6.5,
            "Gran Noria 'Estrella de los Andes': Admirar atracción",
            () => "🎡 La Gran Noria Navideña de 48m ilumina todo el Parque Alpino."
        );
    }

    _buildDistrictBeaconForest() {
        const specs = this.config.terrain.plateaus;
        const poleGeo = new THREE.CylinderGeometry(0.56, 0.95, 7.2, 8);
        const starGeo = new THREE.OctahedronGeometry(1.65, 0);
        const ringGeo = new THREE.TorusGeometry(1.65, 0.16, 7, 18);
        const poleMat = this.materials.get("gold");
        const starMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            emissive: new THREE.Color(0xfef08a),
            emissiveIntensity: 1.45,
            metalness: 0.3,
            roughness: 0.24
        });
        this._emissiveMats.push(starMat);

        const poles = new THREE.InstancedMesh(poleGeo, poleMat, specs.length);
        const stars = new THREE.InstancedMesh(starGeo, starMat, specs.length);
        const rings = new THREE.InstancedMesh(ringGeo, poleMat, specs.length);
        const dummy = new THREE.Object3D();
        const starColors = [0xffd166, 0x38bdf8, 0xff6b6b, 0x6ee7b7, 0xc084fc];

        for (let i = 0; i < specs.length; i++) {
            const p = specs[i];
            const a = i * 2.399 + 0.7;
            const r = p.radius * 0.84;
            const x = p.x + Math.cos(a) * r;
            const z = p.z + Math.sin(a) * r;
            const y = this.config.terrain.plateaus.find((q) => q.id === p.id)?.y ?? p.y;

            dummy.position.set(x, y + 3.65, z);
            dummy.rotation.set(0, a, 0);
            dummy.updateMatrix();
            poles.setMatrixAt(i, dummy.matrix);

            dummy.position.set(x, y + 8.0, z);
            dummy.scale.setScalar(1 + (i % 3) * 0.12);
            dummy.updateMatrix();
            stars.setMatrixAt(i, dummy.matrix);
            stars.setColorAt(i, new THREE.Color(starColors[i % starColors.length]));

            dummy.position.set(x, y + 6.2, z);
            dummy.rotation.set(Math.PI / 2, a, 0);
            dummy.scale.setScalar(1);
            dummy.updateMatrix();
            rings.setMatrixAt(i, dummy.matrix);
        }

        for (const mesh of [poles, stars, rings]) {
            mesh.instanceMatrix.needsUpdate = true;
            mesh.castShadow = false;
            mesh.receiveShadow = true;
        }
        if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
        this._nightLightObjects.push(stars, rings);
        this.group.add(poles, rings, stars);
    }

    _buildGiantPanettoneTower(x, y, z) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.name = "MonumentalPanettoneTower";

        const plinth = new THREE.Mesh(
            new THREE.CylinderGeometry(15, 16.5, 1.8, 32),
            this.materials.get("darkSteel")
        );
        plinth.position.y = 0.9;
        plinth.receiveShadow = true;
        g.add(plinth);

        const cake = new THREE.Mesh(
            new THREE.CylinderGeometry(10.2, 11.2, 17.5, 32),
            this.materials.get("panettoneBaked")
        );
        cake.position.y = 10.8;
        cake.castShadow = true;
        cake.receiveShadow = true;
        g.add(cake);

        const wrapper = new THREE.Mesh(
            new THREE.CylinderGeometry(11.35, 11.0, 9.2, 32, 1, true),
            this.materials.get("christmasRed")
        );
        wrapper.position.y = 8.9;
        wrapper.castShadow = true;
        g.add(wrapper);

        const gold = this.materials.get("gold");
        for (const yy of [5.0, 12.8, 16.0]) {
            const band = new THREE.Mesh(new THREE.TorusGeometry(11.2, 0.42, 10, 36), gold);
            band.position.y = yy;
            band.rotation.x = Math.PI / 2;
            g.add(band);
        }

        // Tres cajas gigantes muestran las marcas producidas por la ciudad.
        for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI * 2;
            const panel = new THREE.Mesh(
                new THREE.BoxGeometry(5.2, 3.6, 0.28),
                this.materials.getPanettoneBox(i)
            );
            panel.position.set(Math.sin(a) * 11.4, 9.0, Math.cos(a) * 11.4);
            panel.rotation.y = a;
            panel.castShadow = true;
            g.add(panel);
        }

        const crown = new THREE.Mesh(new THREE.OctahedronGeometry(3.0, 1), gold);
        crown.position.y = 22.0;
        crown.scale.set(1.3, 1.5, 1.3);
        crown.castShadow = true;
        g.add(crown);

        const haloMat = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: new THREE.Color(0xf59e0b),
            emissiveIntensity: 1.8,
            metalness: 0.55,
            roughness: 0.24
        });
        this._emissiveMats.push(haloMat);
        const halo = new THREE.Mesh(new THREE.TorusGeometry(14.5, 0.28, 8, 48), haloMat);
        halo.position.y = 20.0;
        halo.rotation.x = Math.PI / 2;
        g.add(halo);

        const beacon = new THREE.PointLight(0xffca65, 95, 70, 1.7);
        beacon.position.y = 23;
        g.add(beacon);
        this._nightLightObjects.push(beacon);
        this.group.add(g);
    }

    /**
     * Torre Corporativa & Faro Monumental del Panetón ("Torre Alpina Magna", 74 m altura).
     */
    _buildCorporateTowerAndClock(x, y, z) {
        const tw = new THREE.Group();
        tw.position.set(x, y, z);
        tw.scale.setScalar(1.25);

        // Podio de granito octagonal
        const podium = new THREE.Mesh(
            new THREE.CylinderGeometry(7.2, 8.6, 8.0, 8),
            this.materials.get("brick")
        );
        podium.position.y = 4.0;
        podium.castShadow = true;
        tw.add(podium);

        // Cuerpo principal rascacielos industrial (acero y vidrio iluminado)
        const shaft = new THREE.Mesh(
            new THREE.BoxGeometry(9.2, 42.0, 9.2),
            this.materials.get("darkSteel")
        );
        shaft.position.y = 29.0;
        shaft.castShadow = true;
        tw.add(shaft);

        // Columnas luminosas verticales en las 4 esquinas
        const neonMat = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: new THREE.Color(0xf59e0b),
            emissiveIntensity: 1.5
        });
        this._emissiveMats.push(neonMat);

        for (const sx of [-4.65, 4.65]) {
            for (const sz of [-4.65, 4.65]) {
                const strip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 42, 0.45), neonMat);
                strip.position.set(sx, 29.0, sz);
                tw.add(strip);
            }
        }

        // Bandas de ventanales iluminados + 4 carátulas de reloj monumental
        for (let floorY = 13; floorY <= 44; floorY += 5.5) {
            const band = new THREE.Mesh(
                new THREE.BoxGeometry(9.5, 2.2, 9.5),
                this.materials.get("windowLit")
            );
            band.position.y = floorY;
            tw.add(band);
        }

        const clockFaces = [
            { px: 0, pz: 4.85, ry: 0 },
            { px: 0, pz: -4.85, ry: Math.PI },
            { px: 4.85, pz: 0, ry: Math.PI / 2 },
            { px: -4.85, pz: 0, ry: -Math.PI / 2 }
        ];
        const dialGeo = new THREE.CylinderGeometry(2.6, 2.6, 0.3, 20);
        dialGeo.rotateX(Math.PI / 2);

        for (const cf of clockFaces) {
            const clock = new THREE.Group();
            clock.position.set(cf.px, 46.0, cf.pz);
            clock.rotation.y = cf.ry;
            clock.add(new THREE.Mesh(dialGeo, neonMat));

            const hand = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.9, 0.2), this.materials.get("christmasRed"));
            hand.position.set(0, 0.75, 0.24);
            clock.add(hand);
            this._clockHands.push(hand);
            tw.add(clock);
        }

        // Plataforma observatorio + corona monumental con Panetón Dorado gigante en la cima (74m)
        const obsDeck = new THREE.Mesh(
            new THREE.CylinderGeometry(7.8, 6.2, 3.2, 12),
            this.materials.get("gold")
        );
        obsDeck.position.y = 52.0;
        tw.add(obsDeck);

        const spire = new THREE.Mesh(
            new THREE.CylinderGeometry(2.8, 4.4, 10.0, 12),
            this.materials.get("christmasRed")
        );
        spire.position.y = 58.6;
        tw.add(spire);

        const beacon = new THREE.Group();
        beacon.position.y = 65.5;
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 2.9, 3.8, 16), this.materials.get("cabinWood"));
        beacon.add(cup);
        const dome = new THREE.Mesh(
            new THREE.SphereGeometry(3.25, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
            this.materials.get("panettoneBaked")
        );
        dome.position.y = 1.85;
        beacon.add(dome);
        const topStar = new THREE.Mesh(new THREE.OctahedronGeometry(1.7, 0), neonMat);
        topStar.position.y = 6.2;
        beacon.add(topStar);

        this._beaconTop = beacon;
        tw.add(beacon);

        this.collisionWorld?.addBoxColliderCenter(x, y + 6, z, 13, 12, 13);
        this.group.add(tw);
    }

    /**
     * Torres de Refrigeración Hiperboloides Industriales (38m altura) + Tanques Esféricos Hortonsphere.
     */
    _buildHyperbolicCoolingTowers(specs) {
        // Perfil hiperbólico LatheGeometry (14 segmentos)
        const lathePts = [];
        for (let i = 0; i <= 10; i++) {
            const t = i / 10;
            const py = t * 36;
            const rad = 6.2 + Math.pow((t - 0.62) * 1.65, 2) * 7.8;
            lathePts.push(new THREE.Vector2(rad, py));
        }
        const towerGeo = new THREE.LatheGeometry(lathePts, 20);

        for (const sp of specs) {
            const g = new THREE.Group();
            g.position.set(sp.x, sp.y, sp.z);
            g.scale.setScalar(sp.scale);

            const body = new THREE.Mesh(towerGeo, this.materials.get("concrete"));
            body.castShadow = true;
            body.receiveShadow = true;
            g.add(body);

            const redBand = new THREE.Mesh(
                new THREE.CylinderGeometry(7.2, 6.7, 3.2, 20),
                this.materials.get("christmasRed")
            );
            redBand.position.y = 32.5;
            g.add(redBand);

            const steamGlow = new THREE.Mesh(
                new THREE.CircleGeometry(6.8, 18),
                this.materials.get("lampGlow")
            );
            steamGlow.rotation.x = -Math.PI / 2;
            steamGlow.position.y = 34.5;
            g.add(steamGlow);

            // Tanque esférico Hortonsphere adyacente sobre 6 pilares
            const sphereMat = this.materials.get("stainless");
            const sphere = new THREE.Mesh(new THREE.SphereGeometry(5.2, 16, 12), sphereMat);
            sphere.position.set(13.5, 8.2, 0);
            sphere.castShadow = true;
            g.add(sphere);

            const legGeo = new THREE.CylinderGeometry(0.35, 0.45, 7.5, 6);
            for (let k = 0; k < 5; k++) {
                const a = (k / 5) * Math.PI * 2;
                const leg = new THREE.Mesh(legGeo, this.materials.get("darkSteel"));
                leg.position.set(13.5 + Math.cos(a) * 3.8, 3.75, Math.sin(a) * 3.8);
                g.add(leg);
            }

            this._coolingMouths.push(new THREE.Vector3(sp.x, sp.y + 35.5 * sp.scale, sp.z));
            this.group.add(g);
        }
    }

    _buildCoolingTowerSteam() {
        if (this._coolingMouths.length === 0) return;
        const per = 28;
        const total = this._coolingMouths.length * per;
        const pos = new Float32Array(total * 3);

        for (let c = 0; c < this._coolingMouths.length; c++) {
            const m = this._coolingMouths[c];
            for (let i = 0; i < per; i++) {
                const life = Math.random();
                const idx = c * per + i;
                pos[idx * 3] = m.x + (Math.random() - 0.5) * 4;
                pos[idx * 3 + 1] = m.y + life * 26;
                pos[idx * 3 + 2] = m.z + (Math.random() - 0.5) * 4;
                this._steamData.push({
                    src: m,
                    life,
                    speed: 0.14 + Math.random() * 0.08,
                    dx: (Math.random() - 0.5) * 6,
                    dz: (Math.random() - 0.5) * 6
                });
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
        const mat = new THREE.PointsMaterial({
            color: 0xf1f5f9,
            size: 7.5,
            transparent: true,
            opacity: 0.28,
            depthWrite: false
        });
        this._coolingSteam = new THREE.Points(geo, mat);
        this.group.add(this._coolingSteam);
    }

    /**
     * Globos de Nieve Geodésicos Gigantes protegiendo panetones dorados y árboles luminosos.
     */
    _buildGiantSnowGlobes(specs) {
        const glassMat = new THREE.MeshStandardMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.24,
            roughness: 0.08,
            metalness: 0.15,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const frameMat = this.materials.get("gold");

        for (const sp of specs) {
            const g = new THREE.Group();
            g.position.set(sp.x, sp.y, sp.z);
            const r = sp.radius;

            // Base de madera roja y dorada
            const plinth = new THREE.Mesh(
                new THREE.CylinderGeometry(r * 0.96, r * 1.05, 2.4, 28),
                this.materials.get("christmasRed")
            );
            plinth.position.y = 1.2;
            plinth.receiveShadow = true;
            g.add(plinth);

            const snowFloor = new THREE.Mesh(
                new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.4, 24),
                this.materials.get("snowCap")
            );
            snowFloor.position.y = 2.5;
            g.add(snowFloor);

            // Interior iluminado: Panetón Rey Dorado + 4 pinos dorados pequeños
            const heroCup = new THREE.Mesh(
                new THREE.CylinderGeometry(2.6, 2.2, 2.8, 16),
                frameMat
            );
            heroCup.position.y = 4.0;
            g.add(heroCup);

            const heroDome = new THREE.Mesh(
                new THREE.SphereGeometry(2.65, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
                this.materials.get("panettoneBaked")
            );
            heroDome.position.y = 5.3;
            g.add(heroDome);

            const miniTreeMat = this.materials.get("christmasGreen");
            for (let t = 0; t < 4; t++) {
                const a = (t / 4) * Math.PI * 2 + 0.4;
                const tree = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.6, 8), miniTreeMat);
                tree.position.set(Math.cos(a) * (r * 0.52), 4.8, Math.sin(a) * (r * 0.52));
                g.add(tree);
            }

            // Domo de vidrio geodésico y estructura dorada
            const domeGeo = new THREE.SphereGeometry(r * 0.9, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.56);
            const domeGlass = new THREE.Mesh(domeGeo, glassMat);
            domeGlass.position.y = 2.4;
            g.add(domeGlass);

            const domeWire = new THREE.Mesh(
                new THREE.IcosahedronGeometry(r * 0.91, 1),
                new THREE.MeshBasicMaterial({ color: 0xfef08a, wireframe: true, transparent: true, opacity: 0.45 })
            );
            domeWire.position.y = 2.4;
            g.add(domeWire);

            this.group.add(g);
        }
    }

    /**
     * Arcos Triunfales Industriales Navideños sobre las avenidas de acceso.
     */
    _buildTriumphalAvenueArches(specs) {
        const pillarMat = this.materials.get("brick");
        const gold = this.materials.get("gold");
        const red = this.materials.get("christmasRed");
        const glow = this.materials.get("lampGlow");

        for (const sp of specs) {
            const g = new THREE.Group();
            g.position.set(sp.x, sp.y, sp.z);
            g.rotation.y = sp.rotY;

            for (const sx of [-9.2, 9.2]) {
                const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 15, 2.6), pillarMat);
                tower.position.set(sx, 7.5, 0);
                tower.castShadow = true;
                g.add(tower);

                const cap = new THREE.Mesh(new THREE.ConeGeometry(2.1, 3.2, 4), red);
                cap.rotation.y = Math.PI / 4;
                cap.position.set(sx, 16.6, 0);
                g.add(cap);
            }

            const header = new THREE.Mesh(new THREE.BoxGeometry(22.0, 3.2, 2.2), this.materials.get("darkSteel"));
            header.position.set(0, 13.6, 0);
            g.add(header);

            const trim = new THREE.Mesh(new THREE.BoxGeometry(22.4, 0.55, 2.4), gold);
            trim.position.set(0, 15.3, 0);
            g.add(trim);

            const crest = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), glow);
            crest.position.set(0, 17.6, 0);
            g.add(crest);
            this._nightLightObjects.push(crest);

            this.group.add(g);
        }
    }

    setSpeedMultiplier(mult) {
        this.speedMultiplier = Math.max(0.2, mult);
    }

    update(dt, elapsedTime, nightFactor) {
        const s = this.speedMultiplier ?? 1.0;
        const nightBlend = THREE.MathUtils.smoothstep(nightFactor, 0.18, 0.42);
        for (const light of this._nightLightObjects) light.visible = nightBlend > 0.02;
        if (this._ferrisWheel) {
            this._ferrisWheel.rotation.z += dt * 0.22 * s;
            for (const cab of this._ferrisCabins) {
                cab.rotation.z = -this._ferrisWheel.rotation.z;
            }
        }
        if (this._beaconTop) {
            this._beaconTop.rotation.y += dt * 0.65 * s;
        }
        for (const hand of this._clockHands) {
            hand.rotation.z = -elapsedTime * 0.35;
        }
        for (const m of this._emissiveMats) {
            m.emissiveIntensity = nightBlend * (1.1 + nightFactor * 1.6 + Math.sin(elapsedTime * 2.2) * 0.2);
        }
        if (this._coolingSteam) {
            const attr = this._coolingSteam.geometry.attributes.position;
            for (let i = 0; i < this._steamData.length; i++) {
                const d = this._steamData[i];
                d.life = (d.life + dt * d.speed) % 1;
                attr.setXYZ(
                    i,
                    d.src.x + d.dx * d.life,
                    d.src.y + d.life * 28,
                    d.src.z + d.dz * d.life
                );
            }
            attr.needsUpdate = true;
        }
    }
}
