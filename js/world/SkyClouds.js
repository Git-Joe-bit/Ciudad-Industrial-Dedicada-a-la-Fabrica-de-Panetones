import * as THREE from "three";

/**
 * Nubes estilizadas multicapa flotando en el cielo alto sobre el terreno extendido.
 * Usan varios lóbulos suavemente traslúcidos para integrarse con la atmósfera alpina.
 */
export class SkyClouds {
    constructor() {
        this.group = new THREE.Group();
        this.group.name = "SkyClouds";
        this._clouds = [];
        this._cloudMat = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.96,
            metalness: 0.0,
            transparent: true,
            opacity: 0.68,
            depthWrite: false
        });
    }

    build() {
        const puffGeo = new THREE.IcosahedronGeometry(1, 2);
        const cloudSpecs = [
            { x: -160, y: 128, z: -110, s: 15, speed: 1.6 },
            { x: 45, y: 138, z: -195, s: 19, speed: 1.2 },
            { x: 210, y: 124, z: -35, s: 14, speed: 1.9 },
            { x: -95, y: 134, z: 155, s: 17, speed: 1.4 },
            { x: 145, y: 142, z: 135, s: 16, speed: 1.5 },
            { x: -245, y: 120, z: 30, s: 13, speed: 1.7 },
            { x: -320, y: 136, z: -240, s: 20, speed: 1.3 },
            { x: 310, y: 132, z: -240, s: 18, speed: 1.5 },
            { x: 0, y: 146, z: 290, s: 21, speed: 1.1 },
            { x: -420, y: 144, z: 160, s: 22, speed: 1.4 },
            { x: 420, y: 140, z: 180, s: 20, speed: 1.6 },
            { x: 360, y: 150, z: -360, s: 24, speed: 1.2 },
            { x: -380, y: 148, z: -380, s: 22, speed: 1.3 },
            { x: 40, y: 152, z: -420, s: 25, speed: 1.0 }
        ];

        for (let idx = 0; idx < cloudSpecs.length; idx++) {
            const spec = cloudSpecs[idx];
            const cluster = new THREE.Group();
            cluster.position.set(spec.x, spec.y, spec.z);

            const puffs = [
                { ox: 0, oy: 0, oz: 0, sx: 1.65, sy: 0.56, sz: 1.15 },
                { ox: -1.15, oy: -0.1, oz: 0.25, sx: 1.15, sy: 0.48, sz: 0.95 },
                { ox: 1.2, oy: -0.08, oz: -0.2, sx: 1.2, sy: 0.5, sz: 1.0 },
                { ox: 0.25, oy: 0.28, oz: 0.15, sx: 1.0, sy: 0.52, sz: 0.85 },
                { ox: -0.45, oy: 0.22, oz: -0.25, sx: 0.9, sy: 0.46, sz: 0.8 }
            ];

            for (const p of puffs) {
                const mesh = new THREE.Mesh(puffGeo, this._cloudMat);
                mesh.position.set(p.ox * spec.s, p.oy * spec.s, p.oz * spec.s);
                mesh.scale.set(p.sx * spec.s, p.sy * spec.s, p.sz * spec.s);
                cluster.add(mesh);
            }

            this.group.add(cluster);
            this._clouds.push({
                mesh: cluster,
                speed: spec.speed,
                baseY: spec.y,
                phase: idx * 1.3
            });
        }

        return this.group;
    }

    update(dt, nightFactor, skyHorizonColor) {
        const dayTint = new THREE.Color(0xffffff);
        const nightTint = new THREE.Color(0x334155);
        const target = dayTint.lerp(nightTint, nightFactor * 0.78);
        if (skyHorizonColor) {
            target.lerp(skyHorizonColor, 0.22);
        }
        this._cloudMat.color.copy(target);

        const nowSec = performance.now() * 0.0004;
        for (const c of this._clouds) {
            c.mesh.position.x += c.speed * dt;
            c.mesh.position.y = c.baseY + Math.sin(nowSec + c.phase) * 1.2;
            if (c.mesh.position.x > 640) {
                c.mesh.position.x = -640;
            }
        }
    }
}
