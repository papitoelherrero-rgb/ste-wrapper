import type { DesignColors, DesignId } from '../types'

export const LIVERY_SIZE = 2048

export type LiveryId = 'amgF1' | 'pandemGeo' | 'tiffanyDrift' | 'saetta95'
export type LiveryView = 'side' | 'top' | 'ends'

export const LIVERY_IDS: LiveryId[] = ['amgF1', 'pandemGeo', 'tiffanyDrift', 'saetta95']

export function isLiveryDesign(id: DesignId): id is LiveryId {
  return id === 'amgF1' || id === 'pandemGeo' || id === 'tiffanyDrift' || id === 'saetta95'
}

const TAG = {
  satin: 42,
  carbon: 96,
  gloss: 156,
  metallic: 206,
  chrome: 242,
} as const

export interface LiveryAspect {
  side: number
  top: number
  ends: number
}

interface Board {
  size: number
  ctx: CanvasRenderingContext2D
  rough: CanvasRenderingContext2D | null
  color: HTMLCanvasElement
  roughCanvas: HTMLCanvasElement | null
  aspect: number
  stretchX: number
}

function hexRgb(hex: string): [number, number, number] {
  const raw = hex.replace('#', '')
  const full = raw.length === 3 ? raw.split('').map((c) => c + c).join('') : raw
  const n = Number.parseInt(full, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function toHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')
  return `#${c(r)}${c(g)}${c(b)}`
}

function mix(a: string, b: string, t: number): string {
  const A = hexRgb(a)
  const B = hexRgb(b)
  return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t)
}

function lighten(hex: string, t: number): string {
  return mix(hex, '#ffffff', t)
}

function darken(hex: string, t: number): string {
  return mix(hex, '#000000', t)
}

function tagFill(tag: number): string {
  return `rgb(${tag},${tag},${tag})`
}

function createBoard(size: number, withRough: boolean, aspect = 1, stretchX = 1 / Math.max(aspect, 0.35)): Board {
  const color = document.createElement('canvas')
  color.width = size
  color.height = size
  const ctx = color.getContext('2d', { alpha: false, willReadFrequently: withRough })
  if (!ctx) throw new Error('Canvas 2D unavailable')
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  let roughCanvas: HTMLCanvasElement | null = null
  let rough: CanvasRenderingContext2D | null = null
  if (withRough) {
    roughCanvas = document.createElement('canvas')
    roughCanvas.width = size
    roughCanvas.height = size
    rough = roughCanvas.getContext('2d', { alpha: false, willReadFrequently: true })
    if (!rough) throw new Error('Canvas 2D unavailable')
    rough.lineJoin = 'round'
    rough.lineCap = 'round'
  }
  return { size, ctx, rough, color, roughCanvas, aspect, stretchX }
}

function withAspect(board: Board, cx: number, cy: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const scaleX = board.stretchX
  board.ctx.save()
  board.ctx.translate(cx, cy)
  board.ctx.scale(scaleX, 1)
  draw(board.ctx)
  board.ctx.restore()
  if (board.rough) {
    board.rough.save()
    board.rough.translate(cx, cy)
    board.rough.scale(scaleX, 1)
    draw(board.rough)
    board.rough.restore()
  }
}

function fillPath(board: Board, path: Path2D, color: string, tag: number) {
  board.ctx.fillStyle = color
  board.ctx.fill(path)
  if (board.rough) {
    board.rough.fillStyle = tagFill(tag)
    board.rough.fill(path)
  }
}

function strokePath(board: Board, path: Path2D, color: string, tag: number, width: number) {
  board.ctx.lineWidth = width
  board.ctx.strokeStyle = color
  board.ctx.stroke(path)
  if (board.rough) {
    board.rough.lineWidth = width
    board.rough.strokeStyle = tagFill(tag)
    board.rough.stroke(path)
  }
}

function fillGrad(board: Board, path: Path2D, grad: CanvasGradient, tag: number) {
  const { ctx, size } = board
  ctx.save()
  ctx.clip(path)
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  ctx.restore()
  if (board.rough) {
    board.rough.save()
    board.rough.clip(path)
    board.rough.fillStyle = tagFill(tag)
    board.rough.fillRect(0, 0, size, size)
    board.rough.restore()
  }
}

function fillRect(board: Board, x: number, y: number, w: number, h: number, color: string, tag: number) {
  board.ctx.fillStyle = color
  board.ctx.fillRect(x, y, w, h)
  if (board.rough) {
    board.rough.fillStyle = tagFill(tag)
    board.rough.fillRect(x, y, w, h)
  }
}

/** Side canvas: front of the car is on the left, roof at the top. */
function sx(board: Board, z: number) {
  return (1 - z) * board.size
}
function sy(board: Board, y: number) {
  return (1 - y) * board.size
}

/** Top canvas: front of the car is at the top, left of the car on the left. */
function tx(board: Board, x: number) {
  return x * board.size
}
function ty(board: Board, z: number) {
  return (1 - z) * board.size
}

/** Ends canvas: front occupies the top half, rear the bottom half. */
function ex(board: Board, x: number) {
  return x * board.size
}
function eyFront(board: Board, y: number) {
  return (1 - y) * board.size * 0.5
}
function eyRear(board: Board, y: number) {
  return board.size * 0.5 + (1 - y) * board.size * 0.5
}

function sidePoly(board: Board, pts: [number, number][]): Path2D {
  const path = new Path2D()
  pts.forEach(([z, y], i) => {
    const x = sx(board, z)
    const py = sy(board, y)
    if (i === 0) path.moveTo(x, py)
    else path.lineTo(x, py)
  })
  path.closePath()
  return path
}

function topPoly(board: Board, pts: [number, number][]): Path2D {
  const path = new Path2D()
  pts.forEach(([x, z], i) => {
    const px = tx(board, x)
    const py = ty(board, z)
    if (i === 0) path.moveTo(px, py)
    else path.lineTo(px, py)
  })
  path.closePath()
  return path
}

function endPoly(board: Board, pts: [number, number][], rear: boolean): Path2D {
  const path = new Path2D()
  pts.forEach(([x, y], i) => {
    const px = ex(board, x)
    const py = rear ? eyRear(board, y) : eyFront(board, y)
    if (i === 0) path.moveTo(px, py)
    else path.lineTo(px, py)
  })
  path.closePath()
  return path
}

function starPath(cx: number, cy: number, r: number, stretchX = 1): Path2D {
  const path = new Path2D()
  const rx = r * stretchX
  const inner = 0.38
  for (let i = 0; i < 3; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 3
    const next = angle + Math.PI / 3
    const tipX = cx + Math.cos(angle) * rx
    const tipY = cy + Math.sin(angle) * r
    const valleyX = cx + Math.cos(next) * rx * inner
    const valleyY = cy + Math.sin(next) * r * inner
    if (i === 0) path.moveTo(tipX, tipY)
    else path.lineTo(tipX, tipY)
    path.lineTo(valleyX, valleyY)
  }
  path.closePath()
  return path
}

function halftone(
  board: Board,
  path: Path2D,
  color: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  fade: (x: number, y: number) => number,
) {
  const { ctx, size } = board
  const step = Math.max(5, Math.round(size / 168))
  const rMax = step * 0.48
  ctx.save()
  ctx.clip(path)
  ctx.fillStyle = color
  for (let y = y0; y <= y1; y += step) {
    for (let x = x0; x <= x1; x += step) {
      const f = fade(x, y)
      if (f <= 0.05) continue
      const rad = rMax * Math.min(1, f)
      ctx.beginPath()
      ctx.arc(x, y, rad, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

function carbonPanel(board: Board, path: Path2D, base: string) {
  const { ctx, size } = board
  ctx.save()
  ctx.clip(path)
  ctx.fillStyle = base
  ctx.fillRect(0, 0, size, size)
  const step = Math.max(5, size / 220)
  for (let i = -size; i < size * 2; i += step) {
    const band = Math.floor(i / step) % 2 === 0
    ctx.strokeStyle = band ? mix(base, '#8a9098', 0.28) : mix(base, '#000000', 0.42)
    ctx.lineWidth = step * 0.42
    ctx.beginPath()
    ctx.moveTo(i, 0)
    ctx.lineTo(i + size * 0.55, size)
    ctx.stroke()
    ctx.strokeStyle = band ? mix(base, '#000000', 0.28) : mix(base, '#6a7078', 0.18)
    ctx.beginPath()
    ctx.moveTo(i + step * 0.45, 0)
    ctx.lineTo(i + size * 0.55 + step * 0.45, size)
    ctx.stroke()
  }
  ctx.restore()
  if (board.rough) {
    board.rough.save()
    board.rough.clip(path)
    board.rough.fillStyle = tagFill(TAG.carbon)
    board.rough.fillRect(0, 0, size, size)
    board.rough.restore()
  }
}

function drawCrest(board: Board, cx: number, cy: number, rw: number, rh: number, gold: string, red: string) {
  const rx = rw * board.stretchX
  const outer = new Path2D()
  outer.ellipse(cx, cy, rx, rh, 0, 0, Math.PI * 2)
  fillPath(board, outer, '#f4f1e8', TAG.gloss)
  const goldRing = new Path2D()
  goldRing.ellipse(cx, cy, rx * 0.9, rh * 0.88, 0, 0, Math.PI * 2)
  fillPath(board, goldRing, gold, TAG.chrome)
  const inner = new Path2D()
  inner.ellipse(cx, cy, rx * 0.72, rh * 0.68, 0, 0, Math.PI * 2)
  fillPath(board, inner, darken(red, 0.18), TAG.gloss)
  withAspect(board, cx, cy, (ctx) => {
    const rough = ctx !== board.ctx
    ctx.rotate(Math.PI)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = rough ? tagFill(TAG.gloss) : '#f7f4ea'
    ctx.font = `700 ${rh * 0.42}px Montserrat, sans-serif`
    ctx.fillText('STE', 0, -rh * 0.1)
    ctx.fillStyle = rough ? tagFill(TAG.chrome) : gold
    ctx.font = `700 ${rh * 0.24}px Montserrat, sans-serif`
    ctx.fillText('95', 0, rh * 0.3)
  })
}

function paintStars(
  board: Board,
  clip: Path2D,
  color: string,
  originX: number,
  originY: number,
  cols: number,
  rows: number,
  step: number,
  radius: number,
) {
  const { ctx } = board
  ctx.save()
  ctx.clip(clip)
  if (board.rough) {
    board.rough.save()
    board.rough.clip(clip)
  }
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = originX + col * step + (row % 2) * step * 0.5
      const y = originY + row * step * 0.86
      const ring = new Path2D()
      ring.ellipse(x, y, radius * 1.12 * board.stretchX, radius * 1.12, 0, 0, Math.PI * 2)
      strokePath(board, ring, color, TAG.gloss, Math.max(1.4, radius * 0.12))
      fillPath(board, starPath(x, y, radius * 0.86, board.stretchX), color, TAG.gloss)
    }
  }
  ctx.restore()
  board.rough?.restore()
}

function paintAmg(board: Board, view: LiveryView, colors: DesignColors) {
  const S = board.size
  const base = colors.primary
  const mint = colors.secondary
  const black = colors.accent
  const star = '#f4f8fb'
  const mintHi = lighten(mint, 0.28)
  const ink = '#10241f'

  if (view === 'side') {
    fillRect(board, 0, 0, S, S, base, TAG.satin)

    const rear = new Path2D()
    rear.moveTo(sx(board, -0.02), sy(board, 0.14))
    rear.lineTo(sx(board, 0.42), sy(board, 0.15))
    rear.bezierCurveTo(sx(board, 0.5), sy(board, 0.34), sx(board, 0.44), sy(board, 0.62), sx(board, 0.24), sy(board, 0.86))
    rear.lineTo(sx(board, -0.02), sy(board, 0.92))
    rear.closePath()
    fillPath(board, rear, black, TAG.gloss)
    paintStars(board, rear, star, sx(board, 0.32), sy(board, 0.72), 4, 3, S * 0.074, S * 0.048)

    const roofRail = new Path2D()
    roofRail.moveTo(sx(board, 0.62), sy(board, 0.76))
    roofRail.bezierCurveTo(sx(board, 0.48), sy(board, 0.86), sx(board, 0.28), sy(board, 0.9), sx(board, 0.04), sy(board, 0.82))
    roofRail.lineTo(sx(board, 0.05), sy(board, 0.74))
    roofRail.bezierCurveTo(sx(board, 0.28), sy(board, 0.82), sx(board, 0.48), sy(board, 0.8), sx(board, 0.6), sy(board, 0.7))
    roofRail.closePath()
    fillPath(board, roofRail, mint, TAG.chrome)

    const swoosh = new Path2D()
    swoosh.moveTo(sx(board, 1.04), sy(board, 0.24))
    swoosh.bezierCurveTo(sx(board, 0.8), sy(board, 0.26), sx(board, 0.58), sy(board, 0.32), sx(board, 0.4), sy(board, 0.44))
    swoosh.bezierCurveTo(sx(board, 0.26), sy(board, 0.56), sx(board, 0.14), sy(board, 0.7), sx(board, 0.02), sy(board, 0.82))
    swoosh.lineTo(sx(board, -0.03), sy(board, 0.9))
    swoosh.lineTo(sx(board, -0.03), sy(board, 0.72))
    swoosh.bezierCurveTo(sx(board, 0.12), sy(board, 0.6), sx(board, 0.26), sy(board, 0.46), sx(board, 0.4), sy(board, 0.34))
    swoosh.bezierCurveTo(sx(board, 0.6), sy(board, 0.24), sx(board, 0.82), sy(board, 0.2), sx(board, 1.04), sy(board, 0.32))
    swoosh.closePath()
    fillPath(board, swoosh, mint, TAG.chrome)
    strokePath(board, swoosh, mintHi, TAG.chrome, Math.max(2, S * 0.0024))

    const starOnMint = (z: number, y: number, r: number) => {
      const ring = new Path2D()
      ring.ellipse(sx(board, z), sy(board, y), r * 1.18 * board.stretchX, r * 1.18, 0, 0, Math.PI * 2)
      strokePath(board, ring, ink, TAG.gloss, Math.max(1.8, r * 0.16))
      fillPath(board, starPath(sx(board, z), sy(board, y), r * 0.9, board.stretchX), ink, TAG.gloss)
    }
    starOnMint(0.2, 0.6, S * 0.04)
    starOnMint(0.13, 0.68, S * 0.038)
    starOnMint(0.06, 0.76, S * 0.036)

    const blade = new Path2D()
    blade.moveTo(sx(board, 1.02), sy(board, 0.42))
    blade.bezierCurveTo(sx(board, 0.82), sy(board, 0.46), sx(board, 0.64), sy(board, 0.52), sx(board, 0.5), sy(board, 0.58))
    blade.lineTo(sx(board, 0.54), sy(board, 0.51))
    blade.bezierCurveTo(sx(board, 0.7), sy(board, 0.47), sx(board, 0.86), sy(board, 0.43), sx(board, 1.02), sy(board, 0.48))
    blade.closePath()
    fillPath(board, blade, mintHi, TAG.chrome)

    const rocker = new Path2D()
    rocker.moveTo(sx(board, 1.03), sy(board, 0.16))
    rocker.lineTo(sx(board, -0.02), sy(board, 0.17))
    rocker.lineTo(sx(board, -0.02), sy(board, 0.23))
    rocker.lineTo(sx(board, 1.03), sy(board, 0.225))
    rocker.closePath()
    fillPath(board, rocker, mint, TAG.chrome)
    return
  }

  if (view === 'top') {
    fillRect(board, 0, 0, S, S, base, TAG.satin)

    const tail = topPoly(board, [
      [0.06, 0.0],
      [0.94, 0.0],
      [0.92, 0.22],
      [0.08, 0.22],
    ])
    fillPath(board, tail, black, TAG.gloss)
    paintStars(board, tail, star, tx(board, 0.16), ty(board, 0.16), 5, 2, S * 0.16, S * 0.04)

    const hood = new Path2D()
    hood.moveTo(tx(board, 0.22), ty(board, 0.58))
    hood.bezierCurveTo(tx(board, 0.24), ty(board, 0.78), tx(board, 0.32), ty(board, 0.96), tx(board, 0.5), ty(board, 0.995))
    hood.bezierCurveTo(tx(board, 0.68), ty(board, 0.96), tx(board, 0.76), ty(board, 0.78), tx(board, 0.78), ty(board, 0.58))
    hood.closePath()
    fillPath(board, hood, black, TAG.gloss)

    const blade = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.07), ty(board, 0.985))
      path.bezierCurveTo(x(0.16), ty(board, 0.93), x(0.28), ty(board, 0.8), x(0.34), ty(board, 0.6))
      path.lineTo(x(0.24), ty(board, 0.59))
      path.bezierCurveTo(x(0.18), ty(board, 0.78), x(0.12), ty(board, 0.9), x(0.045), ty(board, 0.95))
      path.closePath()
      return path
    }
    fillPath(board, blade(1), mint, TAG.chrome)
    fillPath(board, blade(-1), mint, TAG.chrome)
    strokePath(board, blade(1), mintHi, TAG.chrome, Math.max(2, S * 0.002))
    strokePath(board, blade(-1), mintHi, TAG.chrome, Math.max(2, S * 0.002))

    const roofMint = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.28), ty(board, 0.54))
      path.bezierCurveTo(x(0.38), ty(board, 0.42), x(0.38), ty(board, 0.3), x(0.3), ty(board, 0.22))
      path.lineTo(x(0.22), ty(board, 0.24))
      path.bezierCurveTo(x(0.3), ty(board, 0.34), x(0.3), ty(board, 0.44), x(0.22), ty(board, 0.54))
      path.closePath()
      return path
    }
    fillPath(board, roofMint(1), mint, TAG.chrome)
    fillPath(board, roofMint(-1), mint, TAG.chrome)

    const dot = new Path2D()
    dot.ellipse(tx(board, 0.5), ty(board, 0.955), S * 0.016 * board.stretchX, S * 0.016, 0, 0, Math.PI * 2)
    fillPath(board, dot, mint, TAG.chrome)
    return
  }

  fillRect(board, 0, 0, S, S * 0.5, base, TAG.satin)
  fillRect(board, 0, S * 0.5, S, S * 0.5, black, TAG.gloss)

  const cheek = (side: 1 | -1) => {
    const path = new Path2D()
    const x = (v: number) => ex(board, 0.5 + side * v)
    path.moveTo(x(0.48), eyFront(board, 0.1))
    path.lineTo(x(0.34), eyFront(board, 0.12))
    path.bezierCurveTo(x(0.28), eyFront(board, 0.2), x(0.24), eyFront(board, 0.28), x(0.2), eyFront(board, 0.36))
    path.lineTo(x(0.28), eyFront(board, 0.34))
    path.bezierCurveTo(x(0.32), eyFront(board, 0.24), x(0.38), eyFront(board, 0.16), x(0.46), eyFront(board, 0.12))
    path.closePath()
    return path
  }
  fillPath(board, cheek(1), mint, TAG.chrome)
  fillPath(board, cheek(-1), mint, TAG.chrome)
  strokePath(board, cheek(1), mintHi, TAG.chrome, Math.max(2, S * 0.0024))
  strokePath(board, cheek(-1), mintHi, TAG.chrome, Math.max(2, S * 0.0024))

  const rocker = new Path2D()
  rocker.rect(0, eyFront(board, 0.2), S, eyFront(board, 0.12) - eyFront(board, 0.2))
  fillPath(board, rocker, mint, TAG.chrome)

  const rearFace = new Path2D()
  rearFace.rect(S * 0.08, S * 0.54, S * 0.84, S * 0.4)
    paintStars(board, rearFace, star, ex(board, 0.14), eyRear(board, 0.78), 5, 3, S * 0.16, S * 0.046)

  const corner = (side: 1 | -1) =>
    endPoly(
      board,
      side === 1
        ? [
            [0.02, 0.08],
            [0.2, 0.1],
            [0.14, 0.26],
            [0.02, 0.22],
          ]
        : [
            [0.98, 0.08],
            [0.8, 0.1],
            [0.86, 0.26],
            [0.98, 0.22],
          ],
      true,
    )
  fillPath(board, corner(1), mint, TAG.chrome)
  fillPath(board, corner(-1), mint, TAG.chrome)
}

function paintShard(board: Board, path: Path2D, color: string, keyline: string) {
  fillPath(board, path, color, TAG.gloss)
  strokePath(board, path, keyline, TAG.gloss, Math.max(4, board.size * 0.0058))
}

function paintPandem(board: Board, view: LiveryView, colors: DesignColors) {
  const white = colors.primary
  const royal = colors.secondary
  const navy = colors.accent
  const ice = '#88C6F0'
  fillRect(board, 0, 0, board.size, board.size, white, TAG.gloss)

  if (view === 'side') {
    const shards: { pts: [number, number][]; color: string }[] = [
      { pts: [[1.04, 0.14], [0.76, 0.14], [0.68, 0.28], [0.94, 0.36], [1.04, 0.26]], color: navy },
      { pts: [[1.03, 0.32], [0.78, 0.28], [0.68, 0.46], [0.94, 0.54], [1.04, 0.42]], color: royal },
      { pts: [[0.9, 0.14], [0.6, 0.14], [0.52, 0.28], [0.82, 0.3]], color: ice },
      { pts: [[0.76, 0.24], [0.48, 0.2], [0.38, 0.4], [0.68, 0.48]], color: royal },
      { pts: [[0.7, 0.4], [0.42, 0.34], [0.3, 0.56], [0.58, 0.64], [0.76, 0.5]], color: navy },
      { pts: [[0.56, 0.14], [0.28, 0.14], [0.2, 0.3], [0.48, 0.32]], color: ice },
      { pts: [[0.5, 0.28], [0.22, 0.24], [0.1, 0.46], [0.38, 0.54], [0.54, 0.38]], color: royal },
      { pts: [[0.4, 0.46], [0.12, 0.4], [0.0, 0.62], [0.28, 0.7], [0.44, 0.54]], color: navy },
      { pts: [[0.28, 0.14], [0.0, 0.14], [-0.03, 0.3], [0.22, 0.34]], color: ice },
      { pts: [[0.24, 0.3], [-0.03, 0.26], [-0.03, 0.5], [0.16, 0.58], [0.28, 0.4]], color: navy },
      { pts: [[0.2, 0.5], [-0.03, 0.44], [-0.03, 0.76], [0.18, 0.78]], color: royal },
      { pts: [[1.02, 0.52], [0.74, 0.58], [0.84, 0.76], [1.04, 0.66]], color: ice },
      { pts: [[0.68, 0.58], [0.4, 0.64], [0.5, 0.8], [0.76, 0.72]], color: royal },
      { pts: [[0.36, 0.62], [0.08, 0.68], [0.18, 0.84], [0.44, 0.76]], color: ice },
      { pts: [[0.92, 0.14], [0.58, 0.14], [0.52, 0.24], [0.88, 0.24]], color: ice },
      { pts: [[0.56, 0.14], [0.24, 0.14], [0.2, 0.24], [0.52, 0.24]], color: navy },
      { pts: [[0.26, 0.14], [-0.03, 0.14], [-0.03, 0.24], [0.22, 0.24]], color: royal },
      { pts: [[0.9, 0.64], [0.64, 0.7], [0.74, 0.86], [0.98, 0.78]], color: navy },
      { pts: [[0.18, 0.68], [-0.03, 0.64], [-0.03, 0.86], [0.16, 0.82]], color: ice },
      { pts: [[1.02, 0.7], [0.78, 0.74], [0.86, 0.9], [1.04, 0.82]], color: royal },
      { pts: [[0.62, 0.74], [0.38, 0.78], [0.46, 0.92], [0.7, 0.86]], color: navy },
    ]
    for (const piece of shards) paintShard(board, sidePoly(board, piece.pts), piece.color, white)
    return
  }

  if (view === 'top') {
    const shapes: { pts: [number, number][]; color: string }[] = [
      { pts: [[0.5, 0.998], [0.18, 0.78], [0.32, 0.7], [0.5, 0.86], [0.68, 0.7], [0.82, 0.78]], color: navy },
      { pts: [[0.5, 0.86], [0.12, 0.66], [0.26, 0.58], [0.5, 0.76], [0.74, 0.58], [0.88, 0.66]], color: royal },
      { pts: [[0.5, 0.74], [0.06, 0.54], [0.2, 0.46], [0.5, 0.64], [0.8, 0.46], [0.94, 0.54]], color: ice },
      { pts: [[0.14, 0.7], [0.0, 0.52], [0.12, 0.46], [0.28, 0.64]], color: navy },
      { pts: [[0.86, 0.7], [1.0, 0.52], [0.88, 0.46], [0.72, 0.64]], color: navy },
      { pts: [[0.1, 0.5], [0.0, 0.34], [0.12, 0.28], [0.24, 0.46]], color: royal },
      { pts: [[0.9, 0.5], [1.0, 0.34], [0.88, 0.28], [0.76, 0.46]], color: royal },
      { pts: [[0.14, 0.32], [0.02, 0.16], [0.14, 0.1], [0.28, 0.28]], color: ice },
      { pts: [[0.86, 0.32], [0.98, 0.16], [0.86, 0.1], [0.72, 0.28]], color: ice },
      { pts: [[0.34, 0.46], [0.18, 0.3], [0.3, 0.24], [0.44, 0.4]], color: navy },
      { pts: [[0.66, 0.46], [0.82, 0.3], [0.7, 0.24], [0.56, 0.4]], color: navy },
      { pts: [[0.5, 0.4], [0.34, 0.24], [0.5, 0.14], [0.66, 0.24]], color: royal },
      { pts: [[0.28, 0.2], [0.12, 0.06], [0.24, 0.0], [0.38, 0.16]], color: royal },
      { pts: [[0.72, 0.2], [0.88, 0.06], [0.76, 0.0], [0.62, 0.16]], color: royal },
      { pts: [[0.5, 0.14], [0.34, 0.02], [0.46, 0.0], [0.5, 0.06], [0.54, 0.0], [0.66, 0.02]], color: navy },
    ]
    for (const shape of shapes) paintShard(board, topPoly(board, shape.pts), shape.color, white)
    return
  }

  const front: { pts: [number, number][]; color: string }[] = [
    { pts: [[0.5, 0.98], [0.14, 0.7], [0.28, 0.58], [0.5, 0.8], [0.72, 0.58], [0.86, 0.7]], color: navy },
    { pts: [[0.5, 0.8], [0.06, 0.52], [0.2, 0.4], [0.5, 0.64], [0.8, 0.4], [0.94, 0.52]], color: royal },
    { pts: [[0.5, 0.6], [0.0, 0.32], [0.16, 0.2], [0.5, 0.44], [0.84, 0.2], [1.0, 0.32]], color: ice },
    { pts: [[0.08, 0.42], [-0.02, 0.22], [0.12, 0.12], [0.26, 0.32]], color: navy },
    { pts: [[0.92, 0.42], [1.02, 0.22], [0.88, 0.12], [0.74, 0.32]], color: navy },
    { pts: [[0.22, 0.24], [0.04, 0.06], [0.2, 0.0], [0.38, 0.16]], color: royal },
    { pts: [[0.78, 0.24], [0.96, 0.06], [0.8, 0.0], [0.62, 0.16]], color: royal },
    { pts: [[0.5, 0.22], [0.32, 0.04], [0.5, 0.0], [0.68, 0.04]], color: navy },
  ]
  for (const shape of front) paintShard(board, endPoly(board, shape.pts, false), shape.color, white)

  const rear: { pts: [number, number][]; color: string }[] = [
    { pts: [[0.5, 0.96], [0.12, 0.66], [0.26, 0.54], [0.5, 0.76], [0.74, 0.54], [0.88, 0.66]], color: navy },
    { pts: [[0.5, 0.74], [0.04, 0.46], [0.18, 0.34], [0.5, 0.58], [0.82, 0.34], [0.96, 0.46]], color: royal },
    { pts: [[0.1, 0.4], [-0.02, 0.2], [0.14, 0.1], [0.28, 0.3]], color: ice },
    { pts: [[0.9, 0.4], [1.02, 0.2], [0.86, 0.1], [0.72, 0.3]], color: ice },
    { pts: [[0.24, 0.26], [0.04, 0.06], [0.22, 0.0], [0.4, 0.16]], color: navy },
    { pts: [[0.76, 0.26], [0.96, 0.06], [0.78, 0.0], [0.6, 0.16]], color: navy },
    { pts: [[0.5, 0.24], [0.3, 0.04], [0.5, 0.0], [0.7, 0.04]], color: royal },
  ]
  for (const shape of rear) paintShard(board, endPoly(board, shape.pts, true), shape.color, white)
}

function tiffanyFlame(board: Board): Path2D {
  const path = new Path2D()
  path.moveTo(sx(board, 1.03), sy(board, 0.3))
  path.bezierCurveTo(sx(board, 0.88), sy(board, 0.31), sx(board, 0.8), sy(board, 0.4), sx(board, 0.74), sy(board, 0.54))
  path.bezierCurveTo(sx(board, 0.7), sy(board, 0.42), sx(board, 0.62), sy(board, 0.34), sx(board, 0.54), sy(board, 0.4))
  path.bezierCurveTo(sx(board, 0.48), sy(board, 0.58), sx(board, 0.4), sy(board, 0.68), sx(board, 0.32), sy(board, 0.52))
  path.bezierCurveTo(sx(board, 0.26), sy(board, 0.4), sx(board, 0.18), sy(board, 0.48), sx(board, 0.1), sy(board, 0.66))
  path.bezierCurveTo(sx(board, 0.04), sy(board, 0.78), sx(board, -0.01), sy(board, 0.84), sx(board, -0.03), sy(board, 0.88))
  path.lineTo(sx(board, -0.03), sy(board, 0.56))
  path.bezierCurveTo(sx(board, 0.06), sy(board, 0.5), sx(board, 0.14), sy(board, 0.36), sx(board, 0.24), sy(board, 0.3))
  path.bezierCurveTo(sx(board, 0.34), sy(board, 0.48), sx(board, 0.42), sy(board, 0.36), sx(board, 0.5), sy(board, 0.28))
  path.bezierCurveTo(sx(board, 0.62), sy(board, 0.26), sx(board, 0.74), sy(board, 0.36), sx(board, 0.86), sy(board, 0.28))
  path.bezierCurveTo(sx(board, 0.94), sy(board, 0.26), sx(board, 0.99), sy(board, 0.28), sx(board, 1.03), sy(board, 0.36))
  path.closePath()
  return path
}

function paintTiffany(board: Board, view: LiveryView, colors: DesignColors) {
  const S = board.size
  const silver = colors.primary
  const mint = colors.secondary
  const chrome = colors.accent
  const shadow = '#171b22'
  const mintDeep = darken(mint, 0.22)
  fillRect(board, 0, 0, S, S, silver, TAG.metallic)

  if (view === 'side') {
    const shadowPath = new Path2D()
    shadowPath.moveTo(sx(board, 1.0), sy(board, 0.28))
    shadowPath.bezierCurveTo(sx(board, 0.7), sy(board, 0.3), sx(board, 0.4), sy(board, 0.38), sx(board, 0.02), sy(board, 0.48))
    shadowPath.lineTo(sx(board, -0.02), sy(board, 0.74))
    shadowPath.bezierCurveTo(sx(board, 0.28), sy(board, 0.64), sx(board, 0.58), sy(board, 0.52), sx(board, 0.98), sy(board, 0.4))
    shadowPath.closePath()
    fillPath(board, shadowPath, shadow, TAG.gloss)

    const flame = tiffanyFlame(board)
    fillPath(board, flame, mint, TAG.chrome)
    strokePath(board, flame, chrome, TAG.chrome, Math.max(6, S * 0.008))

    const tongue = (z0: number, z1: number, y0: number, y1: number) => {
      const path = new Path2D()
      path.moveTo(sx(board, z0), sy(board, y0))
      path.bezierCurveTo(sx(board, z0 - 0.04), sy(board, y0 + 0.08), sx(board, (z0 + z1) * 0.5), sy(board, y1), sx(board, z1), sy(board, y1 - 0.04))
      path.bezierCurveTo(sx(board, z1 + 0.04), sy(board, y0 + 0.1), sx(board, z0 - 0.08), sy(board, y0 + 0.04), sx(board, z0 - 0.02), sy(board, y0 + 0.02))
      path.closePath()
      return path
    }
    for (const path of [
      tongue(0.9, 0.62, 0.34, 0.56),
      tongue(0.66, 0.38, 0.36, 0.62),
      tongue(0.42, 0.12, 0.38, 0.68),
    ]) {
      fillPath(board, path, mintDeep, TAG.chrome)
      strokePath(board, path, chrome, TAG.chrome, Math.max(3, S * 0.004))
    }

    const highlight = new Path2D()
    highlight.moveTo(sx(board, 0.92), sy(board, 0.38))
    highlight.bezierCurveTo(sx(board, 0.64), sy(board, 0.43), sx(board, 0.36), sy(board, 0.51), sx(board, 0.06), sy(board, 0.6))
    highlight.lineTo(sx(board, 0.1), sy(board, 0.64))
    highlight.bezierCurveTo(sx(board, 0.38), sy(board, 0.55), sx(board, 0.66), sy(board, 0.47), sx(board, 0.94), sy(board, 0.42))
    highlight.closePath()
    fillPath(board, highlight, chrome, TAG.chrome)

    const kata = `800 ${Math.round(S * 0.19)}px "Noto Sans JP", "Droid Sans Fallback", sans-serif`
    withAspect(board, sx(board, 0.5), sy(board, 0.54), (ctx) => {
      ctx.rotate(-0.08)
      ctx.lineWidth = Math.max(8, S * 0.018)
      ctx.strokeStyle = ctx === board.ctx ? chrome : tagFill(TAG.chrome)
      ctx.fillStyle = ctx === board.ctx ? mint : tagFill(TAG.chrome)
      ctx.font = kata
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (ctx === board.ctx) {
        ctx.strokeStyle = shadow
        ctx.lineWidth = Math.max(12, S * 0.026)
        ctx.strokeText('ドリフト', 0, 0)
        ctx.strokeStyle = chrome
        ctx.lineWidth = Math.max(6, S * 0.012)
        ctx.strokeText('ドリフト', 0, 0)
      }
      ctx.fillText('ドリフト', 0, 0)
    })
    return
  }

  if (view === 'top') {
    const hoodFlame = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.08), ty(board, 0.52))
      path.bezierCurveTo(x(0.28), ty(board, 0.6), x(0.12), ty(board, 0.7), x(0.32), ty(board, 0.78))
      path.bezierCurveTo(x(0.14), ty(board, 0.86), x(0.22), ty(board, 0.94), x(0.06), ty(board, 0.998))
      path.lineTo(x(0.018), ty(board, 0.95))
      path.bezierCurveTo(x(0.14), ty(board, 0.9), x(0.05), ty(board, 0.82), x(0.2), ty(board, 0.74))
      path.bezierCurveTo(x(0.05), ty(board, 0.66), x(0.14), ty(board, 0.58), x(0.04), ty(board, 0.52))
      path.closePath()
      return path
    }
    const shadowFlame = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.12), ty(board, 0.58))
      path.bezierCurveTo(x(0.26), ty(board, 0.7), x(0.12), ty(board, 0.82), x(0.22), ty(board, 0.96))
      path.lineTo(x(0.14), ty(board, 0.97))
      path.bezierCurveTo(x(0.08), ty(board, 0.84), x(0.18), ty(board, 0.72), x(0.08), ty(board, 0.6))
      path.closePath()
      return path
    }
    const chromeVein = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.04), ty(board, 0.58))
      path.bezierCurveTo(x(0.1), ty(board, 0.7), x(0.05), ty(board, 0.82), x(0.03), ty(board, 0.96))
      path.lineTo(x(0.018), ty(board, 0.95))
      path.bezierCurveTo(x(0.035), ty(board, 0.82), x(0.07), ty(board, 0.7), x(0.028), ty(board, 0.58))
      path.closePath()
      return path
    }
    fillPath(board, shadowFlame(1), shadow, TAG.gloss)
    fillPath(board, shadowFlame(-1), shadow, TAG.gloss)
    fillPath(board, hoodFlame(1), mint, TAG.chrome)
    fillPath(board, hoodFlame(-1), mint, TAG.chrome)
    fillPath(board, chromeVein(1), chrome, TAG.chrome)
    fillPath(board, chromeVein(-1), chrome, TAG.chrome)
    strokePath(board, hoodFlame(1), chrome, TAG.chrome, Math.max(2, S * 0.0032))
    strokePath(board, hoodFlame(-1), chrome, TAG.chrome, Math.max(2, S * 0.0032))

    const rearFlame = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.18), ty(board, 0.22))
      path.bezierCurveTo(x(0.34), ty(board, 0.16), x(0.28), ty(board, 0.08), x(0.4), ty(board, 0.02))
      path.lineTo(x(0.28), ty(board, 0.01))
      path.bezierCurveTo(x(0.2), ty(board, 0.08), x(0.26), ty(board, 0.16), x(0.12), ty(board, 0.22))
      path.closePath()
      return path
    }
    fillPath(board, rearFlame(1), mint, TAG.chrome)
    fillPath(board, rearFlame(-1), mint, TAG.chrome)
    strokePath(board, rearFlame(1), chrome, TAG.chrome, Math.max(2, S * 0.003))
    strokePath(board, rearFlame(-1), chrome, TAG.chrome, Math.max(2, S * 0.003))
    return
  }

    const cheek = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => ex(board, 0.5 + side * v)
      path.moveTo(x(0.4), eyFront(board, 0.06))
      path.bezierCurveTo(x(0.48), eyFront(board, 0.18), x(0.36), eyFront(board, 0.32), x(0.44), eyFront(board, 0.48))
      path.lineTo(x(0.32), eyFront(board, 0.5))
      path.bezierCurveTo(x(0.24), eyFront(board, 0.32), x(0.36), eyFront(board, 0.18), x(0.28), eyFront(board, 0.06))
      path.closePath()
      return path
    }
  fillPath(board, cheek(1), mint, TAG.chrome)
  fillPath(board, cheek(-1), mint, TAG.chrome)
  strokePath(board, cheek(1), chrome, TAG.chrome, Math.max(2, S * 0.0034))
  strokePath(board, cheek(-1), chrome, TAG.chrome, Math.max(2, S * 0.0034))

  withAspect(board, ex(board, 0.5), eyFront(board, 0.16), (ctx) => {
    ctx.font = `800 ${S * 0.07}px Montserrat, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = Math.max(6, S * 0.012)
    ctx.strokeStyle = ctx === board.ctx ? shadow : tagFill(TAG.gloss)
    ctx.fillStyle = ctx === board.ctx ? mint : tagFill(TAG.chrome)
    if (ctx === board.ctx) ctx.strokeText('DRIFT', 0, 0)
    ctx.fillText('DRIFT', 0, 0)
  })

  const rearSlash = (side: 1 | -1) =>
    endPoly(
      board,
      side === 1
        ? [
            [0.04, 0.16],
            [0.24, 0.22],
            [0.16, 0.4],
            [0.04, 0.34],
          ]
        : [
            [0.96, 0.16],
            [0.76, 0.22],
            [0.84, 0.4],
            [0.96, 0.34],
          ],
      true,
    )
  fillPath(board, rearSlash(1), mint, TAG.chrome)
  fillPath(board, rearSlash(-1), mint, TAG.chrome)
  strokePath(board, rearSlash(1), chrome, TAG.chrome, Math.max(2, S * 0.0032))
  strokePath(board, rearSlash(-1), chrome, TAG.chrome, Math.max(2, S * 0.0032))
}

function boltPath(board: Board): Path2D {
  const path = new Path2D()
  path.moveTo(sx(board, 1.0), sy(board, 0.36))
  path.lineTo(sx(board, 0.7), sy(board, 0.64))
  path.lineTo(sx(board, 0.82), sy(board, 0.4))
  path.lineTo(sx(board, 0.46), sy(board, 0.58))
  path.lineTo(sx(board, 0.6), sy(board, 0.3))
  path.lineTo(sx(board, 0.0), sy(board, 0.52))
  path.lineTo(sx(board, 0.16), sy(board, 0.24))
  path.lineTo(sx(board, 0.5), sy(board, 0.28))
  path.lineTo(sx(board, 0.36), sy(board, 0.44))
  path.lineTo(sx(board, 0.78), sy(board, 0.3))
  path.lineTo(sx(board, 0.64), sy(board, 0.52))
  path.closePath()
  return path
}

function paintSaetta(board: Board, view: LiveryView, colors: DesignColors) {
  const S = board.size
  const red = colors.primary
  const gold = colors.secondary
  const orange = colors.accent
  const carbon = '#24282e'
  fillRect(board, 0, 0, S, S, red, TAG.gloss)

  if (view === 'side') {
    const bolt = boltPath(board)
    strokePath(board, bolt, '#f7f4ea', TAG.gloss, Math.max(4, S * 0.018))
    strokePath(board, bolt, '#141414', TAG.gloss, Math.max(2, S * 0.007))
    const grad = board.ctx.createLinearGradient(sx(board, 0.86), 0, sx(board, 0.1), 0)
    grad.addColorStop(0, gold)
    grad.addColorStop(0.55, lighten(orange, 0.08))
    grad.addColorStop(1, orange)
    fillGrad(board, bolt, grad, TAG.chrome)
    halftone(
      board,
      bolt,
      darken(red, 0.5),
      Math.min(sx(board, 0.7), sx(board, 0.04)),
      sy(board, 0.6),
      Math.max(sx(board, 0.7), sx(board, 0.04)),
      sy(board, 0.26),
      (x) => {
        const rear = (x - sx(board, 0.46)) / Math.max(1, sx(board, 0.04) - sx(board, 0.46))
        return Math.max(0, Math.min(1, rear))
      },
    )
    const cx = sx(board, 0.5)
    const cy = sy(board, 0.43)
    withAspect(board, cx, cy, (ctx) => {
      ctx.rotate(-0.16)
      ctx.font = `italic 800 ${S * 0.22}px Montserrat, Impact, sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.lineWidth = Math.max(3, S * 0.01)
      ctx.strokeStyle = '#141414'
      if (ctx === board.ctx) ctx.strokeText('95', 0, 0)
      ctx.fillStyle = ctx === board.ctx ? '#f7f4ea' : tagFill(TAG.gloss)
      ctx.fillText('95', 0, 0)
    })
    return
  }

  if (view === 'top') {
    const hood = new Path2D()
    hood.moveTo(tx(board, 0.16), ty(board, 0.58))
    hood.bezierCurveTo(tx(board, 0.18), ty(board, 0.8), tx(board, 0.3), ty(board, 0.97), tx(board, 0.5), ty(board, 0.999))
    hood.bezierCurveTo(tx(board, 0.7), ty(board, 0.97), tx(board, 0.82), ty(board, 0.8), tx(board, 0.84), ty(board, 0.58))
    hood.lineTo(tx(board, 0.72), ty(board, 0.56))
    hood.bezierCurveTo(tx(board, 0.58), ty(board, 0.66), tx(board, 0.42), ty(board, 0.66), tx(board, 0.28), ty(board, 0.56))
    hood.closePath()
    carbonPanel(board, hood, carbon)
    drawCrest(board, tx(board, 0.5), ty(board, 0.8), S * 0.175, S * 0.15, gold, red)

    const bolt = topPoly(board, [
      [0.18, 0.58],
      [0.3, 0.5],
      [0.24, 0.46],
      [0.34, 0.36],
      [0.22, 0.4],
      [0.14, 0.28],
      [0.2, 0.42],
      [0.12, 0.48],
    ])
    const grad = board.ctx.createLinearGradient(tx(board, 0.12), 0, tx(board, 0.34), 0)
    grad.addColorStop(0, gold)
    grad.addColorStop(1, orange)
    fillGrad(board, bolt, grad, TAG.chrome)
    return
  }

  fillRect(board, 0, 0, S, S * 0.5, red, TAG.gloss)
  fillRect(board, 0, S * 0.5, S, S * 0.5, red, TAG.gloss)
  const hoodLip = endPoly(
    board,
    [
      [0.16, 0.46],
      [0.84, 0.46],
      [0.76, 0.64],
      [0.24, 0.64],
    ],
    false,
  )
  carbonPanel(board, hoodLip, carbon)
  fillPath(
    board,
    endPoly(
      board,
      [
        [0.04, 0.16],
        [0.18, 0.2],
        [0.12, 0.34],
        [0.04, 0.28],
      ],
      true,
    ),
    orange,
    TAG.chrome,
  )
  fillPath(
    board,
    endPoly(
      board,
      [
        [0.96, 0.16],
        [0.82, 0.2],
        [0.88, 0.34],
        [0.96, 0.28],
      ],
      true,
    ),
    orange,
    TAG.chrome,
  )

  const frontBolt = (side: 1 | -1) =>
    endPoly(
      board,
      side === 1
        ? [
            [0.08, 0.18],
            [0.22, 0.28],
            [0.16, 0.22],
            [0.3, 0.34],
            [0.18, 0.3],
            [0.28, 0.42],
            [0.12, 0.32],
            [0.2, 0.24],
          ]
        : [
            [0.92, 0.18],
            [0.78, 0.28],
            [0.84, 0.22],
            [0.7, 0.34],
            [0.82, 0.3],
            [0.72, 0.42],
            [0.88, 0.32],
            [0.8, 0.24],
          ],
      false,
    )
  fillPath(board, frontBolt(1), gold, TAG.chrome)
  fillPath(board, frontBolt(-1), gold, TAG.chrome)
  strokePath(board, frontBolt(1), '#f7f4ea', TAG.gloss, Math.max(2, S * 0.004))
  strokePath(board, frontBolt(-1), '#f7f4ea', TAG.gloss, Math.max(2, S * 0.004))
}

function paintView(board: Board, design: LiveryId, view: LiveryView, colors: DesignColors) {
  if (design === 'amgF1') paintAmg(board, view, colors)
  else if (design === 'pandemGeo') paintPandem(board, view, colors)
  else if (design === 'tiffanyDrift') paintTiffany(board, view, colors)
  else paintSaetta(board, view, colors)
}

function pack(color: HTMLCanvasElement, rough: HTMLCanvasElement): Uint8Array {
  const S = color.width
  const cctx = color.getContext('2d')
  const rctx = rough.getContext('2d')
  if (!cctx || !rctx) throw new Error('Canvas 2D unavailable')
  const c = cctx.getImageData(0, 0, S, S).data
  const r = rctx.getImageData(0, 0, S, S).data
  const out = new Uint8Array(S * S * 4)
  for (let y = 0; y < S; y += 1) {
    const srcY = S - 1 - y
    for (let x = 0; x < S; x += 1) {
      const s = (srcY * S + x) * 4
      const o = (y * S + x) * 4
      out[o] = c[s]
      out[o + 1] = c[s + 1]
      out[o + 2] = c[s + 2]
      out[o + 3] = r[s]
    }
  }
  return out
}

export function defaultLiveryAspect(): LiveryAspect {
  return { side: 4.58 / 1.41, top: 4.58 / 1.89, ends: 1.89 / 1.41 }
}

export function renderLiveryProjection(
  design: LiveryId,
  view: LiveryView,
  colors: DesignColors,
  size = LIVERY_SIZE,
  aspect = defaultLiveryAspect(),
): Uint8Array {
  const stretchX = view === 'top' ? Math.max(aspect[view], 0.35) : 1 / Math.max(aspect[view], 0.35)
  const board = createBoard(size, true, aspect[view], stretchX)
  paintView(board, design, view, colors)
  if (!board.roughCanvas) throw new Error('Rough canvas missing')
  return pack(board.color, board.roughCanvas)
}

export function paintLiveryPreview(
  canvas: HTMLCanvasElement,
  design: LiveryId,
  view: LiveryView,
  colors: DesignColors,
) {
  const aspect = defaultLiveryAspect()
  const stretchX = view === 'top' ? Math.max(aspect[view], 0.35) : 1 / Math.max(aspect[view], 0.35)
  const board = createBoard(canvas.width, false, aspect[view], stretchX)
  paintView(board, design, view, colors)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(board.color, 0, 0, canvas.width, canvas.height)
}

export function paintDesignThumb(canvas: HTMLCanvasElement, design: DesignId, colors: DesignColors) {
  const size = canvas.width
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  if (isLiveryDesign(design)) {
    const sideAspect = defaultLiveryAspect().side
    const board = createBoard(Math.max(size, 640), false, sideAspect, 1 / Math.max(sideAspect, 0.35))
    paintView(board, design, 'side', colors)
    const top = sy(board, 0.86)
    const height = sy(board, 0.08) - top
    ctx.drawImage(board.color, 0, top, board.size, height, 0, 0, canvas.width, canvas.height)
    return
  }
  if (design === 'splitHalf') {
    ctx.fillStyle = colors.primary
    ctx.fillRect(0, 0, size / 2, canvas.height)
    ctx.fillStyle = colors.secondary
    ctx.fillRect(size / 2, 0, size / 2, canvas.height)
    return
  }
  if (design === 'starlight') {
    const grad = ctx.createLinearGradient(0, 0, size, canvas.height)
    grad.addColorStop(0, colors.primary)
    grad.addColorStop(1, darken(colors.accent, 0.2))
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, canvas.height)
    ctx.fillStyle = colors.secondary
    for (let i = 0; i < 46; i += 1) {
      const x = ((i * 73) % 97) / 97 * size
      const y = ((i * 41) % 89) / 89 * canvas.height
      const r = 0.6 + (i % 4) * 0.45
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}
