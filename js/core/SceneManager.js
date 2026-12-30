import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

/**
 * Orquestador de renderizado optimizado (WebGLRenderer, Bloom a media resolución y Modo Fluido).
 */
export class SceneManager {
    constructor(container, config) {
        this.container = container;
        this.config = config;

        this.scene = new THREE.Scene();

        const width = container.clientWidth || window.innerWidth;
        const height = container.clientHeight || window.innerHeight;

        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: "high-performance",
            stencil: false
        });
        this.fastMode = false;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
        this.renderer.setSize(width, height);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.BasicShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.05;
        this.renderer.info.autoReset = false;

        this.gpuInfo = this._detectGpuInfo();
        this.onContextLost = null;
        this.onContextRestored = null;
        this.renderer.domElement.addEventListener("webglcontextlost", (ev) => {
            ev.preventDefault();
            this.onContextLost?.();
        });
        this.renderer.domElement.addEventListener("webglcontextrestored", () => {
            this.onContextRestored?.();
        });

        container.appendChild(this.renderer.domElement);

        this.bloomEnabled = config.atmosphere.bloom.enabled;
        this.composer = null;
        this.renderPass = null;
        this.bloomPass = null;
        this._bloomActiveStrength = config.atmosphere.bloom.strength;
    }

    _detectGpuInfo() {
        const gl = this.renderer.getContext();
        const isWebGL2 = Boolean(this.renderer.capabilities.isWebGL2);
        const maxTextureSize = this.renderer.capabilities.maxTextureSize || 0;
        const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy?.() || 1;

        let rawRenderer = "GPU desconocida";
        let rawVendor = "";
        try {
            const dbg = gl.getExtension("WEBGL_debug_renderer_info");
            if (dbg) {
                rawRenderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || rawRenderer);
                rawVendor = String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || "");
            } else {
                rawRenderer = String(gl.getParameter(gl.RENDERER) || rawRenderer);
                rawVendor = String(gl.getParameter(gl.VENDOR) || "");
            }
        } catch {
            // Algunas políticas de privacidad del navegador bloquean WEBGL_debug_renderer_info
        }

        const isSoftware = /swiftshader|llvmpipe|software|basic render driver|subzero|lavapipe/i.test(rawRenderer);
        const shortName = this._formatGpuShortName(rawRenderer);
        const recommendedAnisotropy = isSoftware ? 1 : Math.min(4, maxAnisotropy);

        return {
            rawRenderer,
            rawVendor,
            shortName,
            isWebGL2,
            isSoftware,
            maxTextureSize,
            maxAnisotropy,
            recommendedAnisotropy
        };
    }

    _formatGpuShortName(raw) {
        let name = raw;
        const angleMatch = raw.match(/ANGLE\s*\([^,]+,\s*([^,]+?)(?:\s+Direct3D|\s+OpenGL|\s+Vulkan|\s+Metal|,|\)\s*$)/i);
        if (angleMatch && angleMatch[1]) {
            name = angleMatch[1];
        } else {
            const parenMatch = raw.match(/ANGLE\s*\((.+)\)/i);
            if (parenMatch && parenMatch[1]) {
                name = parenMatch[1];
            }
        }
        name = name
            .replace(/\(R\)|\(TM\)/gi, "")
            .replace(/\s*\(0x[0-9a-f]+\)/gi, "")
            .replace(/\s*(Direct3D\d*|OpenGL|Vulkan|Metal|D3D\d+|vs_\d_\d|ps_\d_\d|PCIe|SSE\d).*/gi, "")
            .replace(/\s+/g, " ")
            .trim();

        if (!name) name = raw.trim();
        return name.length > 38 ? `${name.slice(0, 37)}…` : name;
    }

    getGpuInfo() {
        return this.gpuInfo;
    }

    initPostProcessing(camera) {
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;

        this.composer = new EffectComposer(this.renderer);
        this.renderPass = new RenderPass(this.scene, camera);
        this.composer.addPass(this.renderPass);

        // Bloom a media resolución para multiplicar el rendimiento de GPU
        const b = this.config.atmosphere.bloom;
        this.bloomPass = new UnrealBloomPass(
            new THREE.Vector2(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2))),
            b.strength,
            b.radius,
            b.threshold
        );
        this.composer.addPass(this.bloomPass);

        const outputPass = new OutputPass();
        this.composer.addPass(outputPass);
    }

    setBloomEnabled(enabled) {
        this.bloomEnabled = Boolean(enabled);
    }

    setBloomStrength(strength) {
        this._bloomActiveStrength = strength;
        if (this.bloomPass) {
            this.bloomPass.strength = strength;
        }
    }

    /**
     * Modo Fluido: desactiva sombras en tiempo real y reduce pixelRatio a 1.0 para FPS máximos.
     */
    setFastMode(enabled) {
        this.fastMode = Boolean(enabled);
        const width = this.container.clientWidth || window.innerWidth;
        const height = this.container.clientHeight || window.innerHeight;

        this.renderer.setPixelRatio(this.fastMode ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
        this.renderer.shadowMap.enabled = !this.fastMode;
        this.scene.traverse((obj) => {
            if (obj.material && "needsUpdate" in obj.material) {
                obj.material.needsUpdate = true;
            }
        });
        this.resize(width, height);
    }

    add(object3D) {
        this.scene.add(object3D);
    }

    getDomElement() {
        return this.renderer.domElement;
    }

    resize(width, height) {
        this.renderer.setSize(width, height);
        if (this.composer) {
            this.composer.setSize(width, height);
        }
        if (this.bloomPass) {
            this.bloomPass.setSize(Math.max(1, Math.floor(width / 2)), Math.max(1, Math.floor(height / 2)));
        }
    }

    render(camera) {
        this.renderer.info.reset();
        // De día (o en Modo Fluido) renderizar directo sin pasar por EffectComposer para máximos FPS
        const useComposer = this.bloomEnabled && !this.fastMode && this.composer && this._bloomActiveStrength > 0.08;
        if (useComposer) {
            if (this.renderPass && this.renderPass.camera !== camera) {
                this.renderPass.camera = camera;
            }
            this.composer.render();
        } else {
            this.renderer.render(this.scene, camera);
        }
    }

    getRenderStats() {
        const info = this.renderer.info.render;
        return {
            triangles: info.triangles,
            calls: info.calls
        };
    }
}
