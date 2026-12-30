import * as THREE from "three";

/**
 * Controla la atmósfera alpina: Domo de cielo con Aurora Boreal, estrellas,
 * Sol/Luna direccionales con sombras, luz hemisférica y niebla de altura.
 */
export class EnvironmentManager {
    constructor(scene, config, materialManager) {
        this.scene = scene;
        this.config = config;
        this.materialManager = materialManager;

        this.worldTime = config.atmosphere.initialWorldTime;
        this.timeSpeed = config.atmosphere.timeSpeed;
        this.dayPaused = false;
        this.nightFactor = 0;

        this.group = new THREE.Group();
        this.group.name = "EnvironmentGroup";
        this.scene.add(this.group);

        this._createFog();
        this._createSkyDome();
        this._createStars();
        this._createAurora();
        this._createLights();
    }

    _createFog() {
        this.fog = new THREE.FogExp2(0x1e293b, 0.00052);
        this.scene.fog = this.fog;
    }

    _createSkyDome() {
        const skyGeo = new THREE.SphereGeometry(2100, 48, 32);
        this.skyUniforms = {
            uTopColor: { value: new THREE.Color(0x1e40af) },
            uHorizonColor: { value: new THREE.Color(0x93c5fd) },
            uBottomColor: { value: new THREE.Color(0x0f172a) }
        };

        const skyMat = new THREE.ShaderMaterial({
            side: THREE.BackSide,
            depthWrite: false,
            uniforms: this.skyUniforms,
            vertexShader: `
                varying vec3 vWorldPos;
                void main() {
                    vec4 wp = modelMatrix * vec4(position, 1.0);
                    vWorldPos = wp.xyz;
                    gl_Position = projectionMatrix * viewMatrix * wp;
                }
            `,
            fragmentShader: `
                uniform vec3 uTopColor;
                uniform vec3 uHorizonColor;
                uniform vec3 uBottomColor;
                varying vec3 vWorldPos;
                void main() {
                    float h = normalize(vWorldPos).y;
                    vec3 col = mix(uHorizonColor, uTopColor, smoothstep(0.0, 0.65, max(h, 0.0)));
                    col = mix(col, uBottomColor, smoothstep(0.0, -0.35, min(h, 0.0)));
                    gl_FragColor = vec4(col, 1.0);
                }
            `
        });

        this.skyMesh = new THREE.Mesh(skyGeo, skyMat);
        this.group.add(this.skyMesh);
    }

    _createStars() {
        const count = 1400;
        const positions = new Float32Array(count * 3);

        for (let i = 0; i < count; i++) {
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(Math.random() * 0.88 + 0.12); // Hemisferio superior
            const r = 1850;
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.cos(phi);
            positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

        this.starMat = new THREE.PointsMaterial({
            color: 0xf8fafc,
            size: 1.6,
            transparent: true,
            opacity: 0,
            depthWrite: false,
            fog: false
        });

        this.stars = new THREE.Points(geo, this.starMat);
        this.group.add(this.stars);
    }

    /**
     * Cortina procedural de Aurora Boreal animada por shader (visible de noche).
     */
    _createAurora() {
        const auroraGeo = new THREE.CylinderGeometry(1050, 1120, 260, 72, 8, true, -Math.PI * 0.6, Math.PI * 1.2);
        this.auroraUniforms = {
            uTime: { value: 0 },
            uOpacity: { value: 0 }
        };

        const auroraMat = new THREE.ShaderMaterial({
            transparent: true,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            fog: false,
            uniforms: this.auroraUniforms,
            vertexShader: `
                varying vec2 vUv;
                uniform float uTime;
                void main() {
                    vUv = uv;
                    vec3 p = position;
                    p.x += sin(uv.x * 14.0 + uTime * 0.45) * 18.0;
                    p.z += cos(uv.x * 10.0 + uTime * 0.35) * 18.0;
                    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
                }
            `,
            fragmentShader: `
                varying vec2 vUv;
                uniform float uTime;
                uniform float uOpacity;
                void main() {
                    float wave1 = sin(vUv.x * 22.0 + uTime * 0.6) * 0.5 + 0.5;
                    float wave2 = sin(vUv.x * 37.0 - uTime * 0.45) * 0.5 + 0.5;
                    float ribbons = pow(wave1 * wave2, 1.2);
                    float vFade = smoothstep(0.0, 0.35, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
                    float hFade = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);

                    vec3 greenCol = vec3(0.15, 0.95, 0.58);
                    vec3 violetCol = vec3(0.45, 0.35, 0.95);
                    vec3 col = mix(greenCol, violetCol, smoothstep(0.25, 0.85, vUv.y));

                    float alpha = ribbons * vFade * hFade * uOpacity * 0.52;
                    gl_FragColor = vec4(col, alpha);
                }
            `
        });

        this.aurora = new THREE.Mesh(auroraGeo, auroraMat);
        this.aurora.position.set(0, 240, -140);
        this.aurora.rotation.y = Math.PI * 0.15;
        this.group.add(this.aurora);
    }

    _createLights() {
        // Luz hemisférica alpina
        this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.65);
        this.group.add(this.hemiLight);

        // Sol / Luna principal con sombras centradas en el foco de la cámara (cubre los 3,200m)
        this.sunLight = new THREE.DirectionalLight(0xfff7ed, 2.2);
        this.sunLight.castShadow = true;
        this.sunLight.shadow.mapSize.width = 1024;
        this.sunLight.shadow.mapSize.height = 1024;
        this.sunLight.shadow.camera.near = 20;
        this.sunLight.shadow.camera.far = 420;
        const d = 135;
        this.sunLight.shadow.camera.left = -d;
        this.sunLight.shadow.camera.right = d;
        this.sunLight.shadow.camera.top = d;
        this.sunLight.shadow.camera.bottom = -d;
        this.sunLight.shadow.bias = -0.0005;
        this.sunLight.target.position.set(0, this.config.terrain.summitY, 0);
        this.group.add(this.sunLight);
        this.group.add(this.sunLight.target);

        // Esfera visual del Sol / Luna
        this.celestialOrb = new THREE.Mesh(
            new THREE.SphereGeometry(11, 20, 20),
            new THREE.MeshBasicMaterial({ color: 0xfffbeb, fog: false })
        );
        this.group.add(this.celestialOrb);

        // Luz cálida ambiental en la plaza navideña de noche
        this.plazaWarmLight = new THREE.PointLight(0xffb347, 0, 55, 1.6);
        this.plazaWarmLight.position.set(0, this.config.terrain.summitY + 11, 12);
        this.group.add(this.plazaWarmLight);
    }

    update(dt, elapsedTime, focusPos = null) {
        if (!this.dayPaused) {
            this.worldTime = (this.worldTime + dt * this.timeSpeed) % 1;
        }

        // Ángulo solar: 0.25 = amanecer, 0.50 = mediodía, 0.75 = atardecer, 0.0 = medianoche
        const angle = (this.worldTime - 0.25) * Math.PI * 2;
        const sunY = Math.sin(angle);
        const sunX = Math.cos(angle);
        const sunZ = -0.35;

        const isDay = sunY > -0.05;
        const orbitRadius = 210;
        const fx = focusPos ? focusPos.x : 0;
        const fz = focusPos ? focusPos.z : 0;
        this.sunLight.target.position.set(fx, this.config.terrain.summitY, fz);

        if (isDay) {
            this.sunLight.position.set(fx + sunX * orbitRadius, Math.max(sunY, 0.08) * orbitRadius + 40, fz + sunZ * orbitRadius);
            this.celestialOrb.position.set(sunX * 1400, sunY * 1400 + 60, sunZ * 1400);
            this.celestialOrb.material.color.setHex(sunY < 0.25 ? 0xfdba74 : 0xfffbeb);
        } else {
            // Luna en el lado opuesto
            const moonY = Math.max(-sunY, 0.16);
            this.sunLight.position.set(fx - sunX * orbitRadius, moonY * orbitRadius + 40, fz - sunZ * orbitRadius);
            this.celestialOrb.position.set(-sunX * 1400, moonY * 1400 + 40, -sunZ * 1400);
            this.celestialOrb.material.color.setHex(0xdbeafe);
        }

        // Factores de mezcla: día, atardecer, noche
        const dayFactor = THREE.MathUtils.smoothstep(sunY, -0.05, 0.35);
        const sunsetFactor = Math.exp(-Math.pow((sunY - 0.04) / 0.14, 2));
        this.nightFactor = 1 - THREE.MathUtils.smoothstep(sunY, -0.18, 0.14);

        // Colores de cielo
        const dayTop = new THREE.Color(0x1d4ed8);
        const dayHor = new THREE.Color(0xbae6fd);
        const sunsetTop = new THREE.Color(0x312e81);
        const sunsetHor = new THREE.Color(0xfb7185);
        const nightTop = new THREE.Color(0x030712);
        const nightHor = new THREE.Color(0x0f172a);

        const top = nightTop.clone().lerp(dayTop, dayFactor).lerp(sunsetTop, sunsetFactor * 0.65);
        const hor = nightHor.clone().lerp(dayHor, dayFactor).lerp(sunsetHor, sunsetFactor * 0.85);

        this.skyUniforms.uTopColor.value.copy(top);
        this.skyUniforms.uHorizonColor.value.copy(hor);
        this.skyUniforms.uBottomColor.value.copy(hor.clone().multiplyScalar(0.45));
        this.fog.color.copy(hor);

        // Intensidad luminosa equilibrada para que colores y texturas luzcan nítidos
        this.sunLight.intensity = 0.68 + dayFactor * 2.15;
        this.sunLight.color.setHex(0x93c5fd)
            .lerp(new THREE.Color(0xfff7ed), dayFactor)
            .lerp(new THREE.Color(0xfdba74), sunsetFactor * 0.85);

        this.hemiLight.intensity = 0.52 + dayFactor * 0.65;
        this.hemiLight.color.setHex(0x334155).lerp(new THREE.Color(0xe0f2fe), dayFactor);
        this.plazaWarmLight.intensity = this.nightFactor * 45;

        // Estrellas y Aurora Boreal nocturna
        this.starMat.opacity = this.nightFactor * 0.92;
        this.stars.rotation.y = elapsedTime * 0.004;
        this.auroraUniforms.uTime.value = elapsedTime;
        this.auroraUniforms.uOpacity.value = this.nightFactor;

        // Sincronizar materiales emisivos (ventanas, letreros, faroles)
        this.materialManager.setNightFactor(this.nightFactor);
    }
}
