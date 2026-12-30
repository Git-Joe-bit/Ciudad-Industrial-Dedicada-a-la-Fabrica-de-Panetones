import * as THREE from "three";

/**
 * Mini-misión turística interactiva (POO):
 * 6 Cajas Doradas Especiales de Panetón escondidas dentro de las fábricas y cabañas.
 * En Modo Turista se recogen pulsando [E] y al completarlas se lanzan fuegos artificiales.
 */
export class GoldenBoxMission {
    constructor(config, collisionWorld, onProgressChange, onComplete) {
        this.config = config;
        this.collisionWorld = collisionWorld;
        this.onProgressChange = onProgressChange;
        this.onComplete = onComplete;

        this.group = new THREE.Group();
        this.group.name = "GoldenBoxMission";
        this.items = [];
        this.collectedCount = 0;

        this._goldMat = new THREE.MeshStandardMaterial({
            color: 0xfacc15,
            emissive: new THREE.Color(0xf59e0b),
            emissiveIntensity: 1.5,
            roughness: 0.18,
            metalness: 0.85
        });
    }

    build() {
        const boxGeo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
        const ringGeo = new THREE.TorusGeometry(0.85, 0.06, 8, 20);

        for (const spec of this.config.goldenBoxes || []) {
            const holder = new THREE.Group();
            holder.position.set(spec.x, spec.y, spec.z);

            const cube = new THREE.Mesh(boxGeo, this._goldMat);
            cube.castShadow = true;
            holder.add(cube);

            const halo = new THREE.Mesh(ringGeo, this._goldMat);
            halo.rotation.x = Math.PI / 2;
            holder.add(halo);

            this.group.add(holder);

            const item = {
                id: spec.id,
                label: spec.label,
                pos: new THREE.Vector3(spec.x, spec.y, spec.z),
                baseY: spec.y,
                mesh: holder,
                collected: false
            };
            this.items.push(item);

            this.collisionWorld?.addInteractable(
                item.pos,
                3.6,
                `Recoger ${spec.label}`,
                () => {
                    if (item.collected) return null;
                    item.collected = true;
                    item.mesh.visible = false;
                    this.collectedCount++;
                    this.onProgressChange?.(this.collectedCount, this.items.length);

                    if (this.collectedCount >= this.items.length) {
                        this.onComplete?.();
                        return `🎉 ¡Misión completada! Encontraste las ${this.items.length} Cajas Doradas de Panetón.`;
                    }
                    return `🎁 ¡Caja Dorada recogida! (${this.collectedCount}/${this.items.length})`;
                }
            );
        }

        this.onProgressChange?.(0, this.items.length);
        return this.group;
    }

    update(_dt, elapsedTime) {
        for (let i = 0; i < this.items.length; i++) {
            const it = this.items[i];
            if (it.collected) continue;
            it.mesh.rotation.y = elapsedTime * 1.6 + i;
            it.mesh.position.y = it.baseY + Math.sin(elapsedTime * 2.5 + i) * 0.22;
        }
    }
}
