import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import sharp from 'sharp'

process.chdir(process.env.PRIVATE_STORAGE)
const versions = JSON.parse(process.env.VERSIONS)
for (const [id, [key, digest]] of Object.entries(versions)) {
  const original = await readFile(`originals/${id}`)
  assert.equal(createHash('sha256').update(original).digest('hex'), digest)
  const source = await sharp(original).metadata()
  const jpeg = source.format === 'jpeg'
  const orientedHeif = source.format === 'heif' && original.toString('ascii', 8, 12) === 'mif1'
  if (jpeg) {
    assert.equal(source.orientation, 6)
    assert.ok(source.exif.includes(Buffer.from([0x25, 0x88]))) // IFD GPS
  }
  if (source.format === 'heif') assert.equal(source.compression, 'hevc')
  assert.deepEqual(await readdir(`previews/${id}`), [key])
  const directory = `previews/${id}/${key}`
  assert.equal((await readdir(directory)).length, 4)
  for (const size of [200, 600, 1920, 3840]) {
    const preview = sharp(`${directory}/${size}.webp`)
    const { width, height, format, exif } = await preview.metadata()
    assert.equal(format, 'webp')
    assert.equal(exif, undefined)
    const dimensions = jpeg ? [size / 2, size] : orientedHeif ? [40, 80] : [12, 12]
    assert.deepEqual([width, height], dimensions)
    const pixels = await preview.raw().toBuffer()
    if (id === '1') assert.equal(pixels[3], 128)
    if (orientedHeif) {
      // Orientation EXIF 6 : le rouge à gauche passe en haut, le bleu à droite en bas.
      assert.ok(pixels[0] > 240)
      assert.ok(pixels.at(-1) > 240)
    } else if (source.format === 'heif') assert.ok(pixels[2] > 240)
  }
}
