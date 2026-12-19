/**
 * Minimal .xlsx reader (no dependency): unzips with node:zlib and reads cell values of every sheet.
 * Enough for intake spreadsheets (text, numbers, booleans). Formulas give their cached value.
 * Dates come back as Excel serial numbers.
 */
import fs from 'fs'
import zlib from 'zlib'

export type Row = Record<string, string | number | boolean | null>

function unzip(buf: Buffer): Map<string, Buffer> {
  // End of central directory: signature 0x06054b50, searched from the end (comment can follow it)
  let eocd = -1
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--)
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break }
  if (eocd < 0) throw new Error('not a zip/xlsx file')
  const count = buf.readUInt16LE(eocd + 10)
  let p = buf.readUInt32LE(eocd + 16)
  const out = new Map<string, Buffer>()
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('broken zip central directory')
    const method = buf.readUInt16LE(p + 10)
    const csize = buf.readUInt32LE(p + 20)
    const nameLen = buf.readUInt16LE(p + 28)
    const extraLen = buf.readUInt16LE(p + 30)
    const commentLen = buf.readUInt16LE(p + 32)
    const local = buf.readUInt32LE(p + 42)
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen)
    const dataStart = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28)
    const data = buf.subarray(dataStart, dataStart + csize)
    if (method === 0) out.set(name, data)
    else if (method === 8) out.set(name, zlib.inflateRawSync(data))
    p += 46 + nameLen + extraLen + commentLen
  }
  return out
}

const unescape = (s: string) =>
  s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, (_, e: string) =>
    e === 'lt' ? '<' : e === 'gt' ? '>' : e === 'quot' ? '"' : e === 'apos' ? "'" : e === 'amp' ? '&'
      : String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)))

/** Text of all <t> runs inside an element (rich text has several). */
const textOf = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => unescape(m[1])).join('')

const colIndex = (ref: string) => {
  let n = 0
  for (const ch of ref.replace(/\d+$/, '')) n = n * 26 + ch.charCodeAt(0) - 64
  return n - 1
}

/** Returns every sheet as an array of objects keyed by the header row (first row). */
export function readXlsx(file: string): Record<string, Row[]> {
  const files = unzip(fs.readFileSync(file))
  const str = (name: string) => files.get(name)?.toString('utf8') ?? ''
  const shared = [...str('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => textOf(m[1]))

  // sheet name -> xml path via workbook rels
  const rels = new Map([...str('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)].map((m) => {
    const id = /Id="([^"]+)"/.exec(m[0])?.[1] ?? ''
    const target = /Target="([^"]+)"/.exec(m[0])?.[1] ?? ''
    return [id, target.startsWith('/') ? target.slice(1) : `xl/${target}`] as const
  }))
  const result: Record<string, Row[]> = {}
  for (const m of str('xl/workbook.xml').matchAll(/<sheet\b[^>]*>/g)) {
    const name = unescape(/name="([^"]+)"/.exec(m[0])?.[1] ?? '')
    const rid = /r:id="([^"]+)"/.exec(m[0])?.[1] ?? ''
    const xml = str(rels.get(rid) ?? '')
    const grid: (string | number | boolean | null)[][] = []
    for (const r of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const cells: (string | number | boolean | null)[] = []
      for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const attrs = c[1]
        const body = c[2] ?? ''
        const ref = /r="([A-Z]+\d+)"/.exec(attrs)?.[1]
        const t = /t="([^"]+)"/.exec(attrs)?.[1]
        const v = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1]
        let val: string | number | boolean | null = null
        if (t === 's' && v != null) val = shared[Number(v)] ?? null
        else if (t === 'inlineStr') val = textOf(body)
        else if (t === 'str' && v != null) val = unescape(v)
        else if (t === 'b' && v != null) val = v === '1'
        else if (v != null) val = Number(v)
        cells[ref ? colIndex(ref) : cells.length] = val
      }
      grid.push(cells)
    }
    const header = (grid[0] ?? []).map((h) => (h == null ? '' : String(h).trim()))
    result[name] = grid.slice(1)
      .filter((cells) => cells.some((c) => c != null && c !== ''))
      .map((cells) => Object.fromEntries(header.map((h, i) => [h, cells[i] ?? null]).filter(([h]) => h)))
  }
  return result
}
