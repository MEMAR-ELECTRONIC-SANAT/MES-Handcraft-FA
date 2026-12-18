const palette = new Uint8Array(256 * 3)
for (let i = 0; i < 256; i++) {
  palette[i * 3] = Math.round(((i >> 5) & 7) * 255 / 7)
  palette[i * 3 + 1] = Math.round(((i >> 2) & 7) * 255 / 7)
  palette[i * 3 + 2] = Math.round((i & 3) * 255 / 3)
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
  let size = 9, next = 258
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
      if (next < 4096) {
        dict.set(key, next++)
        // The encoder dictionary is one entry ahead of the decoder.
        // Grow the code width only after crossing the threshold.
        if (next > (1 << size) && size < 12) size++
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
    for (let i = 0, p = 0; i < indices.length; i++, p += 4)
      indices[i] = (rgba[p] & 0xE0) | ((rgba[p + 1] & 0xE0) >> 3) | (rgba[p + 2] >> 6)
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
