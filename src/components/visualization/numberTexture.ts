import * as THREE from 'three'

const cache = new Map<number, THREE.CanvasTexture>()

/** Engraved-looking number label, drawn once per distinct value. */
export function numberTexture(value: number): THREE.CanvasTexture {
  const hit = cache.get(value)
  if (hit) return hit
  const size = 256
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const label = String(value)
  const px = label.length >= 4 ? 96 : label.length === 3 ? 124 : 160
  g.font = `700 ${px}px "JetBrains Mono", ui-monospace, Menlo, monospace`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineWidth = 14
  g.strokeStyle = 'rgba(8,10,14,0.85)'
  g.strokeText(label, size / 2, size / 2 + 8)
  g.fillStyle = '#f4f7fb'
  g.fillText(label, size / 2, size / 2 + 8)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  cache.set(value, tex)
  return tex
}
