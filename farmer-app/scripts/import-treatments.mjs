import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or SUPABASE_SERVICE_ROLE_KEY).')
  process.exit(1)
}
const file = process.argv[2]
if (!file) {
  console.error('Usage: node scripts/import-treatments.mjs <csv-file>')
  process.exit(1)
}
const supabase = createClient(url, key)

const raw = readFileSync(file, 'utf8').trim()
const lines = raw.split(/\r?\n/).filter(Boolean)
if (lines.length < 2) {
  console.error('CSV must have a header and at least one data row.')
  process.exit(1)
}
const header = lines[0].split(',').map((h) => h.trim())
const rows = lines.slice(1).map((line) => {
  const cols = line.split(',').map((c) => c.trim())
  const obj = {}
  header.forEach((h, i) => { obj[h] = cols[i] === '' ? null : cols[i] })
  if (obj.approved_on && !obj.approved_on.includes('T')) obj.approved_on = obj.approved_on + 'T00:00:00Z'
  return obj
})

const { data, error } = await supabase.from('treatments').insert(rows).select()
if (error) {
  console.error('Import failed:', error.message)
  process.exit(1)
}
console.log(`Imported ${data?.length ?? rows.length} row(s).`)