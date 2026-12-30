/**
 * Minijuego interactivo de Control de Calidad de Panetones (POO).
 * Se abre desde la Panadería Piloto ([E]), hablando con el Maestro Panadero o desde el panel HUD.
 * El jugador debe APROBAR panetones dorados/estrella y DESCARTAR crudos/quemados.
 */
export class QualityControlGame {
    constructor(hooks = {}) {
        this.hooks = hooks; // { onSound(ok), onWin(stars), onToast(msg) }

        this.active = false;
        this.score = 0;
        this.streak = 0;
        this.lives = 3;
        this.starsEarned = 0;
        this.quota = 8;
        this.currentItem = null;
        this._timer = 0;
        this._itemDuration = 4.2;
        this._rafId = null;
        this._lastTick = 0;

        this._types = [
            { kind: "golden", emoji: "🍞", label: "Panetón Dorado Perfecto", shouldApprove: true, color: "#d97706" },
            { kind: "star", emoji: "🌟", label: "Panetón Especial Navidad", shouldApprove: true, color: "#eab308" },
            { kind: "raw", emoji: "🥟", label: "Masa Cruda sin Hornear", shouldApprove: false, color: "#e5e7eb" },
            { kind: "burnt", emoji: "🔥", label: "Panetón Quemado", shouldApprove: false, color: "#374151" }
        ];

        this._el = {
            panel: document.getElementById("qcGamePanel"),
            score: document.getElementById("qcScore"),
            lives: document.getElementById("qcLives"),
            streak: document.getElementById("qcStreak"),
            stars: document.getElementById("qcStars"),
            emoji: document.getElementById("qcItemEmoji"),
            label: document.getElementById("qcItemLabel"),
            itemCard: document.getElementById("qcItemCard"),
            timerFill: document.getElementById("qcTimerFill"),
            feedback: document.getElementById("qcFeedback"),
            approveBtn: document.getElementById("qcApproveBtn"),
            rejectBtn: document.getElementById("qcRejectBtn"),
            closeBtn: document.getElementById("qcCloseBtn")
        };

        this._bindEvents();
    }

    _bindEvents() {
        this._el.approveBtn?.addEventListener("click", () => this.judge(true));
        this._el.rejectBtn?.addEventListener("click", () => this.judge(false));
        this._el.closeBtn?.addEventListener("click", () => this.stop());

        window.addEventListener("keydown", (e) => {
            if (!this.active) return;
            const k = e.key.toLowerCase();
            if (k === "a" || e.key === "ArrowLeft") this.judge(true);
            else if (k === "d" || e.key === "ArrowRight") this.judge(false);
            else if (e.key === "Escape") this.stop();
        });
    }

    start() {
        this.active = true;
        this.score = 0;
        this.streak = 0;
        this.lives = 3;
        this._itemDuration = 4.2;
        this._el.panel?.classList.remove("hidden");
        this._setFeedback("Aprueba dorados/estrella · Descarta crudos/quemados", "#bae6fd");
        this._nextItem();
        this._renderStats();

        this._lastTick = performance.now();
        const tick = (now) => {
            if (!this.active) return;
            const dt = Math.min(0.1, (now - this._lastTick) / 1000);
            this._lastTick = now;
            this._timer -= dt;
            const pct = Math.max(0, (this._timer / this._itemDuration) * 100);
            if (this._el.timerFill) this._el.timerFill.style.width = `${pct}%`;

            if (this._timer <= 0) {
                this._handleMiss("⏱️ ¡Tiempo agotado!");
            }
            this._rafId = requestAnimationFrame(tick);
        };
        this._rafId = requestAnimationFrame(tick);
    }

    stop() {
        this.active = false;
        if (this._rafId) cancelAnimationFrame(this._rafId);
        this._el.panel?.classList.add("hidden");
    }

    _nextItem() {
        const pick = this._types[Math.floor(Math.random() * this._types.length)];
        this.currentItem = pick;
        this._timer = this._itemDuration;

        if (this._el.emoji) this._el.emoji.textContent = pick.emoji;
        if (this._el.label) this._el.label.textContent = pick.label;
        if (this._el.itemCard) this._el.itemCard.style.borderColor = pick.color;
    }

    judge(approved) {
        if (!this.active || !this.currentItem) return;
        const ok = approved === this.currentItem.shouldApprove;
        if (ok) {
            this.score++;
            this.streak++;
            this._itemDuration = Math.max(1.85, 4.2 - this.score * 0.22);
            this.hooks.onSound?.(true);
            this._setFeedback(
                approved ? "✅ ¡Aprobado! Calidad excelente." : "✅ ¡Descartado a tiempo!",
                "#86efac"
            );

            if (this.score >= this.quota) {
                this.starsEarned++;
                this.hooks.onWin?.(this.starsEarned);
                this.hooks.onToast?.(`⭐ ¡Control de Calidad superado! Estrella #${this.starsEarned} ganada.`);
                this.stop();
                return;
            }
            this._nextItem();
        } else {
            this._handleMiss(
                this.currentItem.shouldApprove
                    ? "❌ ¡Era un panetón bueno!"
                    : "❌ ¡Se coló un panetón defectuoso!"
            );
        }
        this._renderStats();
    }

    _handleMiss(msg) {
        this.lives--;
        this.streak = 0;
        this.hooks.onSound?.(false);
        this._setFeedback(msg, "#fca5a5");

        if (this.lives <= 0) {
            this.hooks.onToast?.(`🧪 Turno terminado (${this.score}/${this.quota}). ¡Vuelve a intentarlo!`);
            this.stop();
            return;
        }
        this._nextItem();
        this._renderStats();
    }

    _setFeedback(text, color) {
        if (!this._el.feedback) return;
        this._el.feedback.textContent = text;
        this._el.feedback.style.color = color;
    }

    _renderStats() {
        if (this._el.score) this._el.score.textContent = `${this.score}/${this.quota}`;
        if (this._el.lives) this._el.lives.textContent = "❤️".repeat(Math.max(0, this.lives)) || "—";
        if (this._el.streak) this._el.streak.textContent = `×${this.streak}`;
        if (this._el.stars) this._el.stars.textContent = `⭐ ${this.starsEarned}`;
    }
}
