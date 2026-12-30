import * as THREE from "three";

/**
 * Camión de carga realista compuesto por cabina, ruedas giratorias, faros nocturnos
 * y remolque refrigerado. Recorre las carreteras de montaña entrando y saliendo de la niebla.
 */
class CargoTruck {
    constructor(routePoints, options, materialManager) {
        this.materials = materialManager;
        this.points = routePoints.map((p) => new THREE.Vector3(p.x, p.y, p.z));
        this.speed = options.speed ?? 9.5;
        this.mode = options.mode ?? "outgoing"; // "outgoing" | "incoming"
        this.progress = options.initialProgress ?? 0;
        this.pauseTimer = 0;

        this.curve = new THREE.CatmullRomCurve3(this.points, false, "catmullrom", 0.25);
        this.totalLength = this.curve.getLength();

        this.root = new THREE.Group();
        this.root.name = `CargoTruck_${this.mode}`;

        this._wheels = [];
        this._headlightMat = new THREE.MeshStandardMaterial({
            color: 0xfffbeb,
            emissive: new THREE.Color(0xfef08a),
            emissiveIntensity: 1.8
        });
        this._taillightMat = new THREE.MeshStandardMaterial({
            color: 0xff2222,
            emissive: new THREE.Color(0xdc2626),
            emissiveIntensity: 1.6
        });

        this._buildMesh(options.cabColor ?? 0xb91c1c);
    }

    _buildMesh(cabColor) {
        const cabMat = new THREE.MeshStandardMaterial({ color: cabColor, roughness: 0.42, metalness: 0.35 });
        const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.7 });
        const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

        // Chasis longitudinal
        const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.35, 8.6), this.materials.get("darkSteel"));
        chassis.position.set(0, 0.72, 0);
        chassis.castShadow = true;
        this.root.add(chassis);

        // Cabina delantera (hacia +Z)
        const cab = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.25, 2.2), cabMat);
        cab.position.set(0, 1.95, 3.0);
        cab.castShadow = true;
        this.root.add(cab);

        const nose = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.35, 1.15), cabMat);
        nose.position.set(0, 1.48, 4.4);
        nose.castShadow = true;
        this.root.add(nose);

        // Parabrisas y parrilla
        const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.85, 0.1), glassMat);
        windshield.position.set(0, 2.38, 4.12);
        this.root.add(windshield);

        const grille = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 0.08), this.materials.get("stainless"));
        grille.position.set(0, 1.4, 4.98);
        this.root.add(grille);

        // Faros delanteros
        for (const sx of [-0.78, 0.78]) {
            const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.1), this._headlightMat);
            hl.position.set(sx, 1.15, 4.98);
            this.root.add(hl);
        }

        // Haces de luz volumétricos nocturnos (costo cero en shader de luces)
        this._beamGroup = null;
        if (this.mode === "outgoing" || this.mode === "incoming") {
            const beamMat = new THREE.MeshBasicMaterial({
                color: 0xfef3c7,
                transparent: true,
                opacity: 0.16,
                blending: THREE.AdditiveBlending,
                depthWrite: false
            });
            const coneGeo = new THREE.ConeGeometry(2.6, 16, 10, 1, true);
            coneGeo.rotateX(-Math.PI / 2);
            coneGeo.translate(0, 0, 8);

            const bg = new THREE.Group();
            for (const sx of [-0.78, 0.78]) {
                const cone = new THREE.Mesh(coneGeo, beamMat);
                cone.position.set(sx, 1.15, 5.0);
                cone.rotation.x = 0.08;
                bg.add(cone);
            }
            this.root.add(bg);
            this._beamGroup = bg;
        }

        // Remolque frigorífico Panetón Alpino
        const trailer = new THREE.Mesh(
            new THREE.BoxGeometry(2.4, 2.85, 6.2),
            this.materials.get("truckTrailer")
        );
        trailer.position.set(0, 2.32, -1.35);
        trailer.castShadow = true;
        trailer.receiveShadow = true;
        this.root.add(trailer);

        // Capa sutil de nieve sobre el techo del remolque
        const snowTop = new THREE.Mesh(
            new THREE.BoxGeometry(2.3, 0.16, 6.05),
            this.materials.get("snowCap")
        );
        snowTop.position.set(0, 3.82, -1.35);
        this.root.add(snowTop);

        // Luces traseras rojas
        for (const sx of [-0.88, 0.88]) {
            const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.08), this._taillightMat);
            tl.position.set(sx, 1.1, -4.46);
            this.root.add(tl);
        }

        // 6 ruedas giratorias (3 ejes)
        const wheelGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.38, 14);
        wheelGeo.rotateZ(Math.PI / 2);
        const rimGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.41, 8);
        rimGeo.rotateZ(Math.PI / 2);

        for (const wz of [3.5, -0.4, -3.1]) {
            for (const wx of [-1.05, 1.05]) {
                const wheelGroup = new THREE.Group();
                wheelGroup.position.set(wx, 0.55, wz);
                wheelGroup.add(new THREE.Mesh(wheelGeo, tireMat));
                wheelGroup.add(new THREE.Mesh(rimGeo, this.materials.get("stainless")));
                this.root.add(wheelGroup);
                this._wheels.push(wheelGroup);
            }
        }
    }

    update(dt, nightFactor) {
        this._headlightMat.emissiveIntensity = 0.6 + nightFactor * 2.2;
        this._taillightMat.emissiveIntensity = 0.6 + nightFactor * 1.6;
        if (this._beamGroup) {
            this._beamGroup.visible = this.root.visible && nightFactor > 0.25;
        }

        if (this.pauseTimer > 0) {
            this.pauseTimer -= dt;
            return;
        }

        const deltaProgress = (this.speed * dt) / Math.max(1, this.totalLength);
        this.progress += deltaProgress;

        if (this.progress >= 1) {
            this.progress = 0;
            // Pausa simulando carga/descarga en muelle o esperando siguiente envío
            this.pauseTimer = 1.8;
        }

        const pos = this.curve.getPointAt(this.progress);
        const ahead = this.curve.getPointAt(Math.min(1, this.progress + 0.015));
        this.root.position.copy(pos);

        if (ahead.distanceToSquared(pos) > 0.0001) {
            this.root.lookAt(ahead);
        }

        // Girar ruedas
        const wheelSpin = (this.speed * dt) / 0.55;
        for (const w of this._wheels) {
            w.rotation.x += wheelSpin;
        }

        // Visibilidad oculta dentro de garajes/túneles extremos y en el mar de niebla
        const fogVis = THREE.MathUtils.smoothstep(pos.y, -9, 12);
        const portalMargin = Math.min(this.progress, 1 - this.progress);
        const insideBayVis = THREE.MathUtils.smoothstep(portalMargin, 0.008, 0.042);
        const combinedVis = Math.min(fogVis, insideBayVis);

        this.root.visible = combinedVis > 0.04 && this.pauseTimer <= 0.1;
        this.root.scale.setScalar(0.55 + 0.45 * combinedVis);
    }
}

/**
 * Gestor de tráfico realista de camiones con portales/túneles y naves de despacho
 * para ocultar la aparición y desaparición de los vehículos.
 */
export class TruckTrafficManager {
    constructor(config, materialManager) {
        this.config = config;
        this.materials = materialManager;

        this.group = new THREE.Group();
        this.group.name = "TruckTraffic";
        this.trucks = [];
    }

    build() {
        this._buildConcealedPortals();

        const colors = [0xb91c1c, 0x15803d, 0x1d4ed8, 0xd97706];
        let idx = 0;

        // Camiones cargados saliendo desde naves/garajes hacia la ciudad
        for (const route of this.config.trucks.outgoingRoutes) {
            for (const offset of [0.05, 0.55]) {
                const truck = new CargoTruck(
                    route,
                    {
                        speed: 10.5 + (idx % 2) * 1.8,
                        mode: offset < 0.2 ? "outgoing" : "normal",
                        initialProgress: offset,
                        cabColor: colors[idx % colors.length]
                    },
                    this.materials
                );
                this.trucks.push(truck);
                this.group.add(truck.root);
                idx++;
            }
        }

        // Camiones entrando desde túneles hacia los muelles de carga
        for (const route of this.config.trucks.incomingRoutes) {
            for (const offset of [0.15, 0.65]) {
                const truck = new CargoTruck(
                    route,
                    {
                        speed: 9.8,
                        mode: "incoming",
                        initialProgress: offset,
                        cabColor: colors[idx % colors.length]
                    },
                    this.materials
                );
                this.trucks.push(truck);
                this.group.add(truck.root);
                idx++;
            }
        }

        return this.group;
    }

    _buildConcealedPortals() {
        const portals = this.config.trucks.portals || [];
        const darkVoidMat = new THREE.MeshBasicMaterial({ color: 0x030712 });
        const beaconRed = new THREE.MeshStandardMaterial({
            color: 0xfef08a,
            emissive: new THREE.Color(0xf59e0b),
            emissiveIntensity: 1.8
        });

        for (const pt of portals) {
            const g = new THREE.Group();
            g.position.set(pt.x, pt.y, pt.z);
            g.rotation.y = pt.yaw ?? 0;

            const isTunnel = pt.kind === "tunnel";
            const shellMat = this.materials.get(isTunnel ? "concrete" : "brick");
            const roofMat = this.materials.get(isTunnel ? "rock" : "darkSteel");

            // Túnel / Nave cerrada con cámara interior oscura para ocultar spawns
            const w = 10.5;
            const h = 6.8;
            const d = 16.0;

            for (const sx of [-w / 2 + 0.6, w / 2 - 0.6]) {
                const wall = new THREE.Mesh(new THREE.BoxGeometry(1.2, h, d), shellMat);
                wall.position.set(sx, h / 2, 0);
                wall.castShadow = true;
                g.add(wall);
            }
            const roof = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 1.3, d + 1.0), roofMat);
            roof.position.set(0, h + 0.5, 0);
            roof.castShadow = true;
            g.add(roof);

            const snow = new THREE.Mesh(new THREE.BoxGeometry(w + 1.4, 0.45, d + 1.4), this.materials.get("snowCap"));
            snow.position.set(0, h + 1.35, 0);
            g.add(snow);

            // Fondo negro interior + boca frontal/trasera con dintel festivo
            const innerCore = new THREE.Mesh(new THREE.BoxGeometry(w - 2.2, h - 0.8, 4.0), darkVoidMat);
            innerCore.position.set(0, (h - 0.8) / 2, 0);
            g.add(innerCore);

            for (const sz of [-d / 2 + 0.4, d / 2 - 0.4]) {
                const beam = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 1.1, 0.8), this.materials.get("christmasRed"));
                beam.position.set(0, h - 0.4, sz);
                g.add(beam);

                for (const sx of [-w / 2 + 1.1, w / 2 - 1.1]) {
                    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), beaconRed);
                    lamp.position.set(sx, h - 0.4, sz + (sz > 0 ? 0.5 : -0.5));
                    g.add(lamp);
                }
            }

            this.group.add(g);
        }
    }

    update(dt, nightFactor) {
        for (const t of this.trucks) {
            t.update(dt, nightFactor);
        }
    }
}
