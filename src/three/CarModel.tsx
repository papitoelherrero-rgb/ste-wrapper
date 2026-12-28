import { useGLTF } from '@react-three/drei'
import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { MODEL_URLS, MODELS } from '../data'
import type { ConfigState } from '../types'
import { classifyPart, type PartRole } from './classify'
import {
  applyCaliperMaterial,
  applyGlassMaterial,
  applyPaintMaterial,
  applyRimMaterial,
  applyTrimMaterial,
  createCaliperMaterial,
  createGlassMaterial,
  createPaintMaterial,
  createRimMaterial,
  createTrimMaterial,
} from './materials'

interface PreparedPart {
  mesh: THREE.Mesh
  role: PartRole
  material: THREE.Material
}

function cloneScene(source: THREE.Object3D): THREE.Object3D {
  return source.clone(true)
}

function bakeGeometry(mesh: THREE.Mesh): THREE.BufferGeometry {
  const geometry = mesh.geometry.clone()
  geometry.applyMatrix4(mesh.matrixWorld)
  for (const name of Object.keys(geometry.attributes)) {
    if (name !== 'position' && name !== 'normal' && name !== 'uv') {
      geometry.deleteAttribute(name)
    }
  }
  if (!geometry.getAttribute('normal')) geometry.computeVertexNormals()
  if (!geometry.getAttribute('uv')) {
    const count = geometry.getAttribute('position').count
    geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2))
  }
  for (const name of ['position', 'normal', 'uv'] as const) {
    const attr = geometry.getAttribute(name)
    if (!attr) continue
    const itemSize = attr.itemSize
    const array = new Float32Array(attr.count * itemSize)
    for (let i = 0; i < attr.count; i += 1) {
      array[i * itemSize] = attr.getX(i)
      if (itemSize > 1) array[i * itemSize + 1] = attr.getY(i)
      if (itemSize > 2) array[i * itemSize + 2] = attr.getZ(i)
    }
    geometry.setAttribute(name, new THREE.BufferAttribute(array, itemSize, false))
  }
  return geometry.index ? geometry.toNonIndexed() : geometry
}

function mergeRoleMeshes(root: THREE.Object3D, role: PartRole, material: THREE.Material) {
  const meshes: THREE.Mesh[] = []
  root.traverse((object) => {
    const mesh = object as THREE.Mesh
    if (!mesh.isMesh) return
    if (mesh.userData.role === role) meshes.push(mesh)
  })
  if (meshes.length < 2) return
  root.updateMatrixWorld(true)
  const geometries = meshes.map(bakeGeometry)
  const merged = mergeGeometries(geometries, false)
  geometries.forEach((geometry) => geometry.dispose())
  if (!merged) {
    console.warn(`Unable to merge ${role} meshes`)
    return
  }
  const combined = new THREE.Mesh(merged, material)
  combined.name = `merged-${role}`
  combined.userData.role = role
  combined.castShadow = true
  combined.receiveShadow = true
  root.add(combined)
  for (const mesh of meshes) {
    mesh.parent?.remove(mesh)
  }
}

function normalizeCar(root: THREE.Object3D, targetLength: number) {
  root.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(root)
  const size = box.getSize(new THREE.Vector3())
  const longest = Math.max(size.x, size.z, 0.0001)
  const scale = targetLength / longest
  root.scale.multiplyScalar(scale)
  root.updateMatrixWorld(true)
  const fitted = new THREE.Box3().setFromObject(root)
  const center = fitted.getCenter(new THREE.Vector3())
  root.position.x -= center.x
  root.position.z -= center.z
  root.position.y -= fitted.min.y
  root.updateMatrixWorld(true)
  return new THREE.Box3().setFromObject(root)
}

export function CarModel({ config }: { config: ConfigState }) {
  const url = MODEL_URLS[config.model]
  const gltf = useGLTF(url, true, true)
  const group = useRef<THREE.Group>(null)

  const prepared = useMemo(() => {
    const root = cloneScene(gltf.scene)
    const paint = createPaintMaterial()
    const glass = createGlassMaterial()
    let rim: THREE.Material | null = null
    let caliper: THREE.Material | null = null
    const trimCache = new Map<string, THREE.Material>()
    const keepCache = new Map<string, THREE.Material>()

    root.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = true
      mesh.receiveShadow = true
      const original = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
      const role = classifyPart(mesh.name, original?.name ?? '', mesh)
      mesh.userData.role = role
      if (role === 'paint') mesh.material = paint
      else if (role === 'glass') mesh.material = glass
      else if (role === 'trim') {
        const key = original.name || mesh.uuid
        if (!trimCache.has(key)) trimCache.set(key, createTrimMaterial(original))
        mesh.material = trimCache.get(key)!
      } else if (role === 'rim') {
        if (!rim) rim = createRimMaterial(original)
        mesh.material = rim
      } else if (role === 'caliper') {
        if (!caliper) caliper = createCaliperMaterial(original)
        mesh.material = caliper
      } else {
        const key = original.uuid
        if (!keepCache.has(key)) keepCache.set(key, original.clone())
        mesh.material = keepCache.get(key)!
      }
    })

    if (rim) mergeRoleMeshes(root, 'rim', rim)
    if (caliper) mergeRoleMeshes(root, 'caliper', caliper)

    const parts: PreparedPart[] = []
    root.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (!mesh.isMesh) return
      const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material
      const role = (mesh.userData.role as PartRole | undefined)
        ?? (mesh.name.startsWith('merged-')
          ? (mesh.name.replace('merged-', '') as PartRole)
          : classifyPart(mesh.name, material?.name ?? '', mesh))
      parts.push({ mesh, role, material })
    })

    const box = normalizeCar(root, MODELS[config.model].length)
    return { root, parts, box, paint, glass, rim, caliper, trimCache }
  }, [gltf.scene, config.model])

  useLayoutEffect(() => {
    const size = prepared.box.getSize(new THREE.Vector3())
    const uniforms = prepared.paint.userData.uniforms as {
      uRoofMinY: { value: number }
      uCabinMinZ: { value: number }
      uCabinMaxZ: { value: number }
      uFrontMinZ: { value: number }
    }
    uniforms.uRoofMinY.value = prepared.box.min.y + size.y * 0.78
    uniforms.uCabinMinZ.value = prepared.box.min.z + size.z * 0.22
    uniforms.uCabinMaxZ.value = prepared.box.min.z + size.z * 0.62
    uniforms.uFrontMinZ.value = prepared.box.min.z + size.z * 0.78
    applyPaintMaterial(prepared.paint, config)
    applyGlassMaterial(prepared.glass, config)
    for (const material of prepared.trimCache.values()) {
      applyTrimMaterial(material as THREE.MeshPhysicalMaterial, config.dechrome)
    }
    if (prepared.rim) applyRimMaterial(prepared.rim as THREE.MeshPhysicalMaterial, config)
    if (prepared.caliper) applyCaliperMaterial(prepared.caliper as THREE.MeshPhysicalMaterial, config)
  }, [prepared, config])

  return (
    <group ref={group}>
      <primitive object={prepared.root} />
    </group>
  )
}

useGLTF.preload(MODEL_URLS.m2, true, true)
useGLTF.preload(MODEL_URLS.c63, true, true)
useGLTF.preload(MODEL_URLS.urus, true, true)
