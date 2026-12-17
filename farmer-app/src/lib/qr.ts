// Lightweight QR Code encoder (byte mode, error correction level M, versions 1-10).
// Produces a boolean matrix that renders as SVG. It needs no external package.

export type QrMatrix = boolean[][]

interface VersionSpec {
  eccPerBlock: number
  numBlocks: number
  alignment: number[]
}

// Error correction level M tables for versions 1-10.
const VERSION_SPECS: Record<number, VersionSpec> = {
  1: { eccPerBlock: 10, numBlocks: 1, alignment: [] },
  2: { eccPerBlock: 16, numBlocks: 1, alignment: [6, 18] },
  3: { eccPerBlock: 26, numBlocks: 1, alignment: [6, 22] },
  4: { eccPerBlock: 18, numBlocks: 2, alignment: [6, 26] },
  5: { eccPerBlock: 24, numBlocks: 2, alignment: [6, 30] },
  6: { eccPerBlock: 16, numBlocks: 4, alignment: [6, 34] },
  7: { eccPerBlock: 18, numBlocks: 4, alignment: [6, 22, 38] },
  8: { eccPerBlock: 22, numBlocks: 4, alignment: [6, 24, 42] },
  9: { eccPerBlock: 22, numBlocks: 5, alignment: [6, 26, 46] },
  10: { eccPerBlock: 26, numBlocks: 5, alignment: [6, 28, 50] },
}

const MAX_VERSION = 10
const FORMAT_MASK = 0
const ECC_FORMAT_BITS_M = 0

function rawDataModules(version: number): number {
  let result = (16 * version + 128) * version + 64
  if (version >= 2) {
    const numAlign = Math.floor(version / 7) + 2
    result -= (25 * numAlign - 10) * numAlign - 55
    if (version >= 7) result -= 36
  }
  return result
}

function totalCodewords(version: number): number {
  return Math.floor(rawDataModules(version) / 8)
}

function gfMultiply(x: number, y: number): number {
  let z = 0
  for (let i = 7; i >= 0; i -= 1) {
    z = ((z << 1) ^ ((z >>> 7) * 0x11d)) & 0xff
    z ^= ((y >>> i) & 1) * x
  }
  return z & 0xff
}

function rsGenerator(degree: number): number[] {
  const result: number[] = new Array(degree).fill(0)
  result[degree - 1] = 1
  let root = 1
  for (let i = 0; i < degree; i += 1) {
    for (let j = 0; j < degree; j += 1) {
      result[j] = gfMultiply(result[j], root)
      if (j + 1 < degree) result[j] ^= result[j + 1]
    }
    root = gfMultiply(root, 0x02)
  }
  return result
}

function rsRemainder(data: number[], generator: number[]): number[] {
  const result: number[] = new Array(generator.length).fill(0)
  for (const byte of data) {
    const factor = byte ^ (result.shift() ?? 0)
    result.push(0)
    for (let i = 0; i < generator.length; i += 1) {
      result[i] ^= gfMultiply(generator[i], factor)
    }
  }
  return result
}

export function encodeQr(text: string): QrMatrix {
  const bytes = new TextEncoder().encode(text)

  let version = 0
  let spec: VersionSpec | null = null
  let dataCodewords = 0
  let countBits = 8

  for (let v = 1; v <= MAX_VERSION; v += 1) {
    const candidate = VERSION_SPECS[v]
    const dataCw = totalCodewords(v) - candidate.eccPerBlock * candidate.numBlocks
    const cb = v <= 9 ? 8 : 16
    const capacityBits = dataCw * 8 - 4 - cb
    if (bytes.length * 8 <= capacityBits) {
      version = v
      spec = candidate
      dataCodewords = dataCw
      countBits = cb
      break
    }
  }

  if (!spec) {
    throw new Error('QR: text is too long to encode')
  }

  // Build the data bit stream: mode indicator + character count + bytes.
  const bits: number[] = []
  const pushBits = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i -= 1) bits.push((value >>> i) & 1)
  }
  pushBits(0b0100, 4)
  pushBits(bytes.length, countBits)
  for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8)

  const capacityBits = dataCodewords * 8
  for (let i = 0; i < 4 && bits.length < capacityBits; i += 1) bits.push(0)
  while (bits.length % 8 !== 0) bits.push(0)

  const dataBytes: number[] = []
  for (let i = 0; i < bits.length; i += 8) {
    let value = 0
    for (let j = 0; j < 8; j += 1) value = (value << 1) | bits[i + j]
    dataBytes.push(value)
  }
  const padBytes = [0xec, 0x11]
  for (let i = 0; dataBytes.length < dataCodewords; i += 1) {
    dataBytes.push(padBytes[i % 2])
  }

  // Split into blocks, compute Reed-Solomon error correction, then interleave.
  const rawCodewords = totalCodewords(version)
  const numBlocks = spec.numBlocks
  const shortBlockLen = Math.floor(rawCodewords / numBlocks)
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks)
  const generator = rsGenerator(spec.eccPerBlock)

  const dataBlocks: number[][] = []
  const eccBlocks: number[][] = []
  let offset = 0
  for (let i = 0; i < numBlocks; i += 1) {
    const dataLen = shortBlockLen - spec.eccPerBlock + (i < numShortBlocks ? 0 : 1)
    const block = dataBytes.slice(offset, offset + dataLen)
    offset += dataLen
    dataBlocks.push(block)
    eccBlocks.push(rsRemainder(block, generator))
  }

  const codewords: number[] = []
  const maxDataLen = shortBlockLen - spec.eccPerBlock + 1
  for (let i = 0; i < maxDataLen; i += 1) {
    for (let b = 0; b < numBlocks; b += 1) {
      if (i < dataBlocks[b].length) codewords.push(dataBlocks[b][i])
    }
  }
  for (let i = 0; i < spec.eccPerBlock; i += 1) {
    for (let b = 0; b < numBlocks; b += 1) codewords.push(eccBlocks[b][i])
  }

  // Build the module matrix.
  const size = version * 4 + 17
  const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false))

  const setFn = (x: number, y: number, dark: boolean) => {
    modules[y][x] = dark
    isFunction[y][x] = true
  }

  const drawFormatBits = (mask: number) => {
    const data = (ECC_FORMAT_BITS_M << 3) | mask
    let rem = data
    for (let i = 0; i < 10; i += 1) rem = (rem << 1) ^ ((rem >>> 9) * 0x537)
    const bitsValue = ((data << 10) | rem) ^ 0x5412
    const bit = (i: number) => ((bitsValue >>> i) & 1) !== 0

    for (let i = 0; i <= 5; i += 1) setFn(8, i, bit(i))
    setFn(8, 7, bit(6))
    setFn(8, 8, bit(7))
    setFn(7, 8, bit(8))
    for (let i = 9; i < 15; i += 1) setFn(14 - i, 8, bit(i))

    for (let i = 0; i < 8; i += 1) setFn(size - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i += 1) setFn(8, size - 15 + i, bit(i))
    setFn(8, size - 8, true)
  }

  // Timing patterns.
  for (let i = 0; i < size; i += 1) {
    setFn(6, i, i % 2 === 0)
    setFn(i, 6, i % 2 === 0)
  }

  // Finder patterns and separators.
  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy += 1) {
      for (let dx = -4; dx <= 4; dx += 1) {
        const x = cx + dx
        const y = cy + dy
        if (x >= 0 && x < size && y >= 0 && y < size) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy))
          setFn(x, y, dist !== 2 && dist !== 4)
        }
      }
    }
  }
  drawFinder(3, 3)
  drawFinder(size - 4, 3)
  drawFinder(3, size - 4)

  // Alignment patterns.
  const align = spec.alignment
  for (let i = 0; i < align.length; i += 1) {
    for (let j = 0; j < align.length; j += 1) {
      const isCorner =
        (i === 0 && j === 0) ||
        (i === 0 && j === align.length - 1) ||
        (i === align.length - 1 && j === 0)
      if (isCorner) continue
      const cx = align[j]
      const cy = align[i]
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy))
          setFn(cx + dx, cy + dy, dist !== 1)
        }
      }
    }
  }

  drawFormatBits(FORMAT_MASK)

  if (version >= 7) {
    let rem = version
    for (let i = 0; i < 12; i += 1) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25)
    const versionBits = (version << 12) | rem
    for (let i = 0; i < 18; i += 1) {
      const bit = ((versionBits >>> i) & 1) !== 0
      const a = size - 11 + (i % 3)
      const b = Math.floor(i / 3)
      setFn(a, b, bit)
      setFn(b, a, bit)
    }
  }

  // Place data bits in the zigzag pattern.
  const totalBits = codewords.length * 8
  const getCwBit = (index: number): boolean => {
    const cw = codewords[index >>> 3]
    return ((cw >>> (7 - (index & 7))) & 1) !== 0
  }
  let bitIndex = 0
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5
    for (let vert = 0; vert < size; vert += 1) {
      for (let j = 0; j < 2; j += 1) {
        const x = right - j
        const upward = ((right + 1) & 2) === 0
        const y = upward ? size - 1 - vert : vert
        if (!isFunction[y][x] && bitIndex < totalBits) {
          modules[y][x] = getCwBit(bitIndex)
          bitIndex += 1
        }
      }
    }
  }

  // Apply the fixed mask pattern 0 to data modules.
  if (FORMAT_MASK === 0) {
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        if (!isFunction[y][x] && (x + y) % 2 === 0) {
          modules[y][x] = !modules[y][x]
        }
      }
    }
  }

  return modules
}

export function qrToPath(matrix: QrMatrix): string {
  const size = matrix.length
  let path = ''
  for (let y = 0; y < size; y += 1) {
    let x = 0
    while (x < size) {
      if (matrix[y][x]) {
        const start = x
        while (x < size && matrix[y][x]) x += 1
        const run = x - start
        path += `M${start} ${y}h${run}v1h-${run}z`
      } else {
        x += 1
      }
    }
  }
  return path
}

export function qrToSvgMarkup(
  matrix: QrMatrix,
  options?: { pixelSize?: number; margin?: number; dark?: string; light?: string },
): string {
  const size = matrix.length
  const margin = options?.margin ?? 4
  const pixelSize = options?.pixelSize ?? 240
  const dark = options?.dark ?? '#111827'
  const light = options?.light ?? '#ffffff'
  const total = size + margin * 2
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges">` +
    `<rect width="${total}" height="${total}" fill="${light}"/>` +
    `<path transform="translate(${margin} ${margin})" d="${qrToPath(matrix)}" fill="${dark}"/>` +
    `</svg>`
  )
}
