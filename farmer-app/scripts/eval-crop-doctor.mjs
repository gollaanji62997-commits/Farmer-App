import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { join, extname, basename } from 'node:path'

const folder = process.argv[2]
const baseUrl = process.argv[3] || 'http://localhost:3000'
if (!folder) {
  console.error('Usage: node scripts/eval-crop-doctor.mjs <image-folder> [base-url]')
  process.exit(1)
}
const labelsPath = join(folder, 'labels.json')
const labels = existsSync(labelsPath) ? JSON.parse(readFileSync(labelsPath, 'utf8')) : {}

const exts = new Set(['.jpg', '.jpeg', '.png', '.webp'])
const files = readdirSync(folder).filter((f) => exts.has(extname(f).toLowerCase()))

const mimeFor = (ext) => (ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg')

const stats = {}
const wrongHigh = []

for (const file of files) {
  const label = labels[file] || {}
  const expectedCrop = (label.crop_key || file.split('_')[0] || '').toLowerCase()
  const expectedStatus = label.status || ''
  const buf = readFileSync(join(folder, file))
  const image = buf.toString('base64')
  const mime = mimeFor(extname(file).toLowerCase())
  let data = null
  try {
    const res = await fetch(`${baseUrl}/api/diagnose`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: image, mimeType: mime }),
    })
    data = await res.json()
  } catch (e) {
    console.error(file, 'request failed', e?.message || e)
    continue
  }

  const cropKey = String(data?.crop_key || '').toLowerCase()
  const status = String(data?.status || '')
  const confidence = String(data?.confidence || '')
  const cropCorrect = expectedCrop ? cropKey === expectedCrop : null

  if (!stats[expectedCrop || 'unknown']) stats[expectedCrop || 'unknown'] = { total: 0, cropCorrect: 0, statusCorrect: 0 }
  const s = stats[expectedCrop || 'unknown']
  s.total += 1
  if (cropCorrect) s.cropCorrect += 1
  if (expectedStatus && status === expectedStatus) s.statusCorrect += 1

  if (confidence === 'high' && expectedCrop && cropKey !== expectedCrop) {
    wrongHigh.push({ file, expected: expectedCrop, got: cropKey, status, confidence })
  }
  console.log(`${file}: expected=${expectedCrop} got=${cropKey} status=${status} conf=${confidence} ${cropCorrect ? 'OK' : 'WRONG'}`)
}

console.log('\nPer-crop accuracy:')
for (const [crop, s] of Object.entries(stats)) {
  const acc = s.total ? ((s.cropCorrect / s.total) * 100).toFixed(1) : '0.0'
  console.log(`${crop}: ${s.cropCorrect}/${s.total} (${acc}%) crop-correct`)
}
console.log('\nHigh-confidence wrong answers:', wrongHigh.length)
for (const w of wrongHigh) console.log(JSON.stringify(w))