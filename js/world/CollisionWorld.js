import * as THREE from "three";

/**
 * Mundo de colisiones, superficies caminables (mesetas, puentes, rampas, escaleras, pisos)
 * y puntos de interacción para el Modo Turista.
 */
export class CollisionWorld {
    constructor(terrainBuilder) {
        this.terrain = terrainBuilder;
        this._colliders = [];     // { minX, maxX, minY, maxY, minZ, maxZ }
        this._walkableBoxes = []; // { minX, maxX, topY, minZ, maxZ }
        this._ramps = [];         // { ax, ay, az, bx, by, bz, halfWidth }
        this._interactables = []; // { position, radius, label, onInteract }
    }

    /**
     * Registra una caja sólida (pared, máquina, pilar) para impedir atravesarla en Modo Turista.
     */
    addCollider(minX, maxX, minY, maxY, minZ, maxZ) {
        this._colliders.push({ minX, maxX, minY, maxY, minZ, maxZ });
    }

    addBoxColliderCenter(cx, cy, cz, w, h, d) {
        this.addCollider(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - d / 2, cz + d / 2);
    }

    /**
     * Registra un piso o plataforma horizontal caminable (ej. 2.º piso interior o pasarela).
     */
    addWalkableBox(minX, maxX, topY, minZ, maxZ) {
        this._walkableBoxes.push({ minX, maxX, topY, minZ, maxZ });
    }

    /**
     * Registra una rampa, puente o escalera inclinada caminable.
     */
    addRamp(p1, p2, width) {
        this._ramps.push({
            ax: p1.x, ay: p1.y, az: p1.z,
            bx: p2.x, by: p2.y, bz: p2.z,
            halfWidth: width * 0.55
        });
    }

    /**
     * Registra un objeto interactivo cercano (fogatas, máquinas, robots, cabañas).
     */
    addInteractable(position, radius, label, onInteract) {
        this._interactables.push({
            position: position.clone(),
            radius,
            label,
            onInteract
        });
    }

    /**
     * Devuelve la altura del suelo/puente/rampa/piso más alta que esté debajo del jugador (footY).
     */
    getSupportHeightAt(x, z, footY = 999) {
        let bestY = this.terrain.getHeightAt(x, z);

        for (const wb of this._walkableBoxes) {
            if (x >= wb.minX && x <= wb.maxX && z >= wb.minZ && z <= wb.maxZ) {
                // Solo subirse a pisos superiores si los pies están a esa altura o ligeramente debajo
                if (wb.topY <= footY + 1.1 && wb.topY > bestY) {
                    bestY = wb.topY;
                }
            }
        }

        for (const seg of this._ramps) {
            const vx = seg.bx - seg.ax;
            const vz = seg.bz - seg.az;
            const lenSq = vx * vx + vz * vz;
            if (lenSq < 0.001) continue;

            const t = ((x - seg.ax) * vx + (z - seg.az) * vz) / lenSq;
            if (t < -0.08 || t > 1.08) continue;

            const tc = THREE.MathUtils.clamp(t, 0, 1);
            const px = seg.ax + vx * tc;
            const pz = seg.az + vz * tc;
            const dist = Math.hypot(x - px, z - pz);

            if (dist <= seg.halfWidth) {
                const y = THREE.MathUtils.lerp(seg.ay, seg.by, tc) + 0.12;
                if (y <= footY + 1.4 && y > bestY) {
                    bestY = y;
                }
            }
        }

        return bestY;
    }

    /**
     * Resuelve colisiones horizontales deslizando al jugador contra muros/máquinas.
     */
    resolveHorizontal(pos, radius = 0.65, playerHeight = 1.8) {
        const footY = pos.y - playerHeight;
        const headY = pos.y + 0.15;

        for (const c of this._colliders) {
            if (headY <= c.minY || footY >= c.maxY - 0.15) continue;

            const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
            const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
            const dx = pos.x - closestX;
            const dz = pos.z - closestZ;
            const distSq = dx * dx + dz * dz;

            if (distSq < radius * radius) {
                const dist = Math.sqrt(distSq);
                if (dist > 0.0001) {
                    const push = radius - dist;
                    pos.x += (dx / dist) * push;
                    pos.z += (dz / dist) * push;
                } else {
                    // Empuje hacia el borde más cercano si quedó dentro
                    const penLeft = Math.abs(pos.x - c.minX);
                    const penRight = Math.abs(c.maxX - pos.x);
                    const penFront = Math.abs(c.maxZ - pos.z);
                    const penBack = Math.abs(pos.z - c.minZ);
                    const minPen = Math.min(penLeft, penRight, penFront, penBack);
                    if (minPen === penLeft) pos.x = c.minX - radius;
                    else if (minPen === penRight) pos.x = c.maxX + radius;
                    else if (minPen === penBack) pos.z = c.minZ - radius;
                    else pos.z = c.maxZ + radius;
                }
            }
        }
    }

    /**
     * Busca el objeto interactivo más cercano al jugador.
     */
    findNearestInteractable(playerPos) {
        let best = null;
        let bestDist = Infinity;
        for (const item of this._interactables) {
            const d = playerPos.distanceTo(item.position);
            if (d <= item.radius && d < bestDist) {
                best = item;
                bestDist = d;
            }
        }
        return best;
    }
}
