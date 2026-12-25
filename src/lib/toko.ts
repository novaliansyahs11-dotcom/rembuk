import { useSyncExternalStore } from 'react'
import { api, idBaru, jalur, pastikanSesi, urai, type Baris, type Data, type InfoModel, type Lampiran, type Pendapat, type Ruang, type Setelan, type Simpul, type Sumber } from './inti.ts'
import { deltaText, pikirText, sseReader } from './sse.ts'

export type Obrolan = { id: string; judul: string; ruang_id: string | null; versi: number; data: Data; sementara: boolean; sibuk?: { status: string; ctl: AbortController; simpul: string } }
export type Mode = 'biasa' | 'rembuk' | 'pikir' | 'riset' | 'belajar' | 'gambar'
type Dialog = null | { jenis: 'setelan' } | { jenis: 'ruang'; tipe: 'proyek' | 'asisten'; ruang?: Ruang } | { jenis: 'bagikan'; id: string } | { jenis: 'cari' } | { jenis: 'suara' }
type Keadaan = {
  siap: boolean; user: { name: string; picture: string | null; google: boolean } | null; google: boolean; setelan: Setelan
  model: InfoModel; daftar: Baris[]; ruang: Ruang[]; obrolan: Record<string, Obrolan>
  id: string | null; ruangBaru: string | null; sementara: boolean
  pilih: string; mode: Mode; web: boolean; samping: boolean; dialog: Dialog; panel: string | null; kabar: { teks: string; galat?: boolean } | null
}
const simpan = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch { /* penyimpanan dimatikan */ } return null }

let s: Keadaan = {
  siap: false, user: null, google: false, setelan: { nama: '', tentang: '', gaya: '', memoriAktif: true, memori: [], saran: true },
  model: { router: 'memuat', combo: [], cadangan: [] }, daftar: [], ruang: [], obrolan: {}, id: null, ruangBaru: null, sementara: false,
  pilih: simpan('rb_model') ?? '', mode: 'biasa', web: false, samping: false, dialog: null, panel: null, kabar: null,
}
const pendengar = new Set<() => void>()
export const lihat = () => s
export function atur(p: Partial<Keadaan>) { s = { ...s, ...p }; pendengar.forEach((f) => f()) }
export const useToko = () => useSyncExternalStore((f) => { pendengar.add(f); return () => pendengar.delete(f) }, lihat)

let waktuKabar: ReturnType<typeof setTimeout>
export function kabari(teks: string, galat = false) { clearTimeout(waktuKabar); atur({ kabar: { teks, galat } }); waktuKabar = setTimeout(() => atur({ kabar: null }), galat ? 6000 : 3200) }
const pesanGalat = (e: unknown) => (e instanceof Error ? e.message : 'Ada yang salah. Coba lagi.')
export const coba = async (f: () => Promise<unknown>) => { try { await f() } catch (e) { kabari(pesanGalat(e), true) } }

function ubah(id: string, p: Partial<Obrolan> | ((o: Obrolan) => Partial<Obrolan>)) {
  const o = s.obrolan[id]
  if (o) atur({ obrolan: { ...s.obrolan, [id]: { ...o, ...(typeof p === 'function' ? p(o) : p) } } })
}
function ubahSimpul(id: string, simpul: string, p: Partial<Simpul>) {
  ubah(id, (o) => (o.data.simpul[simpul] ? { data: { ...o.data, simpul: { ...o.data.simpul, [simpul]: { ...o.data.simpul[simpul], ...p } } } } : {}))
}

// ---------- Memuat ----------
export const muatDaftar = async () => atur({ daftar: await api<Baris[]>('/obrolan') })
export const muatRuang = async () => { const r = await api<Ruang[]>('/ruang'); atur({ ruang: [...r, ...s.ruang.filter((x) => x.tamu && !r.some((y) => y.id === x.id))] }) }
export const muatModel = async () => { atur({ model: { ...s.model, router: 'memuat' } }); atur({ model: await api<InfoModel>('/model').catch(() => ({ ...s.model, router: 'gagal' as const })) }) }
export async function mulai() {
  const [me] = await Promise.all([api('/me'), muatDaftar(), muatRuang()])
  atur({ siap: true, user: me.user, google: me.google, setelan: me.setelan })
  muatModel()
}
async function pastikanAsisten(id: string | null) {
  if (!id || s.ruang.some((r) => r.id === id)) return
  const r = await api<Ruang>(`/asisten/${id}`).catch(() => null)
  if (r) atur({ ruang: [...s.ruang, r] })
}

export function pergi(alamat: string, ganti = false) { history[ganti ? 'replaceState' : 'pushState'](null, '', alamat); bukaAlamat() }
export async function bukaAlamat() {
  const [, a, b] = location.pathname.split('/')
  atur({ samping: false, panel: null })
  if (a === 'c' && b) {
    atur({ id: b, mode: 'biasa', web: false })
    if (!s.obrolan[b]) {
      try {
        const o = await api(`/obrolan/${b}`)
        await pastikanAsisten(o.ruang_id)
        if (!s.obrolan[b]) atur({ obrolan: { ...s.obrolan, [b]: { ...o, sementara: false } } })
      } catch (e) { kabari(pesanGalat(e), true); if (s.id === b) pergi('/', true) }
    }
  } else if ((a === 'a' || a === 'p') && b) {
    atur({ id: null, ruangBaru: b, sementara: false, mode: 'biasa' })
    await pastikanAsisten(b)
    if (!s.ruang.some((r) => r.id === b)) { kabari('Asisten atau proyek ini tidak ada atau tidak dibagikan.', true); pergi('/', true) }
  } else atur({ id: null, ruangBaru: null, sementara: false })
}

// ---------- Menyimpan ----------
const antre: Record<string, Promise<void>> = {}
export function simpanObrolan(id: string) {
  const jalan = async () => {
    const o = s.obrolan[id]
    if (!o || o.sementara) return
    const { versi } = await api(`/obrolan/${id}`, { method: 'PUT', isi: { judul: o.judul, data: o.data, ruang_id: o.ruang_id, versi: o.versi } })
    ubah(id, { versi })
    const lama = s.daftar.find((d) => d.id === id)
    const baris: Baris = { id, judul: s.obrolan[id]?.judul ?? o.judul, sematkan: lama?.sematkan ?? 0, ruang_id: o.ruang_id, updated_at: new Date().toISOString(), slug: lama?.slug ?? null }
    atur({ daftar: [baris, ...s.daftar.filter((d) => d.id !== id)].sort((x, y) => y.sematkan - x.sematkan) })
  }
  antre[id] = (antre[id] ?? Promise.resolve()).then(jalan).catch((e) => kabari(`Belum tersimpan: ${pesanGalat(e)}`, true))
  return antre[id]
}
export async function simpanSetelan(p: Partial<Setelan>) {
  const lama = s.setelan
  atur({ setelan: { ...lama, ...p } })
  try { atur({ setelan: await api<Setelan>('/setelan', { method: 'PUT', isi: s.setelan }) }) } catch (e) { atur({ setelan: lama }); throw e }
}
export async function ubahBaris(id: string, p: { judul?: string; sematkan?: boolean; ruang_id?: string | null }) {
  await api(`/obrolan/${id}`, { method: 'PATCH', isi: p })
  if (p.judul) ubah(id, { judul: p.judul })
  if ('ruang_id' in p) ubah(id, { ruang_id: p.ruang_id ?? null })
  await muatDaftar()
}
export async function hapusObrolan(id: string) {
  s.obrolan[id]?.sibuk?.ctl.abort()
  await antre[id]
  await api(`/obrolan/${id}`, { method: 'DELETE' })
  const { [id]: _, ...sisa } = s.obrolan
  atur({ obrolan: sisa, daftar: s.daftar.filter((d) => d.id !== id) })
  if (s.id === id) pergi('/', true)
}

// ---------- Berbicara dengan AI ----------
type Kirim = { role: string; isi: string; gambar?: string[] }
const keKirim = (x: Simpul): Kirim => {
  const dok = (x.lampiran ?? []).flatMap((l) => (l.jenis === 'teks' ? [`<berkas nama="${l.nama}">\n${l.teks}\n</berkas>`] : []))
  return { role: x.peran, isi: [...dok, urai(x.isi).isi].join('\n\n'), gambar: x.peran === 'user' ? (x.lampiran ?? []).flatMap((l) => (l.jenis === 'gambar' ? [l.id] : [])) : [] }
}
async function alirkan(isi: Record<string, unknown>, signal: AbortSignal, pada: { status?: (t: string) => void; model?: (t: string) => void; teks: (t: string, pikir: string) => void }) {
  await pastikanSesi()
  const r = await fetch('/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(isi), signal })
    .catch((e) => { throw (e as Error).name === 'AbortError' ? e : new Error('Tidak ada sambungan internet.') })
  if (!r.ok || !r.body) throw new Error(((await r.json().catch(() => null)) as any)?.error ?? 'AI tidak bisa dihubungi.')
  const rd = r.body.getReader(), dec = new TextDecoder(), baca = sseReader()
  let teks = '', pikir = '', selesai = false, akhir = 0
  for (;;) {
    const { done, value } = await rd.read()
    if (done) break
    for (const d of baca(dec.decode(value, { stream: true })) as any[]) {
      if (d.rb) {
        if (d.rb.error) { pada.teks(teks, pikir); throw new Error(d.rb.error) }
        if (d.rb.status) pada.status?.(d.rb.status)
        if (d.rb.model) pada.model?.(d.rb.model)
        if (d.rb.selesai) selesai = true
      } else { teks += deltaText(d); pikir += pikirText(d) }
    }
    if (Date.now() - akhir > 60) { akhir = Date.now(); pada.teks(teks, pikir) }
  }
  pada.teks(teks, pikir)
  if (!selesai) throw new Error('Jawaban terputus di tengah jalan.')
  if (!urai(teks).isi) throw new Error('AI tidak memberi jawaban. Coba lagi atau ganti model.')
  return teks
}

type HasilCari = { judul: string; url: string; cuplikan: string; isi?: string }
const konteksCari = (h: HasilCari[]) => `<hasil_pencarian>\n${h.map((x, i) => `[${i + 1}] ${x.judul}\n${x.url}\n${x.cuplikan}\n${x.isi ?? ''}`).join('\n\n')}\n</hasil_pencarian>\n\nJawab berdasarkan hasil pencarian di atas dan beri nomor sumber seperti [1] tepat setelah pernyataan yang didukungnya. Kalau hasilnya tidak memuat jawabannya, katakan begitu.\n\n`
const TAUTAN = /https?:\/\/[^\s<>"')\]]+/g

/** Peserta Rembuk: sampai dua combo, sisanya AI bawaan, selalu tiga. */
export function pesertaRembuk(m: InfoModel, pilih: string) {
  const combo = pilih && !pilih.startsWith('@cf/') ? [pilih, ...m.combo.filter((x) => x !== pilih)] : m.combo
  return [...combo.slice(0, 2).map((id) => ({ model: id, nama: id })), ...m.cadangan.map((c) => ({ model: c.id, nama: c.nama }))].slice(0, 3)
}

async function jawab(id: string, tanya: Simpul, opsi: { mode: Mode; web: boolean; model: string }) {
  const o = s.obrolan[id]
  const { mode } = opsi
  const simpul: Simpul = { id: idBaru(), induk: tanya.id, peran: 'assistant', isi: '', waktu: Date.now(), mode: mode === 'biasa' ? undefined : mode, web: opsi.web || undefined }
  const ctl = new AbortController()
  ubah(id, { data: { simpul: { ...o.data.simpul, [simpul.id]: simpul }, daun: simpul.id }, sibuk: { status: 'Menyiapkan jawaban', ctl, simpul: simpul.id } })
  const status = (t: string) => ubah(id, (x) => (x.sibuk ? { sibuk: { ...x.sibuk, status: t } } : {}))
  const tulis = (p: Partial<Simpul>) => ubahSimpul(id, simpul.id, p)
  const riwayat = jalur(o.data, tanya.id)
  const pesan = riwayat.map(keKirim)
  const dasar = { ruang: o.ruang_id, sementara: o.sementara, mode }
  if (!o.sementara) simpanObrolan(id)
  try {
    if (mode === 'gambar') {
      status('Menggambar')
      const g = await api<{ id: string }>('/gambar', { isi: { prompt: tanya.isi }, signal: ctl.signal })
      tulis({ isi: 'Ini gambarnya. Ubah deskripsinya kalau mau versi lain.', lampiran: [{ jenis: 'gambar', id: g.id, nama: tanya.isi.slice(0, 80) }] })
    } else {
      const hasil: HasilCari[] = []
      const tambah = (h: HasilCari[]) => { for (const x of h) if (!hasil.some((y) => y.url === x.url)) hasil.push(x) }
      const urls = tanya.isi.match(TAUTAN) ?? []
      const ringkas = riwayat.slice(-3).map((x) => `${x.peran === 'user' ? 'Pengguna' : 'AI'}: ${urai(x.isi).isi.slice(0, 700)}`).join('\n')
      if (mode === 'riset') {
        status('Menyusun rencana riset')
        const rencana = await alirkan({ ...dasar, mode: '', sementara: true, model: opsi.model, pesan: [...pesan.slice(0, -1), { role: 'user', isi: `${pesan.at(-1)!.isi}\n\nJangan dijawab dulu. Tulis 4 kueri mesin pencari yang saling melengkapi untuk meneliti ini, satu kueri per baris, tanpa nomor dan tanpa penjelasan.` }] }, ctl.signal, { teks: () => {} })
        const kueri = urai(rencana).isi.split('\n').map((x) => x.replace(/^[\s\-*\d.)"]+|["]+$/g, '').trim()).filter((x) => x.length > 3 && x.length < 160).slice(0, 4)
        const langkah: string[] = []
        for (const q of kueri.length ? kueri : [tanya.isi.slice(0, 200)]) {
          status(`Mencari: ${q}`); langkah.push(q); tulis({ langkah: [...langkah] })
          tambah((await api<{ hasil: HasilCari[] }>('/cari', { isi: { q, urls: langkah.length === 1 ? urls : [] }, signal: ctl.signal })).hasil.slice(0, 7))
          tulis({ sumber: hasil.map(({ judul, url }) => ({ judul, url })) })
        }
        status(`Membaca ${hasil.length} sumber`)
      } else if (opsi.web || urls.length) {
        status(opsi.web ? 'Mencari di web' : 'Membuka tautan')
        const r = await api<{ q: string; hasil: HasilCari[] }>('/cari', { isi: { obrolan: opsi.web ? ringkas : '', urls }, signal: ctl.signal })
        tambah(r.hasil)
        if (r.q) tulis({ langkah: [r.q] })
      }
      const sumber: Sumber[] = hasil.map(({ judul, url }) => ({ judul, url }))
      if (sumber.length) { tulis({ sumber }); pesan.at(-1)!.isi = konteksCari(hasil).slice(0, 90_000) + pesan.at(-1)!.isi }
      else if (opsi.web || mode === 'riset') pesan.at(-1)!.isi += '\n\n(Pencarian web tidak menemukan hasil. Beri tahu pengguna, lalu jawab sebisanya dari pengetahuanmu.)'

      const satu = { teks: (t: string, p: string) => tulis({ isi: t, pikir: p || undefined }), status, model: (m: string) => tulis({ model: m }) }
      if (mode === 'rembuk') {
        const peserta = pesertaRembuk(s.model, opsi.model)
        const suara: Pendapat[] = peserta.map((p) => ({ ...p, isi: '', status: 'menunggu' }))
        const catat = (i: number, p: Partial<Pendapat>) => { suara[i] = { ...suara[i], ...p }; tulis({ rembuk: [...suara] }) }
        tulis({ rembuk: [...suara] })
        status(`${suara.length} AI sedang berpendapat`)
        await Promise.all(peserta.map(async (p, i) => {
          try {
            await alirkan({ ...dasar, tunggal: true, model: p.model, pesan }, ctl.signal, { teks: (t) => catat(i, { isi: urai(t).isi, status: 'menulis' }), model: (m) => catat(i, { nama: m }) })
            catat(i, { status: 'selesai' })
          } catch (e) { if (ctl.signal.aborted) throw e; catat(i, { status: 'gagal', isi: pesanGalat(e) }) }
        }))
        const sah = suara.filter((x) => x.status === 'selesai')
        if (!sah.length) throw new Error('Tidak ada AI yang berhasil menjawab. Coba lagi sebentar.')
        status('Menyimpulkan')
        const akhir = pesan.at(-1)!
        await alirkan({ ...dasar, model: opsi.model, pesan: [...pesan.slice(0, -1), { ...akhir, isi: `${akhir.isi}\n\n<pendapat_ai>\n${sah.map((x, i) => `Pendapat ${i + 1} (${x.nama}):\n${x.isi}`).join('\n\n---\n\n')}\n</pendapat_ai>\n\nKamu pemimpin rembuk. Bandingkan pendapat di atas, periksa mana yang benar, lalu tulis satu jawaban terbaik untuk pengguna. Setelah itu tambahkan bagian singkat berjudul "Sepakat dan beda" yang menyebut hal yang disepakati dan hal yang berbeda (sebut nama AI-nya). Kalau ada yang keliru, katakan.` }] }, ctl.signal, satu)
      } else await alirkan({ ...dasar, model: opsi.model, pesan }, ctl.signal, satu)

      const u = urai(s.obrolan[id]?.data.simpul[simpul.id]?.isi ?? '')
      if (u.ingat.length && !o.sementara && s.setelan.memoriAktif) {
        const baru = u.ingat.filter((x) => !s.setelan.memori.includes(x))
        if (baru.length) simpanSetelan({ memori: [...s.setelan.memori, ...baru] }).then(() => kabari(`Diingat: ${baru.join('; ')}`)).catch(() => {})
      }
    }
  } catch (e) {
    if (!ctl.signal.aborted) tulis({ galat: pesanGalat(e) })
    else if (!s.obrolan[id]?.data.simpul[simpul.id]?.isi) tulis({ galat: 'Dihentikan.' })
  } finally {
    ubah(id, { sibuk: undefined })
    const k = s.obrolan[id]
    if (k && !k.sementara) {
      if (k.judul === 'Obrolan baru') {
        const awal = riwayat[0]
        const j = await api<{ judul: string }>('/judul', { isi: { teks: awal.isi || awal.lampiran?.[0]?.nama || '' } }).catch(() => null)
        ubah(id, (x) => (x.judul === 'Obrolan baru' ? { judul: j?.judul || awal.isi.slice(0, 50) || 'Lampiran' } : {}))
      }
      await simpanObrolan(id)
      if (!s.user) api('/me').then((m) => atur({ user: m.user })).catch(() => {})
    }
  }
  return s.obrolan[id]?.data.simpul[simpul.id]
}

export const opsiKini = () => ({ mode: s.mode, web: s.web, model: s.pilih })
export async function kirim(isi: string, lampiran: Lampiran[] = [], ganti?: Simpul) {
  let id = s.id
  if (!id) {
    id = idBaru()
    const o: Obrolan = { id, judul: 'Obrolan baru', ruang_id: s.ruangBaru, versi: 0, data: { simpul: {}, daun: null }, sementara: s.sementara }
    atur({ obrolan: { ...s.obrolan, [id]: o }, id })
    if (!o.sementara) history.pushState(null, '', `/c/${id}`)
  }
  const o = s.obrolan[id]
  if (!o || o.sibuk) return
  const u: Simpul = { id: idBaru(), induk: ganti ? ganti.induk : o.data.daun, peran: 'user', isi, waktu: Date.now(), lampiran: lampiran.length ? lampiran : undefined }
  ubah(id, { data: { simpul: { ...o.data.simpul, [u.id]: u }, daun: u.id } })
  return jawab(id, u, opsiKini())
}
export function ulangi(balasan: Simpul, model?: string) {
  const o = s.id && s.obrolan[s.id]
  if (!o || o.sibuk || !balasan.induk) return
  const m = (balasan.mode as Mode) ?? 'biasa'
  return jawab(o.id, o.data.simpul[balasan.induk], { mode: m, web: Boolean(balasan.web), model: model ?? s.pilih })
}
export const henti = () => { if (s.id) s.obrolan[s.id]?.sibuk?.ctl.abort() }
export function pilihCabang(daun: string) { if (s.id && !s.obrolan[s.id].sibuk) { ubah(s.id, (o) => ({ data: { ...o.data, daun } })); simpanObrolan(s.id) } }
export function suntingIsi(simpul: string, isi: string) { if (s.id) { ubahSimpul(s.id, simpul, { isi }); return simpanObrolan(s.id) } }
export function pilihModel(id: string) { simpan('rb_model', id); atur({ pilih: id }) }
export async function lanjutkanSalinan(judul: string, data: Data) {
  const id = idBaru()
  atur({ obrolan: { ...s.obrolan, [id]: { id, judul, ruang_id: null, versi: 0, data, sementara: false } } })
  await simpanObrolan(id)
  pergi(`/c/${id}`)
}
/** Tema: 'sistem' mengikuti perangkat. */
export const bacaTema = () => simpan('rb_tema') ?? 'sistem'
export function pasangTema(t?: string) {
  if (t) simpan('rb_tema', t)
  const v = t ?? bacaTema()
  document.documentElement.dataset.tema = v === 'sistem' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang') : v
}
