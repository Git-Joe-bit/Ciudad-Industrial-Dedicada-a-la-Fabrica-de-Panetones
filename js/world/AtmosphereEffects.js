import * as THREE from "three";

/**
 * Efectos de partículas atmosféricas e industriales:
 * - Nevada cubriendo todas las mesetas del complejo
 * - Humo saliendo de las chimeneas de fábricas y cabañas alpinas
 */
export class AtmosphereEffects {
    constructor(config, textureFactory) {
        this.config = config;
        this.textures = textureFactory;

        this.group = new THREE.Group();
        this.group.name = "AtmosphereEffects";

        this.weatherIndex = 1;
        this.snowIntensity = THREE.MathUtils.clamp(config.atmosphere.snowIntensity ?? 1, 0, 1);
        this._snowParticles = null;
        this._snowVelocities = null;

        this._smokeSystem = null;
        this._smokeData = [];
        this._chimneySources = [];
        this._auroraRibbons = [];
    }

    build(chimneyWorldPositions) {
        this._chimneySources = chimneyWorldPositions;
        this._buildSnow();
        this._buildChimneySmoke();
        this._buildAuroraBorealis();
        return this.group;
    }

    _buildAuroraBorealis() {
        const specs = [
            { y: 245, z: -560, radius: 680, color: 0x34d399, opacity: 0.26, speed: 0.35 },
            { y: 275, z: -610, radius: 740, color: 0x38bdf8, opacity: 0.22, speed: -0.28 }
        ];

        for (const sp of specs) {
            const pts = [];
            for (let i = 0; i <= 24; i++) {
                const a = THREE.MathUtils.lerp(-Math.PI * 0.42, Math.PI * 0.42, i / 24);
                pts.push(new THREE.Vector3(
                    Math.sin(a) * sp.radius,
                    sp.y + Math.sin(i * 0.65) * 28,
                    sp.z + Math.cos(a) * 140
                ));
            }
            const curve = new THREE.CatmullRomCurve3(pts);
            const geo = new THREE.TubeGeometry(curve, 64, 24, 6, false);
            geo.scale(1, 2.2, 0.25);

            const mat = new THREE.MeshBasicMaterial({
                color: sp.color,
                transparent: true,
                opacity: sp.opacity,
                blending: THREE.AdditiveBlending,
                depthWrite: false,
                side: THREE.DoubleSide
            });
            const mesh = new THREE.Mesh(geo, mat);
            this.group.add(mesh);
            this._auroraRibbons.push({ mesh, baseY: sp.y, speed: sp.speed });
        }
    }

    getCurrentWeather() {
        return this.config.atmosphere.weatherPresets[this.weatherIndex];
    }

    cycleWeather() {
        this.weatherIndex = (this.weatherIndex + 1) % this.config.atmosphere.weatherPresets.length;
        return this.getCurrentWeather();
    }

    toggleSnow() {
        this.config.atmosphere.snowEnabled = !this.config.atmosphere.snowEnabled;
        if (this._snowParticles) this._snowParticles.visible = this.config.atmosphere.snowEnabled;
        return this.config.atmosphere.snowEnabled;
    }

    setSnowIntensity(value) {
        this.snowIntensity = THREE.MathUtils.clamp(Number(value) || 0, 0, 1);
        return this.snowIntensity;
    }

    _buildSnow() {
        const count = this.config.atmosphere.snowCount;
        const positions = new Float32Array(count * 3);
        this._snowVelocities = new Float32Array(count);

        for (let i = 0; i < count; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 900;
            positions[i * 3 + 1] = 28 + Math.random() * 120;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 900;
            this._snowVelocities[i] = 0.7 + Math.random() * 0.75;
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            map: this.textures.createSoftParticleTexture(),
            color: 0xffffff,
            size: 1.05,
            transparent: true,
            opacity: 0.85,
            depthWrite: false
        });

        this._snowParticles = new THREE.Points(geo, mat);
        this._snowParticles.name = "SnowfallParticles";
        this.group.add(this._snowParticles);
    }

    _buildChimneySmoke() {
        if (this._chimneySources.length === 0) return;

        const perChimney = 32;
        const total = this._chimneySources.length * perChimney;
        const positions = new Float32Array(total * 3);

        for (let c = 0; c < this._chimneySources.length; c++) {
            const src = this._chimneySources[c];
            for (let i = 0; i < perChimney; i++) {
                const idx = c * perChimney + i;
                const life = Math.random();
                positions[idx * 3] = src.x + (Math.random() - 0.5) * 1.1;
                positions[idx * 3 + 1] = src.y + life * 20;
                positions[idx * 3 + 2] = src.z + (Math.random() - 0.5) * 1.1;

                this._smokeData.push({
                    source: src,
                    life,
                    speed: 0.16 + Math.random() * 0.08,
                    driftX: (Math.random() - 0.3) * 2.1,
                    driftZ: (Math.random() - 0.5) * 1.5
                });
            }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            map: this.textures.createSoftParticleTexture(),
            color: 0xe2e8f0,
            size: 4.4,
            transparent: true,
            opacity: 0.32,
            depthWrite: false
        });

        this._smokeSystem = new THREE.Points(geo, mat);
        this._smokeSystem.name = "ChimneySmoke";
        this.group.add(this._smokeSystem);
    }

    update(dt, elapsedTime) {
        const weather = this.getCurrentWeather();

        if (this._snowParticles) {
            this._snowParticles.visible = this.config.atmosphere.snowEnabled;
            if (this.config.atmosphere.snowEnabled) {
                const attr = this._snowParticles.geometry.attributes.position;
                const total = attr.count;
                const activeCount = Math.floor(total * weather.activeRatio * this.snowIntensity);
                this._snowParticles.geometry.setDrawRange(0, activeCount);

                for (let i = 0; i < activeCount; i++) {
                    let x = attr.getX(i);
                    let y = attr.getY(i);
                    let z = attr.getZ(i);

                    const v = this._snowVelocities[i];
                    y -= weather.speed * v * dt;
                    x += (weather.windX + Math.sin(elapsedTime * 1.2 + i) * 1.4) * dt;
                    z += Math.cos(elapsedTime * 0.9 + i * 0.5) * 0.9 * dt;

                    if (y < 24) {
                        y = 134 + Math.random() * 14;
                        x = (Math.random() - 0.5) * 900;
                        z = (Math.random() - 0.5) * 900;
                    }
                    if (x > 450) x -= 900;
                    if (x < -450) x += 900;

                    attr.setXYZ(i, x, y, z);
                }
                attr.needsUpdate = true;
            }
        }

        if (this._smokeSystem) {
            const attr = this._smokeSystem.geometry.attributes.position;
            for (let i = 0; i < this._smokeData.length; i++) {
                const d = this._smokeData[i];
                d.life = (d.life + dt * d.speed) % 1;
                const height = d.life * 24;
                const windOffset = d.life * d.life * weather.windX * 1.4;
                attr.setXYZ(
                    i,
                    d.source.x + d.driftX * d.life + windOffset,
                    d.source.y + height,
                    d.source.z + d.driftZ * d.life
                );
            }
            attr.needsUpdate = true;
        }
        if (this._auroraRibbons.length > 0) {
            for (const ar of this._auroraRibbons) {
                ar.mesh.position.y = Math.sin(elapsedTime * ar.speed) * 14;
                ar.mesh.rotation.y = Math.sin(elapsedTime * 0.08) * 0.08;
            }
        }
    }
}
