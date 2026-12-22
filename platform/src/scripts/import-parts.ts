/**
 * Imports a parts intake folder into the Parts collection: one spreadsheet (sheet v2 columns:
 * Parts + Fitments tabs) and the photo folders it points to (relative paths, / or \).
 *
 *   npm run import:parts -- --dir "<batch folder>"                             dry run: prints what would change
 *   npm run import:parts -- --dir "..." --apply                                writes to the database in .env
 *   options:  --xlsx <file>            spreadsheet (default: the only .xlsx in --dir)
 *             --only SKU,SKU           import just these rows
 *             --publish SKU,SKU        set these to Ready (public) instead of the sheet status
 *             --add-photo SKU=rel/path extra photo for a part (repeatable)
 *             --patch <file.json>      corrections on top of the sheet, without editing it:
 *                                      { "SKU": { "Make": "Nissan", "YearFrom": 2003, "Fitments": [{ "Make": "...", "Model": "...", "Notes": "..." }] } }
 *                                      Fitments given here replace the sheet's fitments for that part.
 *
 * Rules:
 * - Matching is by SKU. A SKU that already exists is never overwritten (edit it in /admin).
 * - Rows without PartName are skipped. Make/Model/years may be empty (car not known yet): imported as is,
 *   the readiness checklist in /admin shows what is missing.
 * - Photos: only the ones listed in Photo1..Photo10 (the sheet is the curated list); any path under
 *   Review/ is refused (unreliable edits); Processed/ studio photos go first, then originals; max 12.
 *   Each photo is shrunk to 2000 px on the long side before upload (originals stay where they are).
 * - Notes go to internal notes only (they hold pricing sources and "verify" remarks).
 */
import fs from 'fs'
import os from 'os'
import path from 'path'
import sharp from 'sharp'
import { getPayload } from 'payload'
import config from '../payload.config'
import { buildTitle, PUBLIC_PART_STATUSES } from '../collections/Parts'
import { readXlsx, type Row } from '../lib/xlsx'

type Args = { dir: string; xlsx?: string; patch?: string; apply: boolean; only?: Set<string>; publish: Set<string>; extra: Map<string, string[]> }

function parseArgs(argv: string[]): Args {
  const a: Args = { dir: '', apply: false, publish: new Set(), extra: new Map() }
  const list = (v = '') => new Set(v.split(',').map((s) => s.trim()).filter(Boolean))
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    const v = () => argv[++i]
    if (k === '--dir') a.dir = v()
    else if (k === '--xlsx') a.xlsx = v()
    else if (k === '--patch') a.patch = v()
    else if (k === '--apply') a.apply = true
    else if (k === '--only') a.only = list(v())
    else if (k === '--publish') a.publish = list(v())
    else if (k === '--add-photo') {
      const [sku, rel] = v().split(/=(.*)/s)
      a.extra.set(sku, [...(a.extra.get(sku) ?? []), rel])
    }
  }
  if (!a.dir) throw new Error('--dir <intake folder> is required')
  return a
}

const s = (v: Row[string]) => (v == null ? '' : String(v).trim())
const n = (v: Row[string]) => (v == null || v === '' || Number.isNaN(Number(v)) ? undefined : Number(v))
const rel = (p: string) => p.replace(/\\/g, '/').replace(/^\/+/, '')
const CONDITIONS = ['New', 'Used', 'Remanufactured', 'For parts']

const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mila-import-'))

/** Stored file name = SKU + original name, e.g. FOR-261213-c2fb-01_Side_Throttle_Body.webp */
async function shrink(file: string, sku: string): Promise<string> {
  const out = path.join(TMP, `${sku}-${path.basename(file).replace(/\.[^.]+$/, '')}.webp`)
  await sharp(file).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).webp({ quality: 85 }).toFile(out)
  return out
}

async function run() {
  const args = parseArgs(process.argv.slice(2))
  const dir = path.resolve(args.dir)
  const xlsx = args.xlsx ? path.resolve(args.xlsx) : (() => {
    const found = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.xlsx') && !f.startsWith('~$'))
    if (found.length !== 1) throw new Error(`expected one .xlsx in ${dir}, found ${found.length}: pass --xlsx`)
    return path.join(dir, found[0])
  })()
  const book = readXlsx(xlsx)
  if (!book.Parts) throw new Error(`no "Parts" sheet in ${xlsx}`)
  let fitments = book.Fitments ?? []
  if (args.patch) {
    const patch = JSON.parse(fs.readFileSync(path.resolve(args.patch), 'utf8')) as Record<string, Row & { Fitments?: Row[] }>
    for (const [sku, fix] of Object.entries(patch)) {
      const row = book.Parts.find((r) => s(r.SKU) === sku)
      if (!row) { console.log(`patch: SKU ${sku} not in the sheet, ignored`); continue }
      const { Fitments: fits, ...fields } = fix
      Object.assign(row, fields)
      if (fits) fitments = [...fitments.filter((f) => s(f.PartID) !== s(row.PartID)), ...fits.map((f) => ({ ...f, PartID: row.PartID }))]
    }
  }

  const payload = await getPayload({ config })
  const say = (m: string) => console.log(m)
  say(`${args.apply ? 'IMPORT' : 'DRY RUN (nothing is written; add --apply)'} · ${xlsx}`)

  const totals = { created: 0, exists: 0, skipped: 0 }
  for (const row of book.Parts) {
    const sku = s(row.SKU)
    if (!sku || (args.only && !args.only.has(sku))) continue
    const head = `\n${sku}`

    if (!s(row.PartName)) { say(`${head}  SKIP: no PartName (${s(row.Title)})`); totals.skipped++; continue }

    const exists = await payload.find({ collection: 'parts', where: { sku: { equals: sku } }, limit: 1, overrideAccess: true, depth: 0 })
    if (exists.docs.length) { say(`${head}  EXISTS (id ${exists.docs[0].id}, ${exists.docs[0].status}): left as is`); totals.exists++; continue }

    const notes: string[] = []
    // Photos: curated list from the sheet, Review/ refused, studio first
    const listed = Array.from({ length: 10 }, (_, i) => s(row[`Photo${i + 1}`])).filter(Boolean).map(rel)
    const wanted = [...listed, ...(args.extra.get(sku) ?? []).map(rel)]
    const refused = wanted.filter((p) => /(^|\/)Review\//i.test(p) || /(^|\/)Diagrams\//i.test(p))
    const usable = wanted.filter((p) => !refused.includes(p))
    const missingFiles = usable.filter((p) => !fs.existsSync(path.join(dir, p)))
    const present = usable.filter((p) => !missingFiles.includes(p))
    const photos = [...present.filter((p) => /(^|\/)Processed\//i.test(p)), ...present.filter((p) => !/(^|\/)Processed\//i.test(p))].slice(0, 12)
    if (refused.length) notes.push(`refused (Review/Diagrams): ${refused.length}`)
    if (missingFiles.length) notes.push(`MISSING FILES: ${missingFiles.join(' | ')}`)
    if (present.length > 12) notes.push(`only first 12 of ${present.length} photos kept`)
    const diagramRel = rel(s(row.DiagramURL))
    const diagramFile = diagramRel && !/^https?:|^Parts_Images\//i.test(diagramRel) && fs.existsSync(path.join(dir, diagramRel)) ? diagramRel : ''

    // Fields
    const partName = s(row.PartName)
    let position = s(row.Position) || undefined
    if (position && partName.toLowerCase().includes(position.toLowerCase())) { notes.push(`position "${position}" dropped (already in part name)`); position = undefined }
    let titleExtra = s(row.TitleExtra) || undefined
    if (titleExtra && titleExtra.length > 24) { notes.push(`title extra too long for the title, kept in internal notes: "${titleExtra}"`); titleExtra = undefined }
    const condition = CONDITIONS.includes(s(row.Condition)) ? (s(row.Condition) as 'Used') : undefined
    if (!condition) notes.push('condition empty: admin default "Used" applies, check it')
    const price = n(row.Price)
    const wantPublic = args.publish.has(sku) || PUBLIC_PART_STATUSES.includes(s(row.Status))
    let status = wantPublic ? 'Ready' : 'Draft'
    if (wantPublic && (!photos.length || price == null)) { notes.push('kept Draft: a public part needs a photo and a price'); status = 'Draft' }

    const make = s(row.Make) || undefined
    const model = s(row.Model) || undefined
    const yearFrom = n(row.YearFrom)
    const unknown = [!make && 'make', !model && 'model', yearFrom == null && 'years'].filter(Boolean)
    if (unknown.length) notes.push(`car not known: no ${unknown.join(', ')} (imported as is)`)
    const yearTo = n(row.YearTo)
    const data = {
      sku,
      status: status as 'Ready',
      make,
      model,
      yearFrom,
      yearTo,
      partName,
      position,
      titleExtra,
      oemNumber: s(row.OEMNumber) || undefined,
      partslinkNumber: s(row.PartslinkNumber) || undefined,
      manufacturer: s(row.Manufacturer) || undefined,
      condition,
      price,
      location: s(row.Location) || undefined,
      internalNotes: [s(row.Notes), s(row.TitleExtra) && !titleExtra ? `Title extra: ${s(row.TitleExtra)}` : '', `Imported ${new Date().toISOString().slice(0, 10)} from ${path.basename(xlsx)} (PartID ${s(row.PartID)}).`].filter(Boolean).join('\n\n'),
      fitments: fitments
        .filter((f) => s(f.PartID) === s(row.PartID) && s(f.Make) && s(f.Model))
        .filter((f) => !(s(f.Make) === make && s(f.Model) === model && n(f.YearFrom) === yearFrom && n(f.YearTo) === yearTo))
        .map((f) => ({ make: s(f.Make), model: s(f.Model), yearFrom: n(f.YearFrom), yearTo: n(f.YearTo), notes: s(f.Notes) || undefined })),
    }
    const title = buildTitle(data)
    say(`${head}  ${args.apply ? 'CREATE' : 'would create'} · ${status} · $${price ?? '—'} · ${photos.length} photos${diagramFile ? ' + diagram' : ''} · ${data.fitments.length} fitments`)
    say(`  title: ${title}`)
    for (const m of notes) say(`  note: ${m}`)
    if (!args.apply) { totals.created++; continue }

    const temps: string[] = []
    const uploaded: number[] = []
    const upload = async (p: string, alt: string) => {
      const tmp = await shrink(path.join(dir, p), sku)
      temps.push(tmp)
      const id = (await payload.create({ collection: 'media', data: { alt }, filePath: tmp })).id
      uploaded.push(id)
      return id
    }
    try {
      const photoIds: number[] = []
      for (const [i, p] of photos.entries()) photoIds.push(await upload(p, `${title} photo ${i + 1}`))
      const diagram = diagramFile ? await upload(diagramFile, `${title} location diagram`) : undefined
      const doc = await payload.create({ collection: 'parts', data: { ...data, photos: photoIds, diagram } })
      say(`  created part id ${doc.id}`)
      totals.created++
    } catch (err) {
      // No orphan photos: remove what this part uploaded, then stop so the cause is visible
      for (const id of uploaded) await payload.delete({ collection: 'media', id }).catch(() => undefined)
      throw err
    } finally {
      for (const t of temps) fs.rmSync(t, { force: true })
    }
  }
  fs.rmSync(TMP, { recursive: true, force: true })
  say(`\n${args.apply ? 'Created' : 'Would create'} ${totals.created} · already there ${totals.exists} · skipped ${totals.skipped}`)
}

// Top-level await: `payload run` exits as soon as the import resolves.
await run()
