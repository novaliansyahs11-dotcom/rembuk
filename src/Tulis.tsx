import { useEffect, useRef, useState } from 'react'
import { ArrowUp, AudioLines, BookOpen, Brain, FileText, Globe, Image, LoaderCircle, Mic, Paperclip, Plus, Square, Telescope, Users, X } from 'lucide-react'
import type { Lampiran } from './lib/inti.ts'
import { atur, henti, kabari, kirim, useToko, type Mode } from './lib/toko.ts'
import { TERIMA, bacaBerkas } from './lib/berkas.ts'
import { bisaDengar, dengarkan } from './Suara.tsx'
import { Menu } from './Umum.tsx'

export const MODE: { id: Mode; nama: string; guna: string; ikon: typeof Users; isi: string }[] = [
  { id: 'rembuk', nama: 'Rembuk', guna: 'Tiga AI menjawab, lalu disimpulkan jadi satu', ikon: Users, isi: 'Tanya hal yang butuh lebih dari satu pendapat' },
  { id: 'riset', nama: 'Riset mendalam', guna: 'Mencari banyak sumber dan menulis laporan', ikon: Telescope, isi: 'Topik apa yang mau diteliti?' },
  { id: 'pikir', nama: 'Berpikir lebih lama', guna: 'Untuk soal sulit, hitungan, dan logika', ikon: Brain, isi: 'Tulis masalah yang sulit' },
  { id: 'belajar', nama: 'Belajar', guna: 'Dituntun langkah demi langkah, bukan diberi jawaban', ikon: BookOpen, isi: 'Mau belajar apa hari ini?' },
  { id: 'gambar', nama: 'Buat gambar', guna: 'Ceritakan gambarnya, AI yang melukis', ikon: Image, isi: 'Ceritakan gambar yang kamu mau' },
]

export function Tulis() {
  const { id, obrolan, mode, web, ruang, ruangBaru } = useToko()
  const sibuk = id ? obrolan[id]?.sibuk : undefined
  const [teks, setTeks] = useState('')
  const [lampiran, setLampiran] = useState<Lampiran[]>([])
  const [memuat, setMemuat] = useState(0)
  const [menu, setMenu] = useState(false)
  const [rekam, setRekam] = useState<(() => void) | null>(null)
  const kotak = useRef<HTMLTextAreaElement>(null), pilih = useRef<HTMLInputElement>(null)
  const m = MODE.find((x) => x.id === mode)
  const r = ruang.find((x) => x.id === (id ? obrolan[id]?.ruang_id : ruangBaru))
  const sentuh = matchMedia('(pointer: coarse)').matches

  useEffect(() => { const k = kotak.current!; k.style.height = 'auto'; k.style.height = `${Math.min(k.scrollHeight, 220)}px` }, [teks])
  useEffect(() => { if (!sentuh) kotak.current?.focus() }, [id, ruangBaru, mode])
  const tambah = async (f: File[]) => {
    for (const x of f.slice(0, 10)) {
      setMemuat((n) => n + 1)
      try { const h = await bacaBerkas(x); setLampiran((l) => [...l, ...h].slice(0, 10)) } catch (e) { kabari((e as Error).message, true) } finally { setMemuat((n) => n - 1) }
    }
  }
  useEffect(() => {
    const seret = (e: DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault() }
    const jatuh = (e: DragEvent) => { if (e.dataTransfer?.files.length) { e.preventDefault(); tambah([...e.dataTransfer.files]) } }
    addEventListener('dragover', seret); addEventListener('drop', jatuh)
    return () => { removeEventListener('dragover', seret); removeEventListener('drop', jatuh) }
  }, [])
  const bisa = (teks.trim() || (lampiran.length && mode !== 'gambar')) && !memuat && !sibuk
  const lepas = () => {
    if (!bisa) return
    rekam?.()
    const t = teks.trim(), l = lampiran
    setTeks(''); setLampiran([])
    kirim(t, l)
    if (mode === 'riset' || mode === 'gambar') atur({ mode: 'biasa' })
  }
  const dikte = () => {
    if (rekam) return rekam()
    const awal = teks ? `${teks.trimEnd()} ` : ''
    const stop = dengarkan((t) => setTeks(awal + t), (g) => { setRekam(null); if (g) kabari(g, true) })
    setRekam(() => stop)
  }
  return (
    <form className={`tulis ${mode === 'rembuk' ? 'rembuk' : ''}`} onSubmit={(e) => { e.preventDefault(); lepas() }}>
      {(lampiran.length > 0 || memuat > 0) && <div className="lampiran">
        {lampiran.map((l, i) => <span key={i} className="berkas">{l.jenis === 'gambar' ? <img src={`/api/berkas/${l.id}`} alt="" /> : <FileText size={18} />}<span>{l.nama}</span>
          <button type="button" className="ikon" aria-label={`Buang ${l.nama}`} onClick={() => setLampiran(lampiran.filter((_, j) => j !== i))}><X size={14} /></button></span>)}
        {memuat > 0 && <span className="berkas"><LoaderCircle className="berputar" size={18} />Membaca berkas</span>}
      </div>}
      <textarea ref={kotak} rows={1} value={teks} aria-label="Tulis pesan" placeholder={m?.isi ?? (r ? `Tulis ke ${r.nama}` : 'Tulis pesan')}
        onChange={(e) => setTeks(e.target.value)}
        onPaste={(e) => { const f = [...e.clipboardData.files]; if (f.length) { e.preventDefault(); tambah(f) } }}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !sentuh && !e.nativeEvent.isComposing) { e.preventDefault(); lepas() } }} />
      <div className="tulis-bawah">
        <span className="jangkar">
          <button type="button" className="ikon" aria-label="Lampiran dan mode" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}><Plus size={22} /></button>
          {menu && <Menu tutup={() => setMenu(false)} kelas="atas besar">
            <button type="button" role="menuitem" onClick={() => { setMenu(false); pilih.current!.click() }}><Paperclip size={18} /><span>Foto atau berkas<small>PDF, Word, Excel, PowerPoint, kode</small></span></button>
            <hr />
            {MODE.map((x) => <button type="button" role="menuitemradio" aria-checked={mode === x.id} key={x.id} onClick={() => { setMenu(false); atur({ mode: mode === x.id ? 'biasa' : x.id }) }}><x.ikon size={18} /><span>{x.nama}<small>{x.guna}</small></span></button>)}
          </Menu>}
        </span>
        <button type="button" className={`cip ${web ? 'aktif' : ''}`} aria-pressed={web} onClick={() => atur({ web: !web })}><Globe size={16} />Web</button>
        {m && <button type="button" className="cip aktif" onClick={() => atur({ mode: 'biasa' })} aria-label={`Matikan mode ${m.nama}`}><m.ikon size={16} />{m.nama}<X size={14} /></button>}
        <span className="regang" />
        {bisaDengar && !sibuk && <button type="button" className={`ikon ${rekam ? 'merekam' : ''}`} aria-label={rekam ? 'Berhenti mendikte' : 'Dikte'} title="Dikte" onClick={dikte}><Mic size={20} /></button>}
        {sibuk ? <button type="button" className="kirim" aria-label="Hentikan jawaban" onClick={henti}><Square size={16} fill="currentColor" /></button>
          : bisaDengar && !teks && !lampiran.length ? <button type="button" className="kirim" aria-label="Mode suara" title="Mode suara" onClick={() => atur({ dialog: { jenis: 'suara' } })}><AudioLines size={20} /></button>
            : <button className="kirim" disabled={!bisa} aria-label="Kirim"><ArrowUp size={20} /></button>}
      </div>
      <input ref={pilih} type="file" multiple hidden accept={TERIMA} onChange={(e) => { tambah([...e.target.files!]); e.target.value = '' }} />
    </form>
  )
}
