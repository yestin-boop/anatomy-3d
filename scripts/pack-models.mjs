/**
 * Pack GLBs into ANPK v1.
 * Production packs drop the NORMAL attribute and the buffer bytes only it uses.
 * Runtime ingest recomputes vertex normals, so positions, indices, names, and
 * every other attribute stay identical to the source file.
 *
 * Layout (little-endian):
 *   0  char[4]  'ANPK'
 *   4  uint32   version = 1
 *   8  uint32   count
 *   then count times:
 *     uint16 nameLen + utf8 basename + uint32 dataLen + packed GLB bytes
 *
 * Usage: node scripts/pack-models.mjs <outDir>
 */
import { createHash } from 'node:crypto'
import { readFile, writeFile, mkdir, readdir, rm, unlink } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const publicDir = path.join(root, 'public')

const GROUPS = [
  { name: 'bones', manifest: 'models/extra/manifest.json' },
  { name: 'muscles', manifest: 'models/extra/muscles/manifest.json' },
  { name: 'cartilage', manifest: 'models/extra/cartilage/manifest.json' },
  { name: 'ligaments', manifest: 'models/extra/ligaments/manifest.json' },
  { name: 'tendons', manifest: 'models/extra/tendons/manifest.json' },
  { name: 'tissue', manifest: 'models/extra/tissue/manifest.json' },
  { name: 'attachments', manifest: 'models/extra/attachments/manifest.json' },
  { name: 'landmarks', manifest: 'models/extra/landmarks/manifest.json' },
]

const COMPONENT_SIZE = {
  5120: 1,
  5121: 1,
  5122: 2,
  5123: 2,
  5125: 4,
  5126: 4,
}

const TYPE_COMPONENTS = {
  SCALAR: 1,
  VEC2: 2,
  VEC3: 3,
  VEC4: 4,
  MAT2: 4,
  MAT3: 9,
  MAT4: 16,
}

function readPack(buf) {
  if (buf.length < 12) throw new Error('pack is too short')
  if (buf.toString('latin1', 0, 4) !== 'ANPK') throw new Error('pack magic')
  const version = buf.readUInt32LE(4)
  if (version !== 1) throw new Error('pack version ' + version)
  const count = buf.readUInt32LE(8)
  let p = 12
  const entries = []
  for (let i = 0; i < count; i++) {
    const nameLen = buf.readUInt16LE(p)
    p += 2
    const name = buf.toString('utf8', p, p + nameLen)
    p += nameLen
    const dataLen = buf.readUInt32LE(p)
    p += 4
    const data = buf.subarray(p, p + dataLen)
    p += dataLen
    entries.push({ name, data })
  }
  if (p !== buf.length) throw new Error('trailing bytes ' + (buf.length - p))
  return entries
}

function assertWholeGlb(data, name) {
  if (data.length < 12 || data.toString('latin1', 0, 4) !== 'glTF') {
    throw new Error(name + ' is not a GLB')
  }
  const declared = data.readUInt32LE(8)
  if (declared !== data.length) {
    throw new Error(`${name} length header ${declared} != file ${data.length}`)
  }
}

function pad4(n) {
  return (4 - (n % 4)) % 4
}

function readGlb(data, name) {
  assertWholeGlb(data, name)
  if (data.readUInt32LE(4) !== 2) throw new Error(name + ' is not GLB version 2')
  let off = 12
  let json = null
  let bin = null
  while (off + 8 <= data.length) {
    const chunkLen = data.readUInt32LE(off)
    const chunkType = data.toString('latin1', off + 4, off + 8)
    const start = off + 8
    const end = start + chunkLen
    if (end > data.length) throw new Error(name + ' chunk overruns the file')
    if (chunkType === 'JSON') {
      if (json) throw new Error(name + ' has two JSON chunks')
      json = JSON.parse(data.toString('utf8', start, end))
    } else if (chunkType === 'BIN\0') {
      if (bin) throw new Error(name + ' has two BIN chunks')
      bin = data.subarray(start, end)
    } else {
      throw new Error(name + ' has unexpected chunk ' + JSON.stringify(chunkType))
    }
    off = end
  }
  if (off !== data.length) throw new Error(name + ' has trailing GLB bytes')
  if (!json || !bin) throw new Error(name + ' is missing a JSON or BIN chunk')
  return { json, bin }
}

function writeGlb(json, bin) {
  const jsonBytes = Buffer.from(JSON.stringify(json), 'utf8')
  const jsonPad = pad4(jsonBytes.length)
  const jsonChunk = Buffer.alloc(jsonBytes.length + jsonPad, 0x20)
  jsonBytes.copy(jsonChunk)
  const binPad = pad4(bin.length)
  const binChunk = Buffer.alloc(bin.length + binPad, 0)
  bin.copy(binChunk)
  const total = 12 + 8 + jsonChunk.length + 8 + binChunk.length
  const out = Buffer.alloc(total)
  out.write('glTF', 0, 'latin1')
  out.writeUInt32LE(2, 4)
  out.writeUInt32LE(total, 8)
  out.writeUInt32LE(jsonChunk.length, 12)
  out.write('JSON', 16, 'latin1')
  jsonChunk.copy(out, 20)
  const binAt = 20 + jsonChunk.length
  out.writeUInt32LE(binChunk.length, binAt)
  out.write('BIN\0', binAt + 4, 'latin1')
  binChunk.copy(out, binAt + 8)
  return out
}

function assertSimpleGlb(json, name) {
  if (json.images || json.skins || json.animations || json.textures || json.samplers) {
    throw new Error(name + ' has images, skins, animations, or textures')
  }
  if (json.extensionsUsed || json.extensionsRequired || json.extensions) {
    throw new Error(name + ' uses glTF extensions')
  }
  if (!Array.isArray(json.buffers) || json.buffers.length !== 1) {
    throw new Error(name + ' must have exactly one buffer')
  }
  if (json.buffers[0].uri) throw new Error(name + ' buffer has an external uri')
  for (const accessor of json.accessors ?? []) {
    if (accessor.sparse) throw new Error(name + ' has a sparse accessor')
    if (accessor.bufferView == null) throw new Error(name + ' accessor has no bufferView')
  }
  for (const view of json.bufferViews ?? []) {
    if (view.buffer !== 0) throw new Error(name + ' bufferView is not on buffer 0')
    if (view.extensions) throw new Error(name + ' bufferView uses extensions')
  }
  for (const mesh of json.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      if (prim.targets) throw new Error(name + ' has morph targets')
      if (prim.extensions) throw new Error(name + ' primitive uses extensions')
    }
  }
}

function accessorElementBytes(accessor, name) {
  const comp = COMPONENT_SIZE[accessor.componentType]
  const comps = TYPE_COMPONENTS[accessor.type]
  if (!comp || !comps) throw new Error(name + ' has an unknown accessor layout')
  return comp * comps
}

/** Tightly packed accessor bytes, independent of bufferView layout. */
function accessorBytes(json, bin, accessorIndex, name) {
  const accessor = json.accessors[accessorIndex]
  if (!accessor) throw new Error(name + ' missing accessor ' + accessorIndex)
  const view = json.bufferViews[accessor.bufferView]
  if (!view) throw new Error(name + ' missing bufferView ' + accessor.bufferView)
  const elem = accessorElementBytes(accessor, name)
  const stride = view.byteStride ?? elem
  if (stride < elem) throw new Error(name + ' byteStride is shorter than one element')
  const base = (view.byteOffset ?? 0) + (accessor.byteOffset ?? 0)
  const out = Buffer.alloc(accessor.count * elem)
  for (let i = 0; i < accessor.count; i++) {
    const at = base + i * stride
    if (at + elem > bin.length) throw new Error(name + ' accessor reads past the buffer')
    bin.copy(out, i * elem, at, at + elem)
  }
  return out
}

function primitiveHasNormal(json) {
  for (const mesh of json.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      if (prim.attributes && Object.prototype.hasOwnProperty.call(prim.attributes, 'NORMAL')) return true
    }
  }
  return false
}

function referencedAccessors(json) {
  const used = new Set()
  for (const mesh of json.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      for (const index of Object.values(prim.attributes ?? {})) used.add(index)
      if (prim.indices != null) used.add(prim.indices)
    }
  }
  return used
}

/**
 * Drop NORMAL and any bufferView that only NORMAL used.
 * Files with no NORMAL are returned unchanged.
 */
function stripUnusedNormals(file, name) {
  const { json, bin } = readGlb(file, name)
  assertSimpleGlb(json, name)
  if (!primitiveHasNormal(json)) return file

  const normalAccessors = new Set()
  for (const mesh of json.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      const normal = prim.attributes?.NORMAL
      if (normal == null) continue
      for (const [key, index] of Object.entries(prim.attributes)) {
        if (key !== 'NORMAL' && index === normal) {
          throw new Error(name + ' uses the NORMAL accessor as ' + key)
        }
      }
      if (prim.indices === normal) throw new Error(name + ' uses the NORMAL accessor as indices')
      normalAccessors.add(normal)
      delete prim.attributes.NORMAL
    }
  }

  const usedAccessors = referencedAccessors(json)
  for (const index of normalAccessors) {
    if (usedAccessors.has(index)) {
      throw new Error(name + ' NORMAL accessor ' + index + ' is still referenced')
    }
  }

  const accessorMap = new Map()
  const nextAccessors = []
  for (let i = 0; i < (json.accessors ?? []).length; i++) {
    if (!usedAccessors.has(i)) continue
    accessorMap.set(i, nextAccessors.length)
    nextAccessors.push({ ...json.accessors[i] })
  }

  const usedViews = new Set()
  for (const accessor of nextAccessors) usedViews.add(accessor.bufferView)

  const viewMap = new Map()
  const nextViews = []
  const chunks = []
  let cursor = 0
  for (let i = 0; i < (json.bufferViews ?? []).length; i++) {
    if (!usedViews.has(i)) continue
    const view = json.bufferViews[i]
    const start = view.byteOffset ?? 0
    const end = start + view.byteLength
    if (end > bin.length || end > json.buffers[0].byteLength) {
      throw new Error(name + ' bufferView ' + i + ' reads past the buffer')
    }
    const align = pad4(cursor)
    if (align) {
      chunks.push(Buffer.alloc(align, 0))
      cursor += align
    }
    viewMap.set(i, nextViews.length)
    nextViews.push({
      ...view,
      byteOffset: cursor,
    })
    chunks.push(Buffer.from(bin.subarray(start, end)))
    cursor += view.byteLength
  }

  for (const accessor of nextAccessors) {
    const mapped = viewMap.get(accessor.bufferView)
    if (mapped == null) throw new Error(name + ' kept accessor lost its bufferView')
    accessor.bufferView = mapped
  }

  for (const mesh of json.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      const nextAttrs = {}
      for (const [key, index] of Object.entries(prim.attributes ?? {})) {
        const mapped = accessorMap.get(index)
        if (mapped == null) throw new Error(name + ' attribute ' + key + ' lost its accessor')
        nextAttrs[key] = mapped
      }
      prim.attributes = nextAttrs
      if (prim.indices != null) {
        const mapped = accessorMap.get(prim.indices)
        if (mapped == null) throw new Error(name + ' indices lost their accessor')
        prim.indices = mapped
      }
    }
  }

  const nextBin = Buffer.concat(chunks, cursor)
  json.accessors = nextAccessors
  json.bufferViews = nextViews
  json.buffers = [{ ...json.buffers[0], byteLength: nextBin.length }]
  return writeGlb(json, nextBin)
}

function meshNames(json) {
  return (json.meshes ?? []).map((mesh) => mesh.name ?? '')
}

function nodeNames(json) {
  return (json.nodes ?? []).map((node) => node.name ?? '')
}

function sameBytes(a, b) {
  return a.length === b.length && Buffer.compare(a, b) === 0
}

/**
 * Prove the packed GLB differs from the source only by removed normals.
 * Positions, indices, mesh count, names, and every other attribute stay identical.
 */
function assertPackedDiffersOnlyByNormals(original, packed, name) {
  const src = readGlb(original, name)
  const out = readGlb(packed, name + ' packed')
  assertSimpleGlb(src.json, name)
  assertSimpleGlb(out.json, name + ' packed')

  if ((src.json.meshes ?? []).length !== (out.json.meshes ?? []).length) {
    throw new Error(name + ' mesh count changed')
  }
  if (meshNames(src.json).join('\0') !== meshNames(out.json).join('\0')) {
    throw new Error(name + ' mesh names changed')
  }
  if ((src.json.nodes ?? []).length !== (out.json.nodes ?? []).length) {
    throw new Error(name + ' node count changed')
  }
  if (nodeNames(src.json).join('\0') !== nodeNames(out.json).join('\0')) {
    throw new Error(name + ' node names changed')
  }
  if (primitiveHasNormal(out.json)) throw new Error(name + ' packed GLB still has NORMAL')

  const hadNormal = primitiveHasNormal(src.json)
  if (!hadNormal && !sameBytes(original, packed)) {
    throw new Error(name + ' had no NORMAL and packed bytes changed')
  }

  for (let m = 0; m < (src.json.meshes ?? []).length; m++) {
    const srcMesh = src.json.meshes[m]
    const outMesh = out.json.meshes[m]
    if ((srcMesh.primitives ?? []).length !== (outMesh.primitives ?? []).length) {
      throw new Error(name + ' primitive count changed on mesh ' + m)
    }
    for (let p = 0; p < srcMesh.primitives.length; p++) {
      const srcPrim = srcMesh.primitives[p]
      const outPrim = outMesh.primitives[p]
      const srcKeys = Object.keys(srcPrim.attributes ?? {}).filter((key) => key !== 'NORMAL').sort()
      const outKeys = Object.keys(outPrim.attributes ?? {}).sort()
      if (srcKeys.join('\0') !== outKeys.join('\0')) {
        throw new Error(name + ' attributes changed on mesh ' + m + ' prim ' + p)
      }
      if (!srcKeys.includes('POSITION')) throw new Error(name + ' source primitive has no POSITION')
      for (const key of srcKeys) {
        const a = accessorBytes(src.json, src.bin, srcPrim.attributes[key], name)
        const b = accessorBytes(out.json, out.bin, outPrim.attributes[key], name)
        if (!sameBytes(a, b)) throw new Error(name + ' ' + key + ' bytes changed')
      }
      const srcHasIndex = srcPrim.indices != null
      const outHasIndex = outPrim.indices != null
      if (srcHasIndex !== outHasIndex) throw new Error(name + ' indices presence changed')
      if (srcHasIndex) {
        const a = accessorBytes(src.json, src.bin, srcPrim.indices, name)
        const b = accessorBytes(out.json, out.bin, outPrim.indices, name)
        if (!sameBytes(a, b)) throw new Error(name + ' index bytes changed')
      }
      if ((srcPrim.material ?? null) !== (outPrim.material ?? null)) {
        throw new Error(name + ' material index changed')
      }
      if ((srcPrim.mode ?? 4) !== (outPrim.mode ?? 4)) {
        throw new Error(name + ' primitive mode changed')
      }
    }
  }
}

async function packGroup(group, outDir) {
  const manifestPath = path.join(publicDir, group.manifest)
  const urls = JSON.parse(await readFile(manifestPath, 'utf8'))
  if (!Array.isArray(urls) || urls.length === 0) {
    throw new Error('empty manifest ' + group.manifest)
  }
  const parts = [Buffer.alloc(12)]
  parts[0].write('ANPK', 0, 'latin1')
  parts[0].writeUInt32LE(1, 4)
  parts[0].writeUInt32LE(urls.length, 8)

  const seen = new Set()
  const originals = []
  for (const url of urls) {
    const rel = String(url).replace(/^\//, '')
    const filePath = path.join(publicDir, rel)
    const base = path.basename(filePath)
    if (seen.has(base)) throw new Error('duplicate mesh name ' + base)
    seen.add(base)
    // thorax.glb and spine-360.glb are not in these manifests and are not packed.
    if (base === 'thorax.glb' || base === 'spine-360.glb') {
      throw new Error('refusing to pack unused asset ' + base)
    }
    const file = await readFile(filePath)
    assertWholeGlb(file, base)
    const packedFile = stripUnusedNormals(file, base)
    assertPackedDiffersOnlyByNormals(file, packedFile, base)
    const name = Buffer.from(base, 'utf8')
    if (name.length > 65535) throw new Error('name too long ' + base)
    const head = Buffer.alloc(2 + name.length + 4)
    head.writeUInt16LE(name.length, 0)
    name.copy(head, 2)
    head.writeUInt32LE(packedFile.length, 2 + name.length)
    parts.push(head, packedFile)
    originals.push({ name: base, file, packedFile })
  }

  const packed = Buffer.concat(parts)
  const outPath = path.join(outDir, group.name + '.pack')
  await writeFile(outPath, packed)

  const readBack = readPack(await readFile(outPath))
  if (readBack.length !== originals.length) {
    throw new Error(group.name + ' count mismatch')
  }
  for (let i = 0; i < originals.length; i++) {
    const got = readBack[i]
    const want = originals[i]
    if (got.name !== want.name || Buffer.compare(got.data, want.packedFile) !== 0) {
      throw new Error(group.name + ' pack readback mismatch at ' + want.name)
    }
    assertPackedDiffersOnlyByNormals(want.file, got.data, want.name)
  }
  const sha = createHash('sha256').update(packed).digest('hex')
  return { name: group.name, count: originals.length, bytes: packed.length, sha }
}

/** Production dist does not need the individual packed GLBs (or unused leftovers). */
export async function omitLoosePackedGlbs(modelsDir) {
  const extra = path.join(modelsDir, 'extra')
  async function walk(dir) {
    let entries = []
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.name.endsWith('.glb')) await unlink(full)
    }
  }
  await walk(extra)
  for (const leftover of ['thorax.glb', 'spine-360.glb']) {
    await rm(path.join(modelsDir, leftover), { force: true })
  }
}

export async function writeModelPacks(outDir) {
  await mkdir(outDir, { recursive: true })
  const stats = []
  for (const group of GROUPS) stats.push(await packGroup(group, outDir))
  // Guard: a stray rewrite must not drop a pack.
  const names = new Set((await readdir(outDir)).filter((n) => n.endsWith('.pack')))
  for (const group of GROUPS) {
    if (!names.has(group.name + '.pack')) throw new Error('missing ' + group.name + '.pack')
  }
  const id = createHash('sha256')
    .update(stats.map((stat) => stat.name + ':' + stat.sha + ':' + stat.bytes).join('|'))
    .digest('hex')
    .slice(0, 20)
  await writeFile(path.join(outDir, 'revision.json'), JSON.stringify({ id }) + '\n')
  for (const stat of stats) {
    console.info(
      '[pack]',
      stat.name,
      stat.count,
      'files',
      (stat.bytes / (1024 * 1024)).toFixed(2) + 'MB',
      'normals stripped',
    )
  }
  console.info('[pack] revision', id)
  return stats
}

const invokedDirectly =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (invokedDirectly) {
  const outDir = process.argv[2]
  if (!outDir) {
    console.error('usage: node scripts/pack-models.mjs <outDir>')
    process.exit(1)
  }
  await writeModelPacks(path.resolve(outDir))
}
