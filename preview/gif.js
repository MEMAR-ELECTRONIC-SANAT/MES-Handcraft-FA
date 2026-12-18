const palette = new Uint8Array(256 * 3)
const levels = [0, 51, 102, 153, 204, 255]
let paletteIndex = 0
for (let r = 0; r < 6; r++) for (let g = 0; g < 7; g++) for (let b = 0; b < 6; b++) {
  palette[paletteIndex * 3] = levels[r]
  palette[paletteIndex * 3 + 1] = Math.round(g * 255 / 6)
  palette[paletteIndex * 3 + 2] = levels[b]
  paletteIndex++
}
function word(n) { return [n & 255, (n >> 8) & 255] }
function subBlocks(bytes) {
  const count = Math.ceil(bytes.length / 255)
  const out = new Uint8Array(bytes.length + count + 1)
  let source = 0, target = 0
  while (source < bytes.length) {
    const length = Math.min(255, bytes.length - source)
    out[target++] = length
    out.set(bytes.subarray(source, source + length), target)
    source += length
    target += length
  }
  out[target] = 0
  return out
}
function lzw(indices) {
  const clear = 256, end = 257
  let size = 9, next = 258, pendingSize = false
  let dict = new Map()
  const out = []
  let bits = 0, count = 0
  const emit = (code) => {
    bits |= code << count
    count += size
    while (count >= 8) {
      out.push(bits & 255)
      bits >>>= 8
      count -= 8
    }
  }
  emit(clear)
  let prefix = indices[0]
  for (let i = 1; i < indices.length; i++) {
    const value = indices[i], key = prefix * 256 + value
    const found = dict.get(key)
    if (found !== undefined) prefix = found
    else {
      emit(prefix)
      if (pendingSize && size < 12) { size++; pendingSize = false }
      if (next < 4096) {
        dict.set(key, next++)
        if (next === (1 << size)) pendingSize = true
      } else {
        emit(clear)
        dict = new Map()
        size = 9
        next = 258
      }
      prefix = value
    }
  }
  emit(prefix)
  if (pendingSize && size < 12) size++
  emit(end)
  if (count) out.push(bits & 255)
  return new Uint8Array(out)
}
export function encodeGIF(frames, width, height, delay = 10) {
  if (!frames.length) throw new Error('No animation frames were captured.')
  const parts = []
  const push = (...values) => parts.push(Uint8Array.from(values))
  push(71, 73, 70, 56, 57, 97, ...word(width), ...word(height), 0xF7, 0, 0)
  parts.push(palette)
  push(0x21, 0xFF, 0x0B, 78, 69, 84, 83, 67, 65, 80, 69, 50, 46, 48, 3, 1, 0, 0, 0)
  for (const rgba of frames) {
    const indices = new Uint8Array(width * height)
    const errors = new Float32Array((width + 2) * 3)
    const nextErrors = new Float32Array((width + 2) * 3)
    for (let y = 0; y < height; y++) {
      nextErrors.fill(0)
      for (let x = 0; x < width; x++) {
        const p = (y * width + x) * 4
        const e = (x + 1) * 3
        const r = Math.max(0, Math.min(255, rgba[p] + errors[e]))
        const g = Math.max(0, Math.min(255, rgba[p + 1] + errors[e + 1]))
        const b = Math.max(0, Math.min(255, rgba[p + 2] + errors[e + 2]))
        const ri = Math.round(r * 5 / 255), gi = Math.round(g * 6 / 255), bi = Math.round(b * 5 / 255)
        indices[y * width + x] = ri * 42 + gi * 6 + bi
        const er = r - levels[ri], eg = g - gi * 255 / 6, eb = b - levels[bi]
        for (let k = 0; k < 3; k++) {
          const value = k === 0 ? er : k === 1 ? eg : eb
          errors[e + 3 + k] += value * 7 / 16
          nextErrors[e - 3 + k] += value * 3 / 16
          nextErrors[e + k] += value * 5 / 16
          nextErrors[e + 3 + k] += value / 16
        }
      }
      errors.set(nextErrors)
    }
    push(0x21, 0xF9, 0x04, 0x00, ...word(delay), 0, 0)
    push(0x2C, 0, 0, 0, 0, ...word(width), ...word(height), 0)
    push(8)
    parts.push(subBlocks(lzw(indices)))
  }
  push(0x3B)
  const length = parts.reduce((sum, part) => sum + part.length, 0)
  const result = new Uint8Array(length)
  let offset = 0
  for (const part of parts) { result.set(part, offset); offset += part.length }
  return result
}
