import { useEffect, useMemo, useRef, useState } from 'react'
import { Copy, Download, RotateCw, Save, Wrench, X } from 'lucide-react'
import { namaFile, unduh, type Kanvas } from './lib/inti.ts'
import { atur, kabari, kirim, lihat, suntingIsi } from './lib/toko.ts'
import { dokumenPratinjau } from './lib/pratinjau.ts'
import { EKSTENSI, Md } from './Md.tsx'
import { salin } from './Umum.tsx'

export function Panel({ semua, kunci, lepas, sibuk }: { semua: Kanvas[]; kunci: string; lepas?: Kanvas; sibuk: boolean }) {
  const k = lepas ?? semua.find((x) => x.kunci === kunci)
  const [lihatKode, setLihatKode] = useState(false)
  const [draf, setDraf] = useState<string | null>(null)
  const [muat, setMuat] = useState(0)
  const [galat, setGalat] = useState('')
  const bingkai = useRef<HTMLIFrameElement>(null)
  const kode = draf ?? k?.kode ?? ''
  const dok = k?.bahasa === 'markdown' || k?.bahasa === 'md'
  const versi = k && !lepas ? semua.filter((x) => x.judul === k.judul) : []
  useEffect(() => { setDraf(null); setGalat('') }, [kunci])
  useEffect(() => {
    const f = (e: MessageEvent) => { if (e.source === bingkai.current?.contentWindow && e.data?.rembuk === 'galat') setGalat(String(e.data.teks)) }
    addEventListener('message', f)
    return () => removeEventListener('message', f)
  }, [])
  const halaman = useMemo(() => (k?.lengkap && !lihatKode && !dok ? dokumenPratinjau(k.bahasa, kode) : null), [k?.kunci, k?.lengkap, lihatKode, muat, k?.kode])
  if (!k) return null
  const kodeTampil = lihatKode || !k.lengkap || (!dok && dokumenPratinjau(k.bahasa, '') === null)
  const simpan = () => {
    const id = lihat().id
    const s = id && lihat().obrolan[id].data.simpul[k.simpul]
    if (!s || draf === null || !s.isi.includes(k.kode)) return kabari('Perubahan ini tidak bisa disimpan. Salin kodenya dulu.', true)
    suntingIsi(k.simpul, s.isi.replace(k.kode, () => draf)); setDraf(null); kabari('Perubahan disimpan')
  }
  return (
    <aside className="panel" aria-label={`Kanvas ${k.judul}`}>
      <header>
        <h2>{k.judul}</h2>
        {versi.length > 1 && <select aria-label="Versi" value={k.kunci} onChange={(e) => atur({ panel: e.target.value })}>{versi.map((v, i) => <option key={v.kunci} value={v.kunci}>Versi {i + 1}</option>)}</select>}
        <button className="ikon" aria-label="Tutup kanvas" onClick={() => atur({ panel: null })}><X size={20} /></button>
      </header>
      <div className="panel-alat">
        <div className="pilah" role="tablist">
          <button role="tab" aria-selected={!kodeTampil} disabled={!k.lengkap} onClick={() => setLihatKode(false)}>{dok ? 'Dokumen' : 'Hasil'}</button>
          <button role="tab" aria-selected={kodeTampil} onClick={() => setLihatKode(true)}>{dok ? 'Tulisan' : 'Kode'}</button>
        </div>
        {draf !== null && !lepas && <button className="tombol kecil utama" onClick={simpan}><Save size={15} />Simpan</button>}
        <span className="regang" />
        {!dok && !kodeTampil && <button className="ikon" title="Jalankan ulang" aria-label="Jalankan ulang" onClick={() => { setGalat(''); setMuat(muat + 1) }}><RotateCw size={18} /></button>}
        <button className="ikon" title="Salin" aria-label="Salin isi" onClick={() => { salin(kode); kabari('Tersalin') }}><Copy size={18} /></button>
        <button className="ikon" title="Unduh" aria-label="Unduh" onClick={() => unduh(`${namaFile(k.judul)}.${EKSTENSI[k.bahasa] ?? 'txt'}`, kode)}><Download size={18} /></button>
      </div>
      {kodeTampil
        ? <textarea className="editor" spellCheck={false} aria-label="Isi kanvas" value={kode} readOnly={!k.lengkap || sibuk} onChange={(e) => setDraf(e.target.value)} />
        : dok ? <div className="panel-dok"><Md teks={kode} /></div>
          : <iframe key={muat} ref={bingkai} title={k.judul} sandbox="allow-scripts allow-forms allow-modals allow-downloads" srcDoc={halaman ?? ''} />}
      {galat && !kodeTampil && <div className="panel-galat" role="alert"><span>{galat}</span>{!lepas && <button className="tombol kecil" disabled={sibuk} onClick={() => { setGalat(''); kirim(`"${k.judul}" menampilkan galat ini:\n${galat}\n\nPerbaiki dan tulis ulang lengkap.`) }}><Wrench size={15} />Perbaiki</button>}</div>}
    </aside>
  )
}
