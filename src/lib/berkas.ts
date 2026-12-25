import { api, type Lampiran } from './inti.ts'

const MAKS_TEKS = 100_000
export const TERIMA = 'image/*,.pdf,.docx,.pptx,.xlsx,.txt,.md,.csv,.json,.html,.css,.js,.ts,.tsx,.jsx,.py,.java,.c,.cpp,.cs,.php,.sql,.xml,.yml,.yaml,.log,.ipynb,.kt,.go,.rs,.rb,.sh'

async function kecilkan(sumber: Blob | HTMLCanvasElement): Promise<Blob> {
  const g = sumber instanceof Blob ? await createImageBitmap(sumber, { imageOrientation: 'from-image' }).catch(() => { throw new Error('Gambar ini tidak bisa dibuka.') }) : sumber
  const skala = Math.min(1, 1400 / Math.max(g.width, g.height))
  const k = document.createElement('canvas')
  k.width = Math.max(1, Math.round(g.width * skala)); k.height = Math.max(1, Math.round(g.height * skala))
  const x = k.getContext('2d')!
  x.fillStyle = '#fff'; x.fillRect(0, 0, k.width, k.height)
  x.drawImage(g, 0, 0, k.width, k.height)
  return new Promise((ya, tidak) => k.toBlob((b) => (b ? ya(b) : tidak(new Error('Gambar gagal diproses'))), 'image/jpeg', 0.82))
}
async function unggah(sumber: Blob | HTMLCanvasElement, nama: string): Promise<Lampiran> {
  const { id } = await api<{ id: string }>('/berkas', { mentah: await kecilkan(sumber) })
  return { jenis: 'gambar', id, nama }
}

async function bacaPdf(f: File): Promise<Lampiran[]> {
  const pdf = await import('pdfjs-dist')
  pdf.GlobalWorkerOptions.workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  const tugas = pdf.getDocument({ data: new Uint8Array(await f.arrayBuffer()) })
  const d = await tugas.promise
  try {
    let teks = ''
    for (let i = 1; i <= d.numPages && teks.length < MAKS_TEKS; i++) {
      const isi = await (await d.getPage(i)).getTextContent()
      teks += `\n[Halaman ${i}]\n${isi.items.map((x: any) => (x.str ?? '') + (x.hasEOL ? '\n' : ' ')).join('')}`
    }
    if (teks.replace(/\[Halaman \d+\]|\s/g, '').length > 40 * Math.min(d.numPages, 3)) return [{ jenis: 'teks', nama: f.name, teks: teks.slice(0, MAKS_TEKS) }]
    // PDF hasil scan tidak punya teks: halamannya dikirim sebagai gambar.
    const hasil: Lampiran[] = []
    for (let i = 1; i <= Math.min(4, d.numPages); i++) {
      const h = await d.getPage(i)
      const v = h.getViewport({ scale: 1400 / Math.max(...h.getViewport({ scale: 1 }).viewBox) })
      const k = document.createElement('canvas')
      k.width = v.width; k.height = v.height
      await h.render({ canvas: k, viewport: v }).promise
      hasil.push(await unggah(k, `${f.name} hal. ${i}`))
    }
    return hasil
  } finally { tugas.destroy() }
}

async function bacaOffice(f: File, jenis: string): Promise<string> {
  const { unzipSync, strFromU8 } = await import('fflate')
  const zip = unzipSync(new Uint8Array(await f.arrayBuffer()), { filter: (x) => /\.xml$/.test(x.name) && x.originalSize < 40_000_000 })
  const xml = (n: string) => (zip[n] ? new DOMParser().parseFromString(strFromU8(zip[n]), 'application/xml') : null)
  const tag = (d: Document | Element, n: string) => [...d.getElementsByTagNameNS('*', n)]
  const urut = (awalan: RegExp) => Object.keys(zip).filter((n) => awalan.test(n)).sort((a, b) => Number(a.match(/\d+/)![0]) - Number(b.match(/\d+/)![0]))
  const paragraf = (d: Document) => tag(d, 'p').map((p) => tag(p, 't').map((t) => t.textContent).join('')).filter(Boolean).join('\n')
  if (jenis === 'docx') { const d = xml('word/document.xml'); return d ? paragraf(d) : '' }
  if (jenis === 'pptx') return urut(/^ppt\/slides\/slide\d+\.xml$/).map((n, i) => `[Slide ${i + 1}]\n${paragraf(xml(n)!)}`).join('\n\n')
  const s = xml('xl/sharedStrings.xml')
  const bersama = s ? tag(s, 'si').map((x) => tag(x, 't').map((t) => t.textContent).join('')) : []
  const buku = xml('xl/workbook.xml')
  const nama = buku ? tag(buku, 'sheet').map((x) => x.getAttribute('name')) : []
  return urut(/^xl\/worksheets\/sheet\d+\.xml$/).map((n, i) => `[Sheet ${nama[i] ?? i + 1}]\n${tag(xml(n)!, 'row').slice(0, 2000).map((b) => {
    const sel: string[] = []
    for (const c of tag(b, 'c')) {
      const kolom = [...(c.getAttribute('r') ?? '').replace(/\d/g, '')].reduce((a, x) => a * 26 + x.charCodeAt(0) - 64, 0) - 1
      const v = tag(c, 'v')[0]?.textContent ?? tag(c, 't').map((t) => t.textContent).join('')
      if (kolom < 200) sel[Math.max(0, kolom)] = c.getAttribute('t') === 's' ? bersama[Number(v)] ?? '' : v
    }
    return Array.from(sel, (x) => (/[",\n]/.test(x ?? '') ? `"${x.replaceAll('"', '""')}"` : x ?? '')).join(',')
  }).join('\n')}`).join('\n\n')
}

export async function bacaBerkas(f: File): Promise<Lampiran[]> {
  if (f.size > 40_000_000) throw new Error(`${f.name} terlalu besar (maksimal 40 MB).`)
  const akhir = f.name.split('.').pop()?.toLowerCase() ?? ''
  if (f.type.startsWith('image/') && f.type !== 'image/svg+xml') return [await unggah(f, f.name)]
  let teks: string
  try {
    if (akhir === 'pdf') return await bacaPdf(f)
    if (['docx', 'pptx', 'xlsx'].includes(akhir)) teks = await bacaOffice(f, akhir)
    else {
      teks = await f.slice(0, MAKS_TEKS * 4).text()
      if (teks.slice(0, 2000).includes('\0')) throw new Error('biner')
    }
  } catch (e) {
    if ((e as any).status) throw e
    throw new Error(`${f.name} tidak bisa dibaca. Coba PDF, Word, Excel, PowerPoint, gambar, atau file teks.`)
  }
  if (!teks.trim()) throw new Error(`${f.name} tidak berisi teks.`)
  return [{ jenis: 'teks', nama: f.name, teks: teks.slice(0, MAKS_TEKS) }]
}
