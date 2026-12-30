import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/**
 * Optimizador de Escena Three.js (POO):
 * Agrupa y fusiona geometrías estáticas por material (`mergeGeometries`) para reducir
 * drásticamente los draw calls y mejorar los FPS sin modificar la apariencia 3D.
 */
export class SceneOptimizer {
    /**
     * Fusiona todos los `THREE.Mesh` estáticos dentro de `rootGroup`, excluyendo
     * subárboles marcados en `excludeObjects` (ej. rotores, techos ocultables o cajas móviles).
     */
    static mergeStaticGroup(rootGroup, excludeObjects = new Set(), options = {}) {
        if (!rootGroup) return { mergedCalls: 0, originalMeshes: 0 };

        rootGroup.updateMatrixWorld(true);

        const isExcluded = (obj) => {
            let cur = obj;
            while (cur && cur !== rootGroup) {
                if (excludeObjects.has(cur) || cur.userData?.noMerge) return true;
                cur = cur.parent;
            }
            return excludeObjects.has(obj);
        };

        const buckets = new Map();
        const toRemove = [];

        rootGroup.traverse((child) => {
            if (!child.isMesh || child.isInstancedMesh || !child.geometry) return;
            if (!child.material || Array.isArray(child.material)) return;
            if (!child.visible) return;
            if (isExcluded(child)) return;

            const castShadow = Boolean(options.preserveShadows ? child.castShadow : false);
            const receiveShadow = Boolean(child.receiveShadow);
            const key = `${child.material.uuid}|${castShadow ? 1 : 0}|${receiveShadow ? 1 : 0}`;

            if (!buckets.has(key)) {
                buckets.set(key, {
                    material: child.material,
                    castShadow,
                    receiveShadow,
                    geometries: []
                });
            }

            let geo = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
            geo.applyMatrix4(child.matrixWorld);

            if (!geo.attributes.normal) {
                geo.computeVertexNormals();
            }

            buckets.get(key).geometries.push(geo);
            toRemove.push(child);
        });

        for (const mesh of toRemove) {
            mesh.parent?.remove(mesh);
        }

        const mergedContainer = new THREE.Group();
        mergedContainer.name = `${rootGroup.name || "Static"}_Merged`;
        mergedContainer.matrixAutoUpdate = false;
        mergedContainer.updateMatrix();

        let mergedCalls = 0;

        for (const bucket of buckets.values()) {
            const geos = bucket.geometries;
            if (geos.length === 0) continue;

            // Normalizar atributos presentes en todas las geometrías del bloque
            const allHaveUv = geos.every((g) => Boolean(g.attributes.uv));
            const allHaveColor = geos.every((g) => Boolean(g.attributes.color));

            for (const g of geos) {
                for (const attrName of Object.keys(g.attributes)) {
                    if (attrName === "position" || attrName === "normal") continue;
                    if (attrName === "uv" && allHaveUv) continue;
                    if (attrName === "color" && allHaveColor) continue;
                    g.deleteAttribute(attrName);
                }
            }

            const merged = mergeGeometries(geos, false);
            for (const g of geos) g.dispose();
            if (!merged) continue;

            merged.computeBoundingSphere();
            const mergedMesh = new THREE.Mesh(merged, bucket.material);
            mergedMesh.castShadow = bucket.castShadow;
            mergedMesh.receiveShadow = bucket.receiveShadow;
            mergedMesh.matrixAutoUpdate = false;
            mergedMesh.updateMatrix();
            mergedContainer.add(mergedMesh);
            mergedCalls++;
        }

        rootGroup.add(mergedContainer);
        return { mergedCalls, originalMeshes: toRemove.length };
    }

    /**
     * Fusiona una lista explícita de mallas (por ejemplo techos ocultables) en un subgrupo
     * por material y devuelve el nuevo arreglo reducido de mallas fusionadas.
     */
    static mergeMeshArray(rootGroup, meshes, name = "MergedSubset") {
        if (!rootGroup || !Array.isArray(meshes) || meshes.length === 0) return meshes || [];

        rootGroup.updateMatrixWorld(true);
        const buckets = new Map();
        const removed = [];

        for (const child of meshes) {
            if (!child || !child.isMesh || !child.geometry || !child.material || Array.isArray(child.material)) continue;
            const key = `${child.material.uuid}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}`;
            if (!buckets.has(key)) {
                buckets.set(key, {
                    material: child.material,
                    castShadow: Boolean(child.castShadow),
                    receiveShadow: Boolean(child.receiveShadow),
                    geometries: []
                });
            }
            const geo = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
            geo.applyMatrix4(child.matrixWorld);
            if (!geo.attributes.normal) geo.computeVertexNormals();
            buckets.get(key).geometries.push(geo);
            removed.push(child);
        }

        for (const m of removed) m.parent?.remove(m);

        const group = new THREE.Group();
        group.name = name;
        group.matrixAutoUpdate = false;
        group.updateMatrix();

        const resultMeshes = [];
        for (const bucket of buckets.values()) {
            const geos = bucket.geometries;
            if (geos.length === 0) continue;
            const allHaveUv = geos.every((g) => Boolean(g.attributes.uv));
            const allHaveColor = geos.every((g) => Boolean(g.attributes.color));
            for (const g of geos) {
                for (const attrName of Object.keys(g.attributes)) {
                    if (attrName === "position" || attrName === "normal") continue;
                    if (attrName === "uv" && allHaveUv) continue;
                    if (attrName === "color" && allHaveColor) continue;
                    g.deleteAttribute(attrName);
                }
            }
            const merged = mergeGeometries(geos, false);
            for (const g of geos) g.dispose();
            if (!merged) continue;
            merged.computeBoundingSphere();
            const m = new THREE.Mesh(merged, bucket.material);
            m.castShadow = bucket.castShadow;
            m.receiveShadow = bucket.receiveShadow;
            m.matrixAutoUpdate = false;
            m.updateMatrix();
            group.add(m);
            resultMeshes.push(m);
        }

        rootGroup.add(group);
        return resultMeshes;
    }
}
