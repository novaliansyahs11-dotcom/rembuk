export type Lampiran = { jenis: 'gambar'; id: string; nama: string } | { jenis: 'teks'; nama: string; teks: string }
export type Sumber = { judul: string; url: string }
export type Pendapat = { model: string; nama: string; isi: string; status: 'menunggu' | 'menulis' | 'selesai' | 'gagal' }
export type Simpul = {
  id: string; induk: string | null; peran: 'user' | 'assistant'; isi: string; waktu: number
  pikir?: string; model?: string; mode?: string; web?: boolean; lampiran?: Lampiran[]; sumber?: Sumber[]; langkah?: string[]; rembuk?: Pendapat[]; galat?: string
}
export type Data = { simpul: Record<string, Simpul>; daun: string | null }
export type Setelan = { nama: string; tentang: string; gaya: string; memoriAktif: boolean; memori: string[]; saran: boolean }
export type Ruang = { id: string; jenis: 'proyek' | 'asisten'; nama: string; publik: boolean; tamu?: boolean; data: { ikon: string; keterangan: string; instruksi: string; pembuka: string[]; berkas: { nama: string; teks: string }[] } }
export type Baris = { id: string; judul: string; sematkan: number; ruang_id: string | null; updated_at: string; slug: string | null }
export type InfoModel = { router: 'aktif' | 'belum' | 'gagal' | 'memuat'; combo: string[]; cadangan: { id: string; nama: string; lihat: boolean }[]; cari?: boolean }

export const idBaru = () => crypto.randomUUID().replaceAll('-', '').slice(0, 20)

let sesi: Promise<unknown> | undefined
/** Memastikan akun tamu sudah ada sebelum menulis apa pun. */
export function pastikanSesi() {
  sesi ??= fetch('/api/tamu', { method: 'POST' }).then(async (r) => { if (!r.ok) throw new Error((await r.json().catch(() => null) as any)?.error ?? 'Server sedang bermasalah.') }, () => { throw new Error('Tidak ada sambungan internet.') }).catch((e) => { sesi = undefined; throw e })
  return sesi
}

export async function api<T = any>(jalur: string, opsi: { method?: string; isi?: unknown; mentah?: Blob; signal?: AbortSignal } = {}): Promise<T> {
  const tulis = opsi.isi !== undefined || opsi.mentah || (opsi.method && opsi.method !== 'GET')
  if (tulis && !['/kode/pakai', '/logout', '/akun'].includes(jalur)) await pastikanSesi()
  let r: Response
  try {
    r = await fetch(`/api${jalur}`, {
      method: opsi.method ?? (opsi.isi !== undefined || opsi.mentah ? 'POST' : 'GET'), signal: opsi.signal,
      headers: opsi.mentah ? { 'content-type': opsi.mentah.type } : opsi.isi !== undefined ? { 'content-type': 'application/json' } : undefined,
      body: opsi.mentah ?? (opsi.isi !== undefined ? JSON.stringify(opsi.isi) : undefined),
    })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    throw new Error('Tidak ada sambungan internet.')
  }
  const d = await r.json().catch(() => null) as any
  if (!r.ok) throw Object.assign(new Error(d?.error ?? 'Server sedang bermasalah. Coba lagi.'), { status: r.status })
  return d
}

/** Urutan pesan dari awal sampai cabang yang sedang tampil. */
export function jalur(d: Data, daun = d.daun): Simpul[] {
  const hasil: Simpul[] = []
  const lihat = new Set<string>()
  for (let id = daun; id && d.simpul[id] && !lihat.has(id); id = d.simpul[id].induk) { lihat.add(id); hasil.unshift(d.simpul[id]) }
  return hasil
}
export const saudara = (d: Data, s: Simpul) => Object.values(d.simpul).filter((x) => x.induk === s.induk).sort((a, b) => a.waktu - b.waktu)
export function daunTerbaru(d: Data, id: string): string {
  for (;;) {
    const anak = Object.values(d.simpul).filter((x) => x.induk === id).sort((a, b) => b.waktu - a.waktu)[0]
    if (!anak) return id
    id = anak.id
  }
}

/** Memisahkan tanda khusus (<think>, <ingat>, <lanjut>) dari jawaban yang dibaca pengguna. */
export function urai(teks: string) {
  let pikir = ''
  const ingat: string[] = []
  let lanjut: string[] = []
  let isi = teks.replace(/^\s*<think(?:ing)?>([\s\S]*?)(<\/think(?:ing)?>|$)/, (_, p) => { pikir = p.trim(); return '' })
  isi = isi.replace(/<ingat>([\s\S]*?)<\/ingat>/g, (_, p) => { if (p.trim()) ingat.push(p.trim()); return '' })
  isi = isi.replace(/<lanjut>([\s\S]*?)<\/lanjut>/g, (_, p) => { lanjut = p.split('|').map((x: string) => x.trim()).filter(Boolean).slice(0, 3); return '' })
  // Tanda yang belum selesai ditulis tidak perlu berkedip di layar.
  isi = isi.replace(/<(ingat|lanjut)>[\s\S]*$/, '').replace(/<\/?[a-z]{0,6}$/, '')
  return { isi: isi.trim(), pikir, ingat, lanjut }
}

export type Kanvas = { judul: string; bahasa: string; kode: string; simpul: string; lengkap: boolean; kunci: string }
export const TAMPIL = ['html', 'svg', 'mermaid', 'jsx', 'tsx', 'python', 'py', 'markdown', 'md', 'javascript', 'js']
export const judulMeta = (meta?: string | null) => meta?.match(/judul=["“']([^"”']+)["”']/)?.[1]?.trim()

/** Model kadang lupa memberi judul; program yang cukup panjang tetap dibuka sebagai kanvas. */
export function judulOtomatis(bahasa: string, kode: string) {
  if (!['html', 'svg', 'mermaid', 'jsx', 'tsx', 'python', 'py'].includes(bahasa) || kode.split('\n').length < 15) return undefined
  const m = kode.match(/<title[^>]*>([^<{]{2,60})</i) ?? kode.match(/<h1[^>]*>\s*([^<{]{2,60}?)\s*</i)
  return m?.[1].replace(/\s+/g, ' ').trim() || { html: 'Halaman web', svg: 'Gambar SVG', mermaid: 'Diagram', jsx: 'Aplikasi', tsx: 'Aplikasi' }[bahasa] || 'Program Python'
}

export function bacaKanvas(teks: string, simpul: string): Kanvas[] {
  const hasil: Kanvas[] = []
  let pagar = '', kini: Kanvas | null = null, isi: string[] = []
  const masuk = (k: Kanvas, lengkap: boolean) => {
    const kode = isi.join('\n'), judul = k.judul || judulOtomatis(k.bahasa, kode)
    if (judul) hasil.push({ ...k, judul, kode, lengkap, kunci: `${simpul}:${hasil.length}` })
  }
  for (const b of teks.split('\n')) {
    const m = b.match(/^\s{0,3}(`{3,}|~{3,})\s*(\S*)\s*(.*)$/)
    if (!pagar) {
      if (!m) continue
      pagar = m[1]; isi = []
      kini = { judul: judulMeta(`${m[2]} ${m[3]}`) ?? '', bahasa: m[2].toLowerCase(), kode: '', simpul, lengkap: false, kunci: '' }
    } else if (m && m[1][0] === pagar[0] && m[1].length >= pagar.length && !m[2]) {
      if (kini) masuk(kini, true)
      pagar = ''; kini = null
    } else isi.push(b)
  }
  if (kini) masuk(kini, false)
  return hasil
}

/** Menyiapkan rumus dan nomor sumber untuk Markdown, tanpa menyentuh isi kode. */
export function siapkanMd(teks: string, sumber?: Sumber[]) {
  return teks.split(/(^`{3,}[\s\S]*?(?:^`{3,}\s*$|$(?![\s\S]))|`[^`\n]+`)/m).map((b, i) => {
    if (i % 2) return b
    let t = b.replace(/\\\[([\s\S]*?)\\\]/g, (_, x) => `\n$$\n${x.trim()}\n$$\n`.replace(/\$\$/g, () => '$$')).replace(/\\\(([\s\S]*?)\\\)/g, (_, x) => `$$${x.trim()}$$`)
    if (sumber?.length) t = t.replace(/\[(\d{1,2}(?:\s*,\s*\d{1,2})*)\](?!\()/g, (utuh, n: string) =>
      n.split(',').map((x) => { const s = sumber[Number(x) - 1]; return s ? `[${x.trim()}](<${s.url}>)` : '' }).join('') || utuh)
    return t
  }).join('')
}

export function keMarkdown(judul: string, s: Simpul[]) {
  return `# ${judul}\n\n${s.map((x) => `**${x.peran === 'user' ? 'Kamu' : 'Rembuk'}**\n\n${urai(x.isi).isi}${x.sumber?.length ? `\n\nSumber:\n${x.sumber.map((y, i) => `${i + 1}. [${y.judul}](${y.url})`).join('\n')}` : ''}`).join('\n\n---\n\n')}\n`
}
export function unduh(nama: string, isi: string | Blob, tipe = 'text/plain') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(typeof isi === 'string' ? new Blob([isi], { type: `${tipe};charset=utf-8` }) : isi)
  a.download = nama
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
export const namaFile = (s: string) => s.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'rembuk'
