import * as THREE from "three";

/**
 * Construye el archipiélago de múltiples mesetas alpinas a distintas alturas,
 * cañones rocosos intermedios, cordillera periférica, mar congelado con icebergs
 * y capas de mar de niebla envolviendo el abismo inferior.
 */
export class TerrainBuilder {
    constructor(config, materialManager, textureFactory) {
        this.config = config;
        this.materials = materialManager;
        this.textures = textureFactory;

        this.group = new THREE.Group();
        this.group.name = "AlpineTerrainGroup";

        this.fogLayers = [];
        this.fogDensityFactor = config.atmosphere.fogDensityFactor;
        this._meshHeights = null;
        this._gridSegs = 0;
        this._halfSize = config.terrain.size * 0.5;
        this._cellSize = config.terrain.size / config.terrain.segments;
    }

    _hash2D(x, z) {
        const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
        return s - Math.floor(s);
    }

    _valueNoise(x, z) {
        const ix = Math.floor(x);
        const iz = Math.floor(z);
        const fx = x - ix;
        const fz = z - iz;

        const ux = fx * fx * (3 - 2 * fx);
        const uz = fz * fz * (3 - 2 * fz);

        const a = this._hash2D(ix, iz);
        const b = this._hash2D(ix + 1, iz);
        const c = this._hash2D(ix, iz + 1);
        const d = this._hash2D(ix + 1, iz + 1);

        return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
    }

    _fbm(x, z, octaves = 4) {
        let value = 0;
        let amp = 0.5;
        let freq = 1;
        for (let i = 0; i < octaves; i++) {
            value += amp * this._valueNoise(x * freq, z * freq);
            freq *= 2.05;
            amp *= 0.5;
        }
        return value;
    }

    _closestPlateauInfo(x, z) {
        let best = null;
        let bestScore = Infinity;
        for (const p of this.config.terrain.plateaus) {
            const d = Math.hypot(x - p.x, z - p.z);
            const norm = d / Math.max(1, p.slopeRadius);
            if (norm < bestScore) {
                bestScore = norm;
                best = { plateau: p, dist: d, norm };
            }
        }
        return best;
    }

    getHeightAt(x, z) {
        const t = this.config.terrain;
        let maxPlateauH = t.frozenSeaY - 3;
        let insideAnyPlateau = false;

        for (const p of t.plateaus) {
            const d = Math.hypot(x - p.x, z - p.z);
            if (d <= p.radius) {
                maxPlateauH = Math.max(maxPlateauH, p.y);
                insideAnyPlateau = true;
            } else if (d < p.slopeRadius) {
                const frac = (d - p.radius) / (p.slopeRadius - p.radius);
                const smooth = frac * frac * (3 - 2 * frac);
                const base = THREE.MathUtils.lerp(p.y, t.frozenSeaY - 3, smooth);
                const cragScale = p.style === "high_citadel" ? 24 : (p.style === "glacier_crystal" ? 15 : 18);
                const crags = (this._fbm(x * 0.048, z * 0.048, 4) - 0.5) * cragScale * Math.sin(frac * Math.PI);
                maxPlateauH = Math.max(maxPlateauH, base + crags);
            }
        }

        // Picos montañosos interiores escarpados (nunca invaden las mesetas planas)
        if (!insideAnyPlateau && Array.isArray(t.interiorMountains)) {
            for (const m of t.interiorMountains) {
                const d = Math.hypot(x - m.x, z - m.z);
                if (d < m.radius * 1.45) {
                    const nd = d / (m.radius * 1.45);
                    const cone = Math.pow(1 - nd, 1.45);
                    const ridge = 1 - Math.abs(this._fbm(x * 0.036 + m.seed, z * 0.036 - m.seed, 3) - 0.5) * 1.85;
                    const peak = (t.frozenSeaY - 2) + (m.height - t.frozenSeaY) * cone * THREE.MathUtils.clamp(ridge, 0.52, 1.12);
                    maxPlateauH = Math.max(maxPlateauH, peak);
                }
            }
        }

        const rCenter = Math.hypot(x, z);
        if (rCenter > t.mountainRingInner) {
            const ringP = Math.min(1, (rCenter - t.mountainRingInner) / (t.mountainRingOuter - t.mountainRingInner));
            const envelope = Math.sin(ringP * Math.PI * 0.88);
            const n1 = this._fbm(x * 0.014, z * 0.014, 4);
            const ridge = 1 - Math.abs(this._fbm(x * 0.028 + 9.1, z * 0.028 - 4.3, 3) - 0.5) * 2;
            const peakH = (t.frozenSeaY - 4) + (n1 * 135 + ridge * 125) * envelope;
            return Math.max(maxPlateauH, peakH);
        }

        return maxPlateauH;
    }

    build() {
        this._buildMountainMesh();
        this._buildFrozenSeaAndIcebergs();
        this._buildSeaOfFog();
        return this.group;
    }

    _buildMountainMesh() {
        const t = this.config.terrain;
        const geo = new THREE.PlaneGeometry(t.size, t.size, t.segments, t.segments);
        geo.rotateX(-Math.PI / 2);

        const pos = geo.attributes.position;
        const colors = new Float32Array(pos.count * 3);
        const segs = t.segments;
        this._gridSegs = segs;
        this._halfSize = t.size * 0.5;
        this._cellSize = t.size / segs;
        this._meshHeights = new Float32Array(pos.count);

        for (let i = 0; i < pos.count; i++) {
            const h = this.getHeightAt(pos.getX(i), pos.getZ(i));
            pos.setY(i, h);
            this._meshHeights[i] = h;
        }

        geo.computeVertexNormals();
        const normals = geo.attributes.normal;

        const snowCol = new THREE.Color(this.config.palette.snow);
        const rockCol = new THREE.Color(this.config.palette.rock);
        const darkRockCol = new THREE.Color(this.config.palette.rockDark);
        const iceTint = new THREE.Color(0x7dd3fc);
        const foundryTint = new THREE.Color(0x1f242d);
        const goldTint = new THREE.Color(0x92704a);
        const forestTint = new THREE.Color(0x2c4d3e);
        const citadelSnow = new THREE.Color(0xf8fafc);
        const tmp = new THREE.Color();

        for (let i = 0; i < pos.count; i++) {
            const px = pos.getX(i);
            const y = pos.getY(i);
            const pz = pos.getZ(i);
            const ny = normals.getY(i);

            const slopeSnow = THREE.MathUtils.smoothstep(ny, 0.55, 0.82);
            const highAlt = THREE.MathUtils.smoothstep(y, 8, 42);
            const snowAmount = slopeSnow * (0.25 + 0.75 * highAlt);

            tmp.copy(darkRockCol).lerp(rockCol, THREE.MathUtils.smoothstep(y, -24, 34));

            const info = this._closestPlateauInfo(px, pz);
            if (info && info.norm < 1.15) {
                const st = info.plateau.style;
                if (st === "glacier_crystal") tmp.lerp(iceTint, 0.45 * (1 - slopeSnow * 0.5));
                else if (st === "industrial_foundry") tmp.lerp(foundryTint, 0.48);
                else if (st === "royal_gold") tmp.lerp(goldTint, 0.34);
                else if (st === "forest_ridge") tmp.lerp(forestTint, 0.38);
                else if (st === "high_citadel") tmp.lerp(citadelSnow, snowAmount * 0.45);
            }

            tmp.lerp(snowCol, snowAmount);

            if (y < t.frozenSeaY + 3) {
                tmp.lerp(iceTint, 0.38);
            }

            colors[i * 3] = tmp.r;
            colors[i * 3 + 1] = tmp.g;
            colors[i * 3 + 2] = tmp.b;
        }

        geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

        const mesh = new THREE.Mesh(geo, this.materials.get("terrain"));
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        mesh.name = "MountainTerrain";
        this.group.add(mesh);
    }

    /**
     * Devuelve la altura exacta interpolada sobre los triángulos del mesh `MountainTerrain`
     * para evitar objetos o árboles flotando sobre picos entre vértices.
     */
    getMeshHeightAt(x, z) {
        if (!this._meshHeights) return this.getHeightAt(x, z);
        const segs = this._gridSegs;
        const stride = segs + 1;
        const gx = THREE.MathUtils.clamp((x + this._halfSize) / this._cellSize, 0, segs - 0.0001);
        const gz = THREE.MathUtils.clamp((z + this._halfSize) / this._cellSize, 0, segs - 0.0001);
        const ix = Math.floor(gx);
        const iz = Math.floor(gz);
        const fx = gx - ix;
        const fz = gz - iz;

        // PlaneGeometry divide cada celda en triángulos (00, 01, 10) y (10, 01, 11)
        const h00 = this._meshHeights[iz * stride + ix];
        const h10 = this._meshHeights[iz * stride + (ix + 1)];
        const h01 = this._meshHeights[(iz + 1) * stride + ix];
        const h11 = this._meshHeights[(iz + 1) * stride + (ix + 1)];

        if (fx + fz <= 1) {
            return h00 + fx * (h10 - h00) + fz * (h01 - h00);
        }
        return h11 + (1 - fx) * (h01 - h11) + (1 - fz) * (h10 - h11);
    }

    getCellHeightVariance(x, z) {
        if (!this._meshHeights) return 0;
        const segs = this._gridSegs;
        const stride = segs + 1;
        const ix = Math.floor(THREE.MathUtils.clamp((x + this._halfSize) / this._cellSize, 0, segs - 1));
        const iz = Math.floor(THREE.MathUtils.clamp((z + this._halfSize) / this._cellSize, 0, segs - 1));
        const h00 = this._meshHeights[iz * stride + ix];
        const h10 = this._meshHeights[iz * stride + (ix + 1)];
        const h01 = this._meshHeights[(iz + 1) * stride + ix];
        const h11 = this._meshHeights[(iz + 1) * stride + (ix + 1)];
        return Math.max(h00, h10, h01, h11) - Math.min(h00, h10, h01, h11);
    }

    _buildFrozenSeaAndIcebergs() {
        const t = this.config.terrain;

        const seaGeo = new THREE.CircleGeometry(t.mountainRingInner + 60, 72);
        seaGeo.rotateX(-Math.PI / 2);
        const seaMesh = new THREE.Mesh(seaGeo, this.materials.get("frozenSea"));
        seaMesh.position.y = t.frozenSeaY;
        seaMesh.receiveShadow = false;
        seaMesh.name = "FrozenSea";
        this.group.add(seaMesh);

        const icebergGeo = new THREE.ConeGeometry(1, 1, 5);
        icebergGeo.translate(0, 0.5, 0);

        const count = t.icebergCount;
        const icebergs = new THREE.InstancedMesh(icebergGeo, this.materials.get("iceberg"), count);
        icebergs.receiveShadow = false;
        icebergs.castShadow = false;
        icebergs.name = "Icebergs";

        const dummy = new THREE.Object3D();
        const color = new THREE.Color();
        let placed = 0;

        for (let i = 0; i < count * 3 && placed < count; i++) {
            const angle = this._hash2D(i, 3) * Math.PI * 2;
            const dist = 70 + this._hash2D(i, 9) * (t.mountainRingInner - 75);
            const x = Math.cos(angle) * dist;
            const z = Math.sin(angle) * dist;

            if (this.getHeightAt(x, z) > t.frozenSeaY + 1) continue;

            const radius = 3.5 + this._hash2D(i, 17) * 9.5;
            const height = 8 + this._hash2D(i, 29) * 23;

            dummy.position.set(x, t.frozenSeaY - 1, z);
            dummy.rotation.set(
                (this._hash2D(i, 41) - 0.5) * 0.25,
                this._hash2D(i, 53) * Math.PI * 2,
                (this._hash2D(i, 61) - 0.5) * 0.25
            );
            dummy.scale.set(radius, height, radius * (0.7 + this._hash2D(i, 71) * 0.5));
            dummy.updateMatrix();
            icebergs.setMatrixAt(placed, dummy.matrix);

            color.setHex(placed % 3 === 0 ? 0xe0f2fe : 0x7dd3fc);
            icebergs.setColorAt(placed, color);
            placed++;
        }

        icebergs.count = placed;
        icebergs.instanceMatrix.needsUpdate = true;
        if (icebergs.instanceColor) icebergs.instanceColor.needsUpdate = true;
        this.group.add(icebergs);
    }

    _buildSeaOfFog() {
        const cloudTex = this.textures.createCloudLayerTexture();
        const layerSpecs = [
            { y: -12, size: 4650, baseOpacity: 0.78, speed: 0.003, repeat: 18 },
            { y: -2, size: 4520, baseOpacity: 0.72, speed: -0.0045, repeat: 20 },
            { y: 6, size: 4400, baseOpacity: 0.62, speed: 0.0035, repeat: 22 },
            { y: 14, size: 4280, baseOpacity: 0.44, speed: -0.0025, repeat: 24 }
        ];

        for (const spec of layerSpecs) {
            const tex = cloudTex.clone();
            tex.needsUpdate = true;
            tex.repeat.set(spec.repeat, spec.repeat);

            const geo = new THREE.PlaneGeometry(spec.size, spec.size);
            geo.rotateX(-Math.PI / 2);

            const mat = new THREE.MeshBasicMaterial({
                map: tex,
                color: 0xe2e8f0,
                transparent: true,
                opacity: spec.baseOpacity * this.fogDensityFactor,
                depthWrite: false,
                side: THREE.DoubleSide
            });

            const mesh = new THREE.Mesh(geo, mat);
            mesh.position.y = spec.y;
            mesh.name = `SeaOfFogLayer_${spec.y}`;
            this.group.add(mesh);

            this.fogLayers.push({
                mesh,
                material: mat,
                baseOpacity: spec.baseOpacity,
                speed: spec.speed
            });
        }
    }

    setFogDensity(factor) {
        this.fogDensityFactor = THREE.MathUtils.clamp(factor, 0, 1);
        for (const layer of this.fogLayers) {
            layer.material.opacity = layer.baseOpacity * this.fogDensityFactor;
            layer.mesh.visible = this.fogDensityFactor > 0.02;
        }
    }

    update(dt, nightFactor) {
        const dayCloud = new THREE.Color(0xf1f5f9);
        const nightCloud = new THREE.Color(0x334155);
        const tint = dayCloud.lerp(nightCloud, nightFactor * 0.75);

        for (const layer of this.fogLayers) {
            layer.mesh.rotation.y += dt * layer.speed;
            layer.material.color.copy(tint);
        }
    }
}
