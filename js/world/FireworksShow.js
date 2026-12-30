import * as THREE from "three";

/**
 * Espectáculo de Fuegos Artificiales Navideños sobre los valles y cumbres (POO).
 * Se dispara automáticamente durante la noche alpina o manualmente desde el HUD / Mirador.
 */
export class FireworksShow {
    constructor(textureFactory) {
        this.textures = textureFactory;
        this.group = new THREE.Group();
        this.group.name = "FireworksShow";

        this.enabled = true;
        this._bursts = [];
        this._autoTimer = 1.5;

        this._launchZones = [
            new THREE.Vector3(-45, 36, 95),
            new THREE.Vector3(45, 42, 65),
            new THREE.Vector3(-85, 38, -25),
            new THREE.Vector3(25, 44, -75),
            new THREE.Vector3(-295, 92, -385), // Sobre Ciudadela Titán
            new THREE.Vector3(305, 58, 72)     // Sobre Gran Noria
        ];
        this.onBurstSound = null;
    }

    launchRandomBurst() {
        const base = this._launchZones[Math.floor(Math.random() * this._launchZones.length)];
        const center = new THREE.Vector3(
            base.x + (Math.random() - 0.5) * 35,
            base.y + 38 + Math.random() * 28,
            base.z + (Math.random() - 0.5) * 35
        );
        this._spawnBurstAt(center);
    }

    launchHeroSalvo() {
        this._spawnBurstAt(new THREE.Vector3(-295, 132, -385));
        this._spawnBurstAt(new THREE.Vector3(24, 92, 24));
        this._spawnBurstAt(new THREE.Vector3(305, 108, 72));
    }

    _spawnBurstAt(center) {
        this.onBurstSound?.();

        const palette = [0xfef08a, 0xf87171, 0x38bdf8, 0x4ade80, 0xc084fc];
        const color = new THREE.Color(palette[Math.floor(Math.random() * palette.length)]);

        const count = 64;
        const positions = new Float32Array(count * 3);
        const velocities = [];

        for (let i = 0; i < count; i++) {
            positions[i * 3] = center.x;
            positions[i * 3 + 1] = center.y;
            positions[i * 3 + 2] = center.z;

            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const speed = 10 + Math.random() * 14;
            velocities.push(new THREE.Vector3(
                Math.sin(phi) * Math.cos(theta) * speed,
                Math.cos(phi) * speed,
                Math.sin(phi) * Math.sin(theta) * speed
            ));
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            map: this.textures.createSoftParticleTexture(),
            color,
            size: 2.6,
            transparent: true,
            opacity: 1,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });

        const points = new THREE.Points(geo, mat);
        this.group.add(points);

        this._bursts.push({
            points,
            geo,
            mat,
            velocities,
            life: 0,
            maxLife: 1.8 + Math.random() * 0.6
        });
    }

    update(dt, nightFactor) {
        if (this.enabled && nightFactor > 0.52) {
            this._autoTimer -= dt;
            if (this._autoTimer <= 0) {
                this.launchRandomBurst();
                this._autoTimer = 1.2 + Math.random() * 1.8;
            }
        }

        for (let b = this._bursts.length - 1; b >= 0; b--) {
            const burst = this._bursts[b];
            burst.life += dt;
            const t = burst.life / burst.maxLife;

            if (t >= 1) {
                this.group.remove(burst.points);
                burst.geo.dispose();
                burst.mat.dispose();
                this._bursts.splice(b, 1);
                continue;
            }

            const attr = burst.geo.attributes.position;
            for (let i = 0; i < burst.velocities.length; i++) {
                const v = burst.velocities[i];
                v.y -= 9.5 * dt;
                v.multiplyScalar(1 - 0.85 * dt);

                attr.setXYZ(
                    i,
                    attr.getX(i) + v.x * dt,
                    attr.getY(i) + v.y * dt,
                    attr.getZ(i) + v.z * dt
                );
            }
            attr.needsUpdate = true;
            burst.mat.opacity = 1 - t * t;
        }
    }
}
