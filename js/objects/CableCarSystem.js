import * as THREE from "three";

/**
 * Red de Teleféricos Multi-Tramo (POO):
 * Conecta estaciones de embarque y pilonas (torres) intermedias a distintas alturas,
 * evitando atravesar paredes o edificios, con pausas breves al llegar a cada estación.
 */
export class CableCarSystem {
    constructor(config, materialManager, terrainBuilder, collisionWorld = null, onBoardRequest = null) {
        this.config = config;
        this.materials = materialManager;
        this.terrain = terrainBuilder;
        this.collisionWorld = collisionWorld;
        this.onBoardRequest = onBoardRequest;

        this.group = new THREE.Group();
        this.group.name = "CableCarNetwork";

        this._pulleys = [];
        this._cabins = [];
        this._passengerCabins = [];
    }

    build() {
        for (const [key, lineSpec] of Object.entries(this.config.cableCars)) {
            const isCargo = key.toLowerCase().includes("cargo");
            this._buildLine(lineSpec, isCargo);
        }
        return this.group;
    }

    _buildLine(lineSpec, isCargo) {
        const nodes = lineSpec.nodes;
        const points = nodes.map((n) => new THREE.Vector3(n.x, n.cableY, n.z));

        // Calcular eje lateral perpendicular para el par de cables
        const overallDir = points[points.length - 1].clone().sub(points[0]).setY(0).normalize();
        const rightAxis = new THREE.Vector3().crossVectors(overallDir, new THREE.Vector3(0, 1, 0)).normalize();
        const horizYaw = Math.atan2(overallDir.x, overallDir.z);

        // Construir estaciones y pilonas en cada nodo
        for (const node of nodes) {
            if (node.type === "station") {
                this._buildStation(node, horizYaw, isCargo);
            } else {
                this._buildPylon(node, horizYaw);
            }
        }

        // Cables paralelos conectando nodo a nodo sin holguras
        const tracks = [];
        for (const offset of [-1.35, 1.35]) {
            const shiftedPts = points.map((p) => p.clone().addScaledVector(rightAxis, offset));
            for (let i = 0; i < shiftedPts.length - 1; i++) {
                const curve = new THREE.LineCurve3(shiftedPts[i], shiftedPts[i + 1]);
                const tube = new THREE.Mesh(
                    new THREE.TubeGeometry(curve, 4, 0.08, 6, false),
                    this.materials.get("darkSteel")
                );
                this.group.add(tube);
            }
            tracks.push(shiftedPts);
        }

        // Crear cabinas o góndolas de carga a lo largo de la ruta
        const count = lineSpec.cabinCount;
        for (let i = 0; i < count; i++) {
            const trackIdx = i % 2;
            const cabinMesh = isCargo
                ? this._createCargoGondola(lineSpec.cabinColor)
                : this._createPassengerCabin(lineSpec.cabinColor);

            this.group.add(cabinMesh);

            const cabinData = {
                mesh: cabinMesh,
                waypoints: tracks[trackIdx],
                progress: i / count,
                dir: trackIdx === 0 ? 1 : -1,
                speed: lineSpec.speed,
                yaw: horizYaw,
                pauseTimer: 0,
                lastStationIdx: -1,
                nodes
            };
            this._cabins.push(cabinData);
            if (!isCargo) {
                this._passengerCabins.push(cabinData);
            }
        }
    }

    _buildStation(node, yaw, isCargo) {
        const st = new THREE.Group();
        st.position.set(node.x, node.y, node.z);
        st.rotation.y = yaw;

        const deckTop = node.cableY - node.y;
        const baseH = Math.max(1.0, deckTop - 4.2);

        // Base o torre soporte si la estación está en altura
        const base = new THREE.Mesh(
            new THREE.BoxGeometry(8.2, baseH, 7.6),
            isCargo ? this.materials.get("steel") : this.materials.get("concrete")
        );
        base.position.y = baseH / 2;
        base.castShadow = true;
        base.receiveShadow = true;
        st.add(base);

        // Andén superior de embarque
        const platformY = baseH;
        const colGeo = new THREE.BoxGeometry(0.55, 4.8, 0.55);
        for (const sx of [-3.4, 3.4]) {
            for (const sz of [-2.8, 2.8]) {
                const col = new THREE.Mesh(colGeo, this.materials.get("darkSteel"));
                col.position.set(sx, platformY + 2.4, sz);
                col.castShadow = true;
                st.add(col);
            }
        }

        const roof = new THREE.Mesh(
            new THREE.BoxGeometry(9.2, 0.55, 8.2),
            this.materials.get(isCargo ? "gold" : "christmasRed")
        );
        roof.position.y = platformY + 5.0;
        roof.castShadow = true;
        st.add(roof);

        const roofSnow = new THREE.Mesh(
            new THREE.BoxGeometry(9.4, 0.4, 8.4),
            this.materials.get("snowCap")
        );
        roofSnow.position.y = platformY + 5.45;
        st.add(roofSnow);

        // Poleas motrices
        for (const sx of [-1.35, 1.35]) {
            const pulley = new THREE.Mesh(
                new THREE.TorusGeometry(0.9, 0.16, 8, 18),
                this.materials.get("gold")
            );
            pulley.position.set(sx, deckTop, 0);
            pulley.rotation.y = Math.PI / 2;
            st.add(pulley);
            this._pulleys.push(pulley);
        }

        this.group.add(st);

        if (!isCargo && this.collisionWorld && this.onBoardRequest) {
            this.collisionWorld.addInteractable(
                new THREE.Vector3(node.x, node.y + 1.5, node.z),
                6.5,
                "Estación Teleférico: Abordar cabina en ruta alpina",
                () => this.onBoardRequest(node)
            );
        }
    }

    getNearestPassengerCabin(worldPos) {
        let best = this._passengerCabins[0] || null;
        let bestDist = Infinity;
        for (const c of this._passengerCabins) {
            const d = c.mesh.position.distanceTo(worldPos);
            if (d < bestDist) {
                best = c;
                bestDist = d;
            }
        }
        return best;
    }

    /**
     * Pilona / torre intermedia anclada al terreno sosteniendo los cables.
     */
    _buildPylon(node, yaw) {
        const groundY = Math.min(node.y, this.terrain.getHeightAt(node.x, node.z) - 2);
        const height = Math.max(8, node.cableY - groundY);

        const pylon = new THREE.Group();
        pylon.position.set(node.x, groundY, node.z);
        pylon.rotation.y = yaw;

        // Mástil cónico en celosía sólida
        const mast = new THREE.Mesh(
            new THREE.CylinderGeometry(0.55, 1.35, height, 6),
            this.materials.get("steel")
        );
        mast.position.y = height / 2;
        mast.castShadow = true;
        pylon.add(mast);

        // Cruceta superior con rodillos guía
        const cross = new THREE.Mesh(
            new THREE.BoxGeometry(4.2, 0.55, 1.1),
            this.materials.get("darkSteel")
        );
        cross.position.y = height;
        pylon.add(cross);

        for (const sx of [-1.35, 1.35]) {
            const roller = new THREE.Mesh(
                new THREE.CylinderGeometry(0.32, 0.32, 0.5, 10),
                this.materials.get("gold")
            );
            roller.rotation.z = Math.PI / 2;
            roller.position.set(sx, height + 0.15, 0);
            pylon.add(roller);
            this._pulleys.push(roller);
        }

        this.group.add(pylon);
    }

    _createPassengerCabin(colorKey) {
        const g = new THREE.Group();

        const hanger = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 1.9, 8),
            this.materials.get("darkSteel")
        );
        hanger.position.y = -0.95;
        g.add(hanger);

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(2.2, 2.1, 3.0),
            this.materials.get(colorKey)
        );
        body.position.y = -2.85;
        body.castShadow = true;
        g.add(body);

        const cap = new THREE.Mesh(
            new THREE.BoxGeometry(2.4, 0.32, 3.2),
            this.materials.get("gold")
        );
        cap.position.y = -1.75;
        g.add(cap);

        const win = new THREE.Mesh(
            new THREE.BoxGeometry(2.26, 0.92, 2.2),
            this.materials.get("windowLit")
        );
        win.position.y = -2.6;
        g.add(win);

        return g;
    }

    _createCargoGondola(colorKey) {
        const g = new THREE.Group();

        const hanger = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 2.0, 8),
            this.materials.get("darkSteel")
        );
        hanger.position.y = -1.0;
        g.add(hanger);

        const cage = new THREE.Mesh(
            new THREE.BoxGeometry(2.3, 0.4, 2.8),
            this.materials.get(colorKey)
        );
        cage.position.y = -2.6;
        g.add(cage);

        // Cajas de panetones transportadas en altura (3 marcas reales)
        for (let bi = 0; bi < 2; bi++) {
            const dz = bi === 0 ? -0.65 : 0.65;
            const box = new THREE.Mesh(
                new THREE.BoxGeometry(1.1, 1.1, 1.1),
                this.materials.getPanettoneBox(bi)
            );
            box.position.set(0, -1.9, dz);
            box.castShadow = true;
            g.add(box);
        }

        return g;
    }

    _sampleMultiSegment(waypoints, t) {
        const segCount = waypoints.length - 1;
        const scaled = THREE.MathUtils.clamp(t, 0, 1) * segCount;
        const idx = Math.min(segCount - 1, Math.floor(scaled));
        const localT = scaled - idx;
        return waypoints[idx].clone().lerp(waypoints[idx + 1], localT);
    }

    update(dt, elapsedTime) {
        for (const pulley of this._pulleys) {
            pulley.rotation.x += dt * 1.6;
        }

        for (const item of this._cabins) {
            if (item.pauseTimer > 0) {
                item.pauseTimer -= dt;
                item.mesh.rotation.z = Math.sin(elapsedTime * 1.4) * 0.02;
                continue;
            }

            item.progress += dt * item.speed * item.dir;

            if (item.progress >= 1) {
                item.progress = 1;
                item.dir = -1;
                item.pauseTimer = 1.6;
            } else if (item.progress <= 0) {
                item.progress = 0;
                item.dir = 1;
                item.pauseTimer = 1.6;
            } else {
                // Breve parada si pasa justo por una estación intermedia
                const segCount = item.nodes.length - 1;
                for (let nIdx = 1; nIdx < item.nodes.length - 1; nIdx++) {
                    if (item.nodes[nIdx].type === "station") {
                        const targetT = nIdx / segCount;
                        if (Math.abs(item.progress - targetT) < 0.012 && item.lastStationIdx !== nIdx) {
                            item.progress = targetT;
                            item.pauseTimer = 1.4;
                            item.lastStationIdx = nIdx;
                            break;
                        } else if (Math.abs(item.progress - targetT) > 0.04 && item.lastStationIdx === nIdx) {
                            item.lastStationIdx = -1;
                        }
                    }
                }
            }

            item.mesh.position.copy(this._sampleMultiSegment(item.waypoints, item.progress));
            item.mesh.rotation.y = item.yaw;
            item.mesh.rotation.z = Math.sin(elapsedTime * 1.3 + item.progress * 5) * 0.04;
        }
    }
}
