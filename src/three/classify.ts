import type { Object3D } from 'three'

export type PartRole =
  | 'paint'
  | 'glass'
  | 'trim'
  | 'rim'
  | 'caliper'
  | 'keep'

function lineage(object: Object3D): string {
  const parts: string[] = []
  let current: Object3D | null = object
  while (current) {
    if (current.name) parts.push(current.name)
    current = current.parent
  }
  return parts.join(' ').toLowerCase()
}

export function classifyPart(meshName: string, materialName: string, object: Object3D): PartRole {
  const mesh = `${meshName} ${lineage(object)}`.toLowerCase()
  const mat = materialName.toLowerCase()
  const hay = `${mesh} ${mat}`

  if (hay.includes('red_glass')) {
    return 'glass'
  }
  if (hay.includes('light_glass') || hay.includes('lightemissive') || hay.includes('lighta_') || hay.includes('lights1')) {
    return 'keep'
  }
  if (hay.includes('window') || hay.includes('mat_glass') || (hay.includes('glass') && !hay.includes('light'))) {
    return 'glass'
  }
  if (hay.includes('interior') || hay.includes('seatbelt') || hay.includes('engine') || hay.includes('manufacturer') || hay.includes('steering')) {
    return 'keep'
  }
  if (hay.includes('calliper') || hay.includes('caliper') || hay.includes('tire_brake') || hay.includes('mat_tire_brake')) {
    return 'caliper'
  }
  if (hay.includes('tire_disk') || hay.includes('mat_tire_disk')) {
    return 'keep'
  }
  if (hay.includes('tire_hub') || hay.includes('mat_tire_hub') || hay.includes('wheel1a') || hay.includes('3dwheel')) {
    return 'rim'
  }
  if (
    hay.includes('paint_material') ||
    hay.includes('details_mat1') ||
    hay.includes('base_004') ||
    hay.includes('coloured_material')
  ) {
    return 'paint'
  }
  if (hay.includes('grille') || hay.includes('badge') || hay.includes('grid0')) {
    return 'trim'
  }
  return 'keep'
}
