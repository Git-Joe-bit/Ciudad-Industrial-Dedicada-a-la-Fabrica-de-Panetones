import * as THREE from "three";

/**
 * Minimapa / Radar 2D en tiempo real dibujado en Canvas2D (POO):
 * Muestra las 9 mesetas, puentes, posición y dirección de cámara/jugador,
 * camiones, tren navideño y cajas doradas por recoger.
 */
export class MinimapHud {
    constructor(canvas, config) {
        this.canvas = canvas;
        this.ctx = canvas ? canvas.getContext("2d") : null;
        this.config = config;
        this._worldRadius = 760;
    }

    _toMap(x, z) {
        const w = this.canvas.width;
        const h = this.canvas.height;
        const scale = (w * 0.46) / this._worldRadius;
        return {
            mx: w * 0.5 + x * scale,
            my: h * 0.5 + z * scale,
            scale
        };
    }

    update(camera, trucks = [], trainPos = null, goldenBoxes = [], sleighPos = null, spectatorInfo = null) {
        if (!this.ctx) return;
        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        ctx.clearRect(0, 0, w, h);

        // Fondo circular radar
        ctx.fillStyle = "rgba(8, 13, 24, 0.85)";
        ctx.fillRect(0, 0, w, h);

        // Anillos de distancia
        ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
        ctx.lineWidth = 1;
        for (const r of [35, 65]) {
            ctx.beginPath();
            ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Mesetas según su estilo/personalidad
        const styleColors = {
            high_citadel: "rgba(251, 191, 36, 0.42)",
            glacier_crystal: "rgba(56, 189, 248, 0.36)",
            royal_gold: "rgba(245, 158, 11, 0.35)",
            industrial_foundry: "rgba(248, 113, 113, 0.34)",
            forest_ridge: "rgba(74, 222, 128, 0.30)",
            festive_village: "rgba(244, 114, 182, 0.30)"
        };
        for (const p of this.config.terrain.plateaus) {
            const { mx, my, scale } = this._toMap(p.x, p.z);
            ctx.fillStyle = styleColors[p.style] || "rgba(148, 163, 184, 0.28)";
            ctx.beginPath();
            ctx.arc(mx, my, Math.max(4, p.radius * scale), 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
            ctx.stroke();
        }

        // Puentes principales
        ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
        ctx.lineWidth = 2;
        for (const val of Object.values(this.config.bridges)) {
            if (!val || !val.from || !val.to) continue;
            const a = this._toMap(val.from.x, val.from.z);
            const b = this._toMap(val.to.x, val.to.z);
            ctx.beginPath();
            ctx.moveTo(a.mx, a.my);
            ctx.lineTo(b.mx, b.my);
            ctx.stroke();
        }

        // Cajas doradas pendientes de la misión
        for (const gb of goldenBoxes) {
            if (gb.collected) continue;
            const pt = this._toMap(gb.pos.x, gb.pos.z);
            ctx.fillStyle = "#facc15";
            ctx.beginPath();
            ctx.arc(pt.mx, pt.my, 3.2, 0, Math.PI * 2);
            ctx.fill();
        }

        // Camiones visibles
        ctx.fillStyle = "#fb7185";
        for (const t of trucks) {
            if (!t.root.visible) continue;
            const pt = this._toMap(t.root.position.x, t.root.position.z);
            ctx.fillRect(pt.mx - 1.8, pt.my - 1.8, 3.6, 3.6);
        }

        // Tren navideño
        if (trainPos) {
            const tp = this._toMap(trainPos.x, trainPos.z);
            ctx.fillStyle = "#4ade80";
            ctx.beginPath();
            ctx.arc(tp.mx, tp.my, 3.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Trineo de Santa volando
        if (sleighPos) {
            const sp = this._toMap(sleighPos.x, sleighPos.z);
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.arc(sp.mx, sp.my, 4.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        // Ruta Exclusiva del Espectador (Expreso Panorámico Real)
        if (spectatorInfo?.stops?.length) {
            ctx.save();
            ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
            ctx.lineWidth = 1.6;
            ctx.setLineDash([3, 3]);
            ctx.beginPath();
            spectatorInfo.stops.forEach((st, i) => {
                const pt = this._toMap(st.x, st.z);
                if (i === 0) ctx.moveTo(pt.mx, pt.my);
                else ctx.lineTo(pt.mx, pt.my);
            });
            ctx.closePath();
            ctx.stroke();
            ctx.restore();

            if (spectatorInfo.cabinPos) {
                const cp2 = this._toMap(spectatorInfo.cabinPos.x, spectatorInfo.cabinPos.z);
                ctx.fillStyle = "#38bdf8";
                ctx.beginPath();
                ctx.arc(cp2.mx, cp2.my, 4.0, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = "#fde047";
                ctx.lineWidth = 1.4;
                ctx.stroke();
            }
        }

        // Jugador / Cámara con flecha direccional
        const cp = this._toMap(camera.position.x, camera.position.z);
        const dir = new THREE.Vector3();
        camera.getWorldDirection(dir);
        const angle = Math.atan2(dir.z, dir.x);

        ctx.save();
        ctx.translate(THREE.MathUtils.clamp(cp.mx, 8, w - 8), THREE.MathUtils.clamp(cp.my, 8, h - 8));
        ctx.rotate(angle);
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.moveTo(6, 0);
        ctx.lineTo(-4, -4);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-4, 4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
}
