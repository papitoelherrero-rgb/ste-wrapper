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

interface Board {
  size: number
  ctx: CanvasRenderingContext2D
  rough: CanvasRenderingContext2D | null
  color: HTMLCanvasElement
  roughCanvas: HTMLCanvasElement | null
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

function createBoard(size: number, withRough: boolean): Board {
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
  return { size, ctx, rough, color, roughCanvas }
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

function starPath(cx: number, cy: number, r: number): Path2D {
  const path = new Path2D()
  for (let i = 0; i < 3; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI * 2) / 3
    const tipX = cx + Math.cos(angle) * r
    const tipY = cy + Math.sin(angle) * r
    const left = angle + 0.42
    const right = angle - 0.42
    path.moveTo(tipX, tipY)
    path.lineTo(cx + Math.cos(left) * r * 0.2, cy + Math.sin(left) * r * 0.2)
    path.lineTo(cx, cy)
    path.lineTo(cx + Math.cos(right) * r * 0.2, cy + Math.sin(right) * r * 0.2)
    path.closePath()
  }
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
  const { ctx } = board
  const outer = new Path2D()
  outer.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2)
  fillPath(board, outer, '#f4f1e8', TAG.gloss)
  const goldRing = new Path2D()
  goldRing.ellipse(cx, cy, rw * 0.9, rh * 0.88, 0, 0, Math.PI * 2)
  fillPath(board, goldRing, gold, TAG.chrome)
  const inner = new Path2D()
  inner.ellipse(cx, cy, rw * 0.72, rh * 0.68, 0, 0, Math.PI * 2)
  fillPath(board, inner, darken(red, 0.18), TAG.gloss)
  ctx.fillStyle = '#f7f4ea'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `700 ${rh * 0.42}px Montserrat, sans-serif`
  ctx.fillText('STE', cx, cy - rh * 0.1)
  ctx.fillStyle = gold
  ctx.font = `700 ${rh * 0.24}px Montserrat, sans-serif`
  ctx.fillText('95', cx, cy + rh * 0.3)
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
      ring.arc(x, y, radius * 1.12, 0, Math.PI * 2)
      strokePath(board, ring, color, TAG.gloss, Math.max(1.4, radius * 0.12))
      fillPath(board, starPath(x, y, radius * 0.86), color, TAG.gloss)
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
  const star = '#f3f7fa'
  const mintHi = lighten(mint, 0.32)
  const mintDeep = darken(mint, 0.16)

  if (view === 'side') {
    fillRect(board, 0, 0, S, S, base, TAG.satin)

    const rear = new Path2D()
    rear.moveTo(sx(board, -0.02), sy(board, 0.22))
    rear.lineTo(sx(board, 0.4), sy(board, 0.24))
    rear.bezierCurveTo(sx(board, 0.38), sy(board, 0.4), sx(board, 0.28), sy(board, 0.54), sx(board, 0.14), sy(board, 0.66))
    rear.lineTo(sx(board, -0.02), sy(board, 0.74))
    rear.closePath()
    fillPath(board, rear, black, TAG.gloss)
    paintStars(board, rear, star, sx(board, 0.32), sy(board, 0.34), 5, 3, S * 0.07, S * 0.038)

    const swoosh = new Path2D()
    swoosh.moveTo(sx(board, 1.05), sy(board, 0.255))
    swoosh.bezierCurveTo(sx(board, 0.8), sy(board, 0.27), sx(board, 0.6), sy(board, 0.31), sx(board, 0.46), sy(board, 0.37))
    swoosh.bezierCurveTo(sx(board, 0.32), sy(board, 0.44), sx(board, 0.22), sy(board, 0.54), sx(board, 0.12), sy(board, 0.64))
    swoosh.bezierCurveTo(sx(board, 0.04), sy(board, 0.71), sx(board, -0.01), sy(board, 0.75), sx(board, -0.04), sy(board, 0.78))
    swoosh.lineTo(sx(board, -0.04), sy(board, 0.56))
    swoosh.bezierCurveTo(sx(board, 0.04), sy(board, 0.54), sx(board, 0.12), sy(board, 0.47), sx(board, 0.22), sy(board, 0.4))
    swoosh.bezierCurveTo(sx(board, 0.34), sy(board, 0.33), sx(board, 0.52), sy(board, 0.3), sx(board, 0.74), sy(board, 0.335))
    swoosh.lineTo(sx(board, 1.05), sy(board, 0.37))
    swoosh.closePath()
    fillPath(board, swoosh, mint, TAG.chrome)
    strokePath(board, swoosh, mintHi, TAG.chrome, Math.max(2, S * 0.0028))

    const darkStar = (z: number, y: number, r: number) => {
      const ring = new Path2D()
      ring.arc(sx(board, z), sy(board, y), r * 1.12, 0, Math.PI * 2)
      strokePath(board, ring, '#12352e', TAG.gloss, Math.max(1.4, r * 0.12))
      fillPath(board, starPath(sx(board, z), sy(board, y), r * 0.86), '#12352e', TAG.gloss)
    }
    darkStar(0.16, 0.58, S * 0.028)
    darkStar(0.1, 0.64, S * 0.026)
    darkStar(0.04, 0.69, S * 0.024)

    const pinstripe = new Path2D()
    pinstripe.moveTo(sx(board, 1.02), sy(board, 0.4))
    pinstripe.bezierCurveTo(sx(board, 0.72), sy(board, 0.42), sx(board, 0.52), sy(board, 0.46), sx(board, 0.4), sy(board, 0.52))
    pinstripe.bezierCurveTo(sx(board, 0.32), sy(board, 0.56), sx(board, 0.26), sy(board, 0.62), sx(board, 0.18), sy(board, 0.66))
    pinstripe.lineTo(sx(board, 0.2), sy(board, 0.62))
    pinstripe.bezierCurveTo(sx(board, 0.3), sy(board, 0.56), sx(board, 0.38), sy(board, 0.5), sx(board, 0.48), sy(board, 0.46))
    pinstripe.bezierCurveTo(sx(board, 0.66), sy(board, 0.42), sx(board, 0.84), sy(board, 0.41), sx(board, 1.02), sy(board, 0.415))
    pinstripe.closePath()
    fillPath(board, pinstripe, mintDeep, TAG.chrome)

    const rocker = new Path2D()
    rocker.moveTo(sx(board, 0.96), sy(board, 0.248))
    rocker.lineTo(sx(board, 0.42), sy(board, 0.255))
    rocker.lineTo(sx(board, 0.42), sy(board, 0.278))
    rocker.lineTo(sx(board, 0.96), sy(board, 0.272))
    rocker.closePath()
    fillPath(board, rocker, mint, TAG.chrome)
    return
  }

  if (view === 'top') {
    fillRect(board, 0, 0, S, S, base, TAG.satin)

    const tail = topPoly(board, [
      [0.04, 0.0],
      [0.96, 0.0],
      [0.96, 0.26],
      [0.04, 0.26],
    ])
    fillPath(board, tail, black, TAG.gloss)
    paintStars(board, tail, star, tx(board, 0.1), ty(board, 0.22), 7, 3, S * 0.12, S * 0.038)

    const hood = new Path2D()
    hood.moveTo(tx(board, 0.34), ty(board, 0.6))
    hood.bezierCurveTo(tx(board, 0.36), ty(board, 0.78), tx(board, 0.42), ty(board, 0.93), tx(board, 0.5), ty(board, 0.995))
    hood.bezierCurveTo(tx(board, 0.58), ty(board, 0.93), tx(board, 0.64), ty(board, 0.78), tx(board, 0.66), ty(board, 0.6))
    hood.closePath()
    fillPath(board, hood, black, TAG.gloss)

    const blade = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.05), ty(board, 0.99))
      path.bezierCurveTo(x(0.16), ty(board, 0.94), x(0.28), ty(board, 0.82), x(0.36), ty(board, 0.62))
      path.lineTo(x(0.26), ty(board, 0.6))
      path.bezierCurveTo(x(0.2), ty(board, 0.76), x(0.12), ty(board, 0.9), x(0.03), ty(board, 0.95))
      path.closePath()
      return path
    }
    fillPath(board, blade(1), mint, TAG.chrome)
    fillPath(board, blade(-1), mint, TAG.chrome)
    strokePath(board, blade(1), mintHi, TAG.chrome, Math.max(2, S * 0.0024))
    strokePath(board, blade(-1), mintHi, TAG.chrome, Math.max(2, S * 0.0024))

    const roofMint = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.28), ty(board, 0.56))
      path.bezierCurveTo(x(0.36), ty(board, 0.44), x(0.38), ty(board, 0.3), x(0.32), ty(board, 0.18))
      path.lineTo(x(0.24), ty(board, 0.2))
      path.bezierCurveTo(x(0.3), ty(board, 0.34), x(0.28), ty(board, 0.46), x(0.22), ty(board, 0.56))
      path.closePath()
      return path
    }
    fillPath(board, roofMint(1), mint, TAG.chrome)
    fillPath(board, roofMint(-1), mint, TAG.chrome)

    const dot = new Path2D()
    dot.arc(tx(board, 0.5), ty(board, 0.945), S * 0.018, 0, Math.PI * 2)
    fillPath(board, dot, mint, TAG.chrome)
    return
  }

  fillRect(board, 0, 0, S, S * 0.5, base, TAG.satin)
  fillRect(board, 0, S * 0.5, S, S * 0.5, black, TAG.gloss)

  const noseBand = endPoly(
    board,
    [
      [0.1, 0.36],
      [0.9, 0.36],
      [0.86, 0.5],
      [0.14, 0.5],
    ],
    false,
  )
  fillPath(board, noseBand, black, TAG.gloss)

  const nose = new Path2D()
  nose.arc(ex(board, 0.5), eyFront(board, 0.455), S * 0.02, 0, Math.PI * 2)
  fillPath(board, nose, mint, TAG.chrome)

  const cheek = (side: 1 | -1) => {
    const path = new Path2D()
    const x = (v: number) => ex(board, 0.5 + side * v)
    path.moveTo(x(0.48), eyFront(board, 0.1))
    path.bezierCurveTo(x(0.42), eyFront(board, 0.22), x(0.34), eyFront(board, 0.34), x(0.28), eyFront(board, 0.46))
    path.lineTo(x(0.38), eyFront(board, 0.42))
    path.bezierCurveTo(x(0.44), eyFront(board, 0.28), x(0.46), eyFront(board, 0.16), x(0.48), eyFront(board, 0.1))
    path.closePath()
    return path
  }
  fillPath(board, cheek(1), mint, TAG.chrome)
  fillPath(board, cheek(-1), mint, TAG.chrome)

  const rearFace = new Path2D()
  rearFace.rect(0, S * 0.5, S, S * 0.5)
  paintStars(board, rearFace, star, ex(board, 0.08), eyRear(board, 0.78), 7, 4, S * 0.12, S * 0.036)

  const corner = (side: 1 | -1) =>
    endPoly(
      board,
      side === 1
        ? [
            [0.0, 0.1],
            [0.24, 0.1],
            [0.14, 0.32],
            [0.0, 0.26],
          ]
        : [
            [1.0, 0.1],
            [0.76, 0.1],
            [0.86, 0.32],
            [1.0, 0.26],
          ],
      true,
    )
  fillPath(board, corner(1), mint, TAG.chrome)
  fillPath(board, corner(-1), mint, TAG.chrome)
}

function paintPandem(board: Board, view: LiveryView, colors: DesignColors) {
  const white = colors.primary
  const royal = colors.secondary
  const navy = colors.accent
  const ice = '#88C6F0'
  fillRect(board, 0, 0, board.size, board.size, white, TAG.gloss)

  const sidePieces: { pts: [number, number][]; color: string }[] = [
    { pts: [[1.05, 0.26], [0.86, 0.27], [0.78, 0.4], [0.94, 0.46], [1.05, 0.38]], color: navy },
    { pts: [[1.02, 0.44], [0.84, 0.4], [0.76, 0.54], [0.94, 0.6], [1.04, 0.52]], color: royal },
    { pts: [[0.9, 0.26], [0.72, 0.25], [0.66, 0.34], [0.84, 0.36]], color: ice },
    { pts: [[0.74, 0.28], [0.56, 0.27], [0.5, 0.38], [0.68, 0.4]], color: royal },
    { pts: [[0.78, 0.5], [0.58, 0.44], [0.5, 0.58], [0.7, 0.64], [0.84, 0.54]], color: navy },
    { pts: [[0.62, 0.27], [0.44, 0.26], [0.38, 0.36], [0.56, 0.38]], color: ice },
    { pts: [[0.54, 0.4], [0.34, 0.36], [0.26, 0.52], [0.46, 0.58], [0.58, 0.48]], color: royal },
    { pts: [[0.42, 0.56], [0.22, 0.52], [0.16, 0.68], [0.36, 0.72], [0.48, 0.62]], color: navy },
    { pts: [[0.34, 0.27], [0.14, 0.26], [0.08, 0.38], [0.28, 0.4]], color: ice },
    { pts: [[0.28, 0.42], [0.08, 0.38], [0.0, 0.54], [0.18, 0.6], [0.32, 0.5]], color: navy },
    { pts: [[0.2, 0.58], [0.0, 0.54], [-0.02, 0.7], [0.16, 0.74]], color: royal },
    { pts: [[1.02, 0.62], [0.84, 0.66], [0.9, 0.74], [1.04, 0.7]], color: ice },
    { pts: [[0.68, 0.66], [0.48, 0.7], [0.54, 0.76], [0.74, 0.72]], color: royal },
    { pts: [[0.12, 0.26], [-0.02, 0.25], [-0.02, 0.34], [0.08, 0.36]], color: ice },
    { pts: [[0.96, 0.34], [0.8, 0.32], [0.76, 0.4], [0.92, 0.42]], color: ice },
  ]
  const chevrons: { pts: [number, number][]; color: string }[] = [
    { pts: [[0.92, 0.44], [0.7, 0.6], [0.8, 0.6], [0.58, 0.44], [0.8, 0.28], [0.7, 0.28]], color: ice },
    { pts: [[0.64, 0.46], [0.4, 0.64], [0.5, 0.64], [0.26, 0.46], [0.5, 0.28], [0.4, 0.28]], color: navy },
    { pts: [[0.36, 0.46], [0.12, 0.62], [0.22, 0.62], [-0.02, 0.46], [0.22, 0.3], [0.12, 0.3]], color: royal },
  ]

  if (view === 'side') {
    for (const piece of sidePieces) fillPath(board, sidePoly(board, piece.pts), piece.color, TAG.gloss)
    for (const piece of chevrons) {
      fillPath(board, sidePoly(board, piece.pts), piece.color, TAG.gloss)
      strokePath(board, sidePoly(board, piece.pts), white, TAG.gloss, Math.max(2, board.size * 0.003))
    }
    return
  }

  if (view === 'top') {
    const shapes: { pts: [number, number][]; color: string }[] = [
      { pts: [[0.5, 0.995], [0.28, 0.82], [0.38, 0.78], [0.5, 0.9], [0.62, 0.78], [0.72, 0.82]], color: navy },
      { pts: [[0.5, 0.9], [0.22, 0.72], [0.32, 0.68], [0.5, 0.8], [0.68, 0.68], [0.78, 0.72]], color: royal },
      { pts: [[0.5, 0.8], [0.16, 0.62], [0.26, 0.58], [0.5, 0.7], [0.74, 0.58], [0.84, 0.62]], color: ice },
      { pts: [[0.18, 0.74], [0.02, 0.58], [0.12, 0.52], [0.28, 0.68]], color: navy },
      { pts: [[0.82, 0.74], [0.98, 0.58], [0.88, 0.52], [0.72, 0.68]], color: navy },
      { pts: [[0.14, 0.56], [0.0, 0.4], [0.1, 0.34], [0.24, 0.5]], color: royal },
      { pts: [[0.86, 0.56], [1.0, 0.4], [0.9, 0.34], [0.76, 0.5]], color: royal },
      { pts: [[0.16, 0.38], [0.02, 0.22], [0.12, 0.16], [0.28, 0.32]], color: ice },
      { pts: [[0.84, 0.38], [0.98, 0.22], [0.88, 0.16], [0.72, 0.32]], color: ice },
      { pts: [[0.34, 0.48], [0.22, 0.36], [0.32, 0.3], [0.44, 0.42]], color: navy },
      { pts: [[0.66, 0.48], [0.78, 0.36], [0.68, 0.3], [0.56, 0.42]], color: navy },
      { pts: [[0.5, 0.42], [0.38, 0.3], [0.5, 0.22], [0.62, 0.3]], color: royal },
      { pts: [[0.28, 0.22], [0.16, 0.1], [0.26, 0.04], [0.38, 0.16]], color: royal },
      { pts: [[0.72, 0.22], [0.84, 0.1], [0.74, 0.04], [0.62, 0.16]], color: royal },
      { pts: [[0.5, 0.16], [0.36, 0.06], [0.44, 0.01], [0.5, 0.08], [0.56, 0.01], [0.64, 0.06]], color: navy },
      { pts: [[0.22, 0.08], [0.08, 0.0], [0.18, 0.0], [0.3, 0.06]], color: ice },
      { pts: [[0.78, 0.08], [0.92, 0.0], [0.82, 0.0], [0.7, 0.06]], color: ice },
    ]
    for (const shape of shapes) fillPath(board, topPoly(board, shape.pts), shape.color, TAG.gloss)
    return
  }

  const front: { pts: [number, number][]; color: string }[] = [
    { pts: [[0.5, 0.86], [0.26, 0.64], [0.36, 0.58], [0.5, 0.72], [0.64, 0.58], [0.74, 0.64]], color: navy },
    { pts: [[0.5, 0.7], [0.18, 0.48], [0.28, 0.42], [0.5, 0.56], [0.72, 0.42], [0.82, 0.48]], color: royal },
    { pts: [[0.5, 0.54], [0.12, 0.32], [0.22, 0.26], [0.5, 0.42], [0.78, 0.26], [0.88, 0.32]], color: ice },
    { pts: [[0.14, 0.42], [0.02, 0.26], [0.12, 0.18], [0.26, 0.34]], color: navy },
    { pts: [[0.86, 0.42], [0.98, 0.26], [0.88, 0.18], [0.74, 0.34]], color: navy },
    { pts: [[0.32, 0.28], [0.18, 0.14], [0.28, 0.08], [0.42, 0.22]], color: royal },
    { pts: [[0.68, 0.28], [0.82, 0.14], [0.72, 0.08], [0.58, 0.22]], color: royal },
    { pts: [[0.5, 0.28], [0.36, 0.14], [0.5, 0.04], [0.64, 0.14]], color: navy },
  ]
  for (const shape of front) fillPath(board, endPoly(board, shape.pts, false), shape.color, TAG.gloss)

  const rear: { pts: [number, number][]; color: string }[] = [
    { pts: [[0.5, 0.78], [0.24, 0.56], [0.34, 0.5], [0.5, 0.66], [0.66, 0.5], [0.76, 0.56]], color: navy },
    { pts: [[0.5, 0.62], [0.16, 0.4], [0.26, 0.34], [0.5, 0.5], [0.74, 0.34], [0.84, 0.4]], color: royal },
    { pts: [[0.16, 0.44], [0.02, 0.28], [0.12, 0.2], [0.28, 0.36]], color: ice },
    { pts: [[0.84, 0.44], [0.98, 0.28], [0.88, 0.2], [0.72, 0.36]], color: ice },
    { pts: [[0.3, 0.28], [0.16, 0.14], [0.26, 0.08], [0.4, 0.22]], color: navy },
    { pts: [[0.7, 0.28], [0.84, 0.14], [0.74, 0.08], [0.6, 0.22]], color: navy },
    { pts: [[0.5, 0.32], [0.34, 0.18], [0.5, 0.06], [0.66, 0.18]], color: royal },
  ]
  for (const shape of rear) fillPath(board, endPoly(board, shape.pts, true), shape.color, TAG.gloss)
}

function tiffanyTongue(board: Board, zFront: number, zRear: number, yBase: number, yTip: number): Path2D {
  const path = new Path2D()
  const tipZ = zRear + (zFront - zRear) * 0.18
  path.moveTo(sx(board, zFront), sy(board, yBase))
  path.lineTo(sx(board, zFront - 0.02), sy(board, yBase + (yTip - yBase) * 0.42))
  path.lineTo(sx(board, tipZ), sy(board, yTip))
  path.lineTo(sx(board, tipZ - 0.06), sy(board, yBase + (yTip - yBase) * 0.38))
  path.lineTo(sx(board, zRear), sy(board, yBase + 0.015))
  path.quadraticCurveTo(sx(board, (zFront + zRear) * 0.5), sy(board, yBase - 0.02), sx(board, zFront), sy(board, yBase))
  path.closePath()
  return path
}

function tiffanyFlame(board: Board): Path2D {
  const path = new Path2D()
  path.moveTo(sx(board, 1.04), sy(board, 0.25))
  path.lineTo(sx(board, 0.88), sy(board, 0.27))
  path.lineTo(sx(board, 0.8), sy(board, 0.46))
  path.lineTo(sx(board, 0.7), sy(board, 0.34))
  path.lineTo(sx(board, 0.6), sy(board, 0.32))
  path.lineTo(sx(board, 0.52), sy(board, 0.54))
  path.lineTo(sx(board, 0.4), sy(board, 0.38))
  path.lineTo(sx(board, 0.28), sy(board, 0.36))
  path.lineTo(sx(board, 0.16), sy(board, 0.62))
  path.lineTo(sx(board, 0.02), sy(board, 0.46))
  path.lineTo(sx(board, -0.04), sy(board, 0.68))
  path.lineTo(sx(board, -0.04), sy(board, 0.48))
  path.lineTo(sx(board, 0.1), sy(board, 0.4))
  path.lineTo(sx(board, 0.22), sy(board, 0.32))
  path.lineTo(sx(board, 0.36), sy(board, 0.42))
  path.lineTo(sx(board, 0.48), sy(board, 0.3))
  path.lineTo(sx(board, 0.64), sy(board, 0.28))
  path.lineTo(sx(board, 0.78), sy(board, 0.36))
  path.lineTo(sx(board, 0.9), sy(board, 0.27))
  path.lineTo(sx(board, 1.04), sy(board, 0.33))
  path.closePath()
  return path
}

function paintTiffany(board: Board, view: LiveryView, colors: DesignColors) {
  const S = board.size
  const silver = colors.primary
  const mint = colors.secondary
  const chrome = colors.accent
  const shadow = '#1e232a'
  const mintDeep = darken(mint, 0.18)
  fillRect(board, 0, 0, S, S, silver, TAG.metallic)

  if (view === 'side') {
    const shadowPath = new Path2D()
    shadowPath.moveTo(sx(board, 1.0), sy(board, 0.25))
    shadowPath.bezierCurveTo(sx(board, 0.72), sy(board, 0.28), sx(board, 0.42), sy(board, 0.36), sx(board, 0.0), sy(board, 0.44))
    shadowPath.lineTo(sx(board, -0.02), sy(board, 0.66))
    shadowPath.bezierCurveTo(sx(board, 0.28), sy(board, 0.58), sx(board, 0.58), sy(board, 0.48), sx(board, 0.98), sy(board, 0.38))
    shadowPath.closePath()
    fillPath(board, shadowPath, shadow, TAG.gloss)

    const lower = new Path2D()
    lower.moveTo(sx(board, 0.9), sy(board, 0.248))
    lower.bezierCurveTo(sx(board, 0.64), sy(board, 0.255), sx(board, 0.38), sy(board, 0.28), sx(board, 0.1), sy(board, 0.275))
    lower.lineTo(sx(board, 0.2), sy(board, 0.34))
    lower.bezierCurveTo(sx(board, 0.44), sy(board, 0.32), sx(board, 0.68), sy(board, 0.29), sx(board, 0.92), sy(board, 0.29))
    lower.closePath()
    fillPath(board, lower, mintDeep, TAG.chrome)

    const flame = tiffanyFlame(board)
    fillPath(board, flame, mint, TAG.chrome)
    strokePath(board, flame, chrome, TAG.chrome, Math.max(4, S * 0.007))

    const tongues = [
      tiffanyTongue(board, 0.94, 0.64, 0.29, 0.52),
      tiffanyTongue(board, 0.72, 0.42, 0.31, 0.58),
      tiffanyTongue(board, 0.48, 0.18, 0.33, 0.64),
      tiffanyTongue(board, 0.26, -0.03, 0.36, 0.7),
    ]
    for (const tongue of tongues) {
      fillPath(board, tongue, mint, TAG.chrome)
      strokePath(board, tongue, chrome, TAG.chrome, Math.max(3, S * 0.005))
    }

    const highlight = new Path2D()
    highlight.moveTo(sx(board, 0.9), sy(board, 0.32))
    highlight.bezierCurveTo(sx(board, 0.62), sy(board, 0.38), sx(board, 0.34), sy(board, 0.46), sx(board, 0.04), sy(board, 0.54))
    highlight.lineTo(sx(board, 0.1), sy(board, 0.6))
    highlight.bezierCurveTo(sx(board, 0.38), sy(board, 0.5), sx(board, 0.66), sy(board, 0.42), sx(board, 0.92), sy(board, 0.36))
    highlight.closePath()
    fillPath(board, highlight, chrome, TAG.chrome)

    const kata = '800 ' + Math.round(S * 0.13) + 'px "Noto Sans JP", "Droid Sans Fallback", "WenQuanYi Micro Hei", sans-serif'
    const ctx = board.ctx
    ctx.save()
    ctx.translate(sx(board, 0.34), sy(board, 0.5))
    ctx.rotate(-0.1)
    ctx.lineWidth = Math.max(6, S * 0.014)
    ctx.strokeStyle = shadow
    ctx.fillStyle = mint
    ctx.font = kata
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.strokeText('ドリフト', 0, 0)
    ctx.fillText('ドリフト', 0, 0)
    ctx.restore()
    if (board.rough) {
      board.rough.save()
      board.rough.translate(sx(board, 0.34), sy(board, 0.5))
      board.rough.rotate(-0.1)
      board.rough.fillStyle = tagFill(TAG.chrome)
      board.rough.font = kata
      board.rough.textAlign = 'center'
      board.rough.textBaseline = 'middle'
      board.rough.fillText('ドリフト', 0, 0)
      board.rough.restore()
    }
    return
  }

  if (view === 'top') {
    const hoodFlame = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.1), ty(board, 0.56))
      path.bezierCurveTo(x(0.26), ty(board, 0.66), x(0.14), ty(board, 0.74), x(0.3), ty(board, 0.82))
      path.bezierCurveTo(x(0.16), ty(board, 0.88), x(0.32), ty(board, 0.94), x(0.14), ty(board, 0.995))
      path.lineTo(x(0.04), ty(board, 0.95))
      path.bezierCurveTo(x(0.18), ty(board, 0.88), x(0.04), ty(board, 0.8), x(0.18), ty(board, 0.72))
      path.bezierCurveTo(x(0.04), ty(board, 0.66), x(0.16), ty(board, 0.6), x(0.06), ty(board, 0.56))
      path.closePath()
      return path
    }
    const shadowFlame = (side: 1 | -1) => {
      const path = new Path2D()
      const x = (v: number) => tx(board, 0.5 + side * v)
      path.moveTo(x(0.16), ty(board, 0.6))
      path.bezierCurveTo(x(0.3), ty(board, 0.72), x(0.22), ty(board, 0.84), x(0.32), ty(board, 0.96))
      path.lineTo(x(0.24), ty(board, 0.98))
      path.bezierCurveTo(x(0.16), ty(board, 0.84), x(0.24), ty(board, 0.72), x(0.12), ty(board, 0.62))
      path.closePath()
      return path
    }
    fillPath(board, shadowFlame(1), shadow, TAG.gloss)
    fillPath(board, shadowFlame(-1), shadow, TAG.gloss)
    fillPath(board, hoodFlame(1), mint, TAG.chrome)
    fillPath(board, hoodFlame(-1), mint, TAG.chrome)
    strokePath(board, hoodFlame(1), chrome, TAG.chrome, Math.max(1.6, S * 0.0034))
    strokePath(board, hoodFlame(-1), chrome, TAG.chrome, Math.max(1.6, S * 0.0034))
    return
  }

  const cheek = (side: 1 | -1) => {
    const path = new Path2D()
    const x = (v: number) => ex(board, 0.5 + side * v)
    path.moveTo(x(0.3), eyFront(board, 0.16))
    path.bezierCurveTo(x(0.38), eyFront(board, 0.28), x(0.32), eyFront(board, 0.4), x(0.4), eyFront(board, 0.54))
    path.lineTo(x(0.3), eyFront(board, 0.56))
    path.bezierCurveTo(x(0.24), eyFront(board, 0.42), x(0.28), eyFront(board, 0.3), x(0.22), eyFront(board, 0.16))
    path.closePath()
    return path
  }
  fillPath(board, cheek(1), mint, TAG.chrome)
  fillPath(board, cheek(-1), mint, TAG.chrome)
  strokePath(board, cheek(1), chrome, TAG.chrome, Math.max(1.4, S * 0.0032))
  strokePath(board, cheek(-1), chrome, TAG.chrome, Math.max(1.4, S * 0.0032))

  const rearSlash = (side: 1 | -1) =>
    endPoly(
      board,
      side === 1
        ? [
            [0.02, 0.14],
            [0.22, 0.2],
            [0.16, 0.4],
            [0.02, 0.34],
          ]
        : [
            [0.98, 0.14],
            [0.78, 0.2],
            [0.84, 0.4],
            [0.98, 0.34],
          ],
      true,
    )
  fillPath(board, rearSlash(1), mint, TAG.chrome)
  fillPath(board, rearSlash(-1), mint, TAG.chrome)
  strokePath(board, rearSlash(1), chrome, TAG.chrome, Math.max(1.4, S * 0.003))
  strokePath(board, rearSlash(-1), chrome, TAG.chrome, Math.max(1.4, S * 0.003))
}

function boltPath(board: Board): Path2D {
  const path = new Path2D()
  path.moveTo(sx(board, 1.0), sy(board, 0.4))
  path.lineTo(sx(board, 0.72), sy(board, 0.66))
  path.lineTo(sx(board, 0.82), sy(board, 0.43))
  path.lineTo(sx(board, 0.46), sy(board, 0.58))
  path.lineTo(sx(board, 0.6), sy(board, 0.31))
  path.lineTo(sx(board, -0.02), sy(board, 0.5))
  path.lineTo(sx(board, 0.16), sy(board, 0.23))
  path.lineTo(sx(board, 0.5), sy(board, 0.29))
  path.lineTo(sx(board, 0.36), sy(board, 0.45))
  path.lineTo(sx(board, 0.78), sy(board, 0.31))
  path.lineTo(sx(board, 0.64), sy(board, 0.52))
  path.closePath()
  return path
}

function paintSaetta(board: Board, view: LiveryView, colors: DesignColors) {
  const S = board.size
  const red = colors.primary
  const gold = colors.secondary
  const orange = colors.accent
  const carbon = '#2a2e34'
  fillRect(board, 0, 0, S, S, red, TAG.gloss)

  if (view === 'side') {
    const bolt = boltPath(board)
    strokePath(board, bolt, '#f7f4ea', TAG.gloss, Math.max(3, S * 0.016))
    strokePath(board, bolt, '#141414', TAG.gloss, Math.max(2, S * 0.008))
    const grad = board.ctx.createLinearGradient(sx(board, 0.84), 0, sx(board, 0.12), 0)
    grad.addColorStop(0, gold)
    grad.addColorStop(1, orange)
    fillGrad(board, bolt, grad, TAG.chrome)
    halftone(
      board,
      bolt,
      darken(red, 0.42),
      Math.min(sx(board, 0.84), sx(board, 0.08)),
      sy(board, 0.62),
      Math.max(sx(board, 0.84), sx(board, 0.08)),
      sy(board, 0.26),
      (x) => {
        const rear = (x - sx(board, 0.5)) / Math.max(1, sx(board, 0.06) - sx(board, 0.5))
        return Math.max(0, Math.min(1, rear))
      },
    )
    const cx = sx(board, 0.48)
    const cy = sy(board, 0.44)
    board.ctx.save()
    board.ctx.translate(cx, cy)
    board.ctx.rotate(-0.2)
    board.ctx.font = `italic 800 ${S * 0.2}px Montserrat, Impact, sans-serif`
    board.ctx.textAlign = 'center'
    board.ctx.textBaseline = 'middle'
    board.ctx.lineWidth = Math.max(2, S * 0.007)
    board.ctx.strokeStyle = '#141414'
    board.ctx.strokeText('95', 0, 0)
    board.ctx.fillStyle = '#f7f4ea'
    board.ctx.fillText('95', 0, 0)
    board.ctx.restore()
    if (board.rough) {
      board.rough.save()
      board.rough.translate(cx, cy)
      board.rough.rotate(-0.22)
      board.rough.font = `italic 800 ${S * 0.2}px Montserrat, Impact, sans-serif`
      board.rough.textAlign = 'center'
      board.rough.textBaseline = 'middle'
      board.rough.fillStyle = tagFill(TAG.gloss)
      board.rough.fillText('95', 0, 0)
      board.rough.restore()
    }
    return
  }

  if (view === 'top') {
    const hood = new Path2D()
    hood.moveTo(tx(board, 0.24), ty(board, 0.6))
    hood.bezierCurveTo(tx(board, 0.28), ty(board, 0.76), tx(board, 0.34), ty(board, 0.92), tx(board, 0.5), ty(board, 0.985))
    hood.bezierCurveTo(tx(board, 0.66), ty(board, 0.92), tx(board, 0.72), ty(board, 0.76), tx(board, 0.76), ty(board, 0.6))
    hood.lineTo(tx(board, 0.66), ty(board, 0.58))
    hood.bezierCurveTo(tx(board, 0.58), ty(board, 0.66), tx(board, 0.42), ty(board, 0.66), tx(board, 0.34), ty(board, 0.58))
    hood.closePath()
    carbonPanel(board, hood, carbon)
    drawCrest(board, tx(board, 0.5), ty(board, 0.8), S * 0.115, S * 0.078, gold, red)
    return
  }

  fillRect(board, 0, 0, S, S * 0.5, red, TAG.gloss)
  fillRect(board, 0, S * 0.5, S, S * 0.5, red, TAG.gloss)
  fillPath(
    board,
    endPoly(
      board,
      [
        [0.02, 0.18],
        [0.16, 0.22],
        [0.12, 0.34],
        [0.02, 0.3],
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
        [0.98, 0.18],
        [0.84, 0.22],
        [0.88, 0.34],
        [0.98, 0.3],
      ],
      true,
    ),
    orange,
    TAG.chrome,
  )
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

export function renderLiveryProjection(design: LiveryId, view: LiveryView, colors: DesignColors, size = LIVERY_SIZE): Uint8Array {
  const board = createBoard(size, true)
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
  const board = createBoard(canvas.width, false)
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
    const board = createBoard(Math.max(size, 640), false)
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
