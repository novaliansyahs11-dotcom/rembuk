import { StrictMode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ChevronDown, Download, EyeOff, Menu as IkonMenu, Pencil, Share2, SquarePen } from 'lucide-react'
import '@fontsource-variable/bricolage-grotesque/index.css'
import '@fontsource-variable/instrument-sans/index.css'
import '@fontsource-variable/jetbrains-mono/index.css'
import 'katex/dist/katex.min.css'
import './gaya.css'
import { api, bacaKanvas, jalur, keMarkdown, namaFile, unduh, urai, type Data, type Kanvas } from './lib/inti.ts'
import { atur, bukaAlamat, coba, kabari, kirim, lanjutkanSalinan, mulai, muatModel, pasangTema, pergi, pilihModel, useToko } from './lib/toko.ts'
import { Pesan } from './Pesan.tsx'
import { Panel } from './Panel.tsx'
import { MODE, Tulis } from './Tulis.tsx'
import { Samping } from './Samping.tsx'
import { DialogBagikan, DialogCari, DialogRuang, DialogSetelan } from './Dialog.tsx'
import { ModeSuara } from './Suara.tsx'
import { Lingkar, Menu } from './Umum.tsx'

function PilihModel() {
  const { model, pilih } = useToko()
  const [buka, setBuka] = useState(false)
  const nama = !pilih ? 'Otomatis' : model.cadangan.find((x) => x.id === pilih)?.nama ?? pilih
  const pakai = (id: string) => { pilihModel(id); setBuka(false) }
  return (
    <span className="jangkar">
      <button className="pilih-model" aria-haspopup="menu" aria-expanded={buka} onClick={() => setBuka(!buka)}><span>{nama}</span><ChevronDown size={16} /></button>
      {buka && <Menu tutup={() => setBuka(false)} kelas="besar">
        <button role="menuitemradio" aria-checked={!pilih} onClick={() => pakai('')}><span>Otomatis<small>Combo utama, pindah ke cadangan kalau gagal</small></span></button>
        <p>Combo 9Router</p>
        {model.combo.map((c) => <button role="menuitemradio" aria-checked={pilih === c} key={c} onClick={() => pakai(c)}><span>{c}</span></button>)}
        {!model.combo.length && <p className="redup">{{ memuat: 'Membangunkan 9Router, bisa sampai satu menit.', belum: 'Kunci 9Router belum dipasang.', gagal: 'Tidak bisa dihubungi.', aktif: 'Belum ada combo.' }[model.router]}</p>}
        {model.router === 'gagal' && <button onClick={() => muatModel()}>Hubungi lagi</button>}
        <p>Cadangan</p>
        {model.cadangan.map((c) => <button role="menuitemradio" aria-checked={pilih === c.id} key={c.id} onClick={() => pakai(c.id)}><span>{c.nama}{c.lihat && <small>Bisa melihat gambar</small>}</span></button>)}
      </Menu>}
    </span>
  )
}

function Beranda() {
  const { setelan, ruangBaru, ruang, sementara, mode } = useToko()
  const r = ruang.find((x) => x.id === ruangBaru)
  const jam = new Date().getHours()
  const salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam'
  return (
    <div className="beranda">
      {r ? <><span className="emoji besar">{r.data.ikon}</span><h1>{r.nama}</h1>{r.data.keterangan && <p>{r.data.keterangan}</p>}{r.jenis === 'proyek' && <p>{r.data.berkas.length ? `${r.data.berkas.length} berkas ikut dibaca di setiap obrolan proyek ini.` : 'Obrolan baru di sini memakai instruksi proyek.'}</p>}</>
        : sementara ? <><EyeOff size={40} /><h1>Obrolan sementara</h1><p>Tidak disimpan di riwayat dan tidak memakai ingatan. Hilang begitu halaman ditutup.</p></>
          : <><Lingkar ukuran={84} /><h1>{salam}{setelan.nama && `, ${setelan.nama}`}</h1></>}
      <Tulis />
      {r?.data.pembuka.length ? <div className="lanjut">{r.data.pembuka.map((x) => <button key={x} onClick={() => kirim(x)}>{x}</button>)}</div>
        : !r && <div className="mode-pilihan">{MODE.map((m) => <button key={m.id} className={m.id === 'rembuk' ? 'rembuk' : undefined} aria-pressed={mode === m.id} onClick={() => atur({ mode: mode === m.id ? 'biasa' : m.id })}><m.ikon size={20} /><span><b>{m.nama}</b><small>{m.guna}</small></span></button>)}</div>}
    </div>
  )
}

function Percakapan({ setLepas }: { setLepas: (k: Kanvas) => void }) {
  const { id, obrolan } = useToko()
  const o = obrolan[id!]
  const gulung = useRef<HTMLDivElement>(null)
  const [jauh, setJauh] = useState(false)
  const tempel = useRef(true)
  const daftar = o ? jalur(o.data) : []
  const buka = useCallback((simpul: string, k: { judul?: string; bahasa: string; kode: string }) => {
    if (k.judul) {
      const isi = urai((lihatSimpul(simpul)?.isi ?? '')).isi
      const cocok = bacaKanvas(isi, simpul).filter((x) => x.judul === k.judul)
      const ada = cocok.find((x) => x.kode === k.kode) ?? cocok.at(-1)
      if (ada) return atur({ panel: ada.kunci })
    }
    setLepas({ judul: k.judul ?? 'Pratinjau', bahasa: k.bahasa, kode: k.kode, simpul, lengkap: true, kunci: `lepas-${Date.now()}` })
  }, [])
  const lihatSimpul = (x: string) => simpulRef.current?.[x]
  const simpulRef = useRef(o?.data.simpul)
  simpulRef.current = o?.data.simpul
  useEffect(() => { tempel.current = true }, [id, daftar.length])
  useEffect(() => { const g = gulung.current; if (g && tempel.current) g.scrollTop = g.scrollHeight })
  if (!o) return <div className="memuat"><Lingkar putar ukuran={56} /></div>
  return (
    <>
      <div className="gulung utama-gulung" ref={gulung} onScroll={(e) => { const g = e.currentTarget, sisa = g.scrollHeight - g.scrollTop - g.clientHeight; tempel.current = sisa < 60; if (jauh !== sisa > 300) setJauh(sisa > 300) }}>
        <div className="kolom">{daftar.map((s, i) => <Pesan key={s.id} s={s} data={o.data} akhir={i === daftar.length - 1} sibuk={o.sibuk && (i === daftar.length - 1 || s.peran === 'user') ? o.sibuk.status : o.sibuk ? ' ' : undefined} buka={buka} />)}</div>
      </div>
      <div className="kaki">
        {jauh && <button className="turun" aria-label="Ke pesan terbaru" onClick={() => { tempel.current = true; gulung.current!.scrollTo({ top: 1e9, behavior: 'smooth' }) }}><ArrowDown size={18} /></button>}
        <Tulis />
        <small className="redup">AI bisa keliru. Periksa hal penting.</small>
      </div>
    </>
  )
}

function App() {
  const t = useToko()
  const o = t.id ? t.obrolan[t.id] : undefined
  const [lepas, setLepas] = useState<Kanvas>()
  const ruang = t.ruang.find((r) => r.id === (o ? o.ruang_id : t.id ? null : t.ruangBaru))
  const kanvas = useMemo(() => (o ? jalur(o.data).filter((s) => s.peran === 'assistant').flatMap((s) => bacaKanvas(urai(s.isi).isi, s.id)) : []), [o?.data])
  const jumlah = useRef({ id: '', n: 0 })
  useEffect(() => { mulai().then(bukaAlamat).catch((e) => { kabari(e.message, true); atur({ siap: true }) }); if (new URLSearchParams(location.search).get('masuk') === 'gagal') { history.replaceState(null, '', '/'); kabari('Masuk dengan Google tidak berhasil.', true) } }, [])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (!(e.ctrlKey || e.metaKey)) return; if (e.key.toLowerCase() === 'k') { e.preventDefault(); atur({ dialog: { jenis: 'cari' } }) } if (e.shiftKey && e.key.toLowerCase() === 'o') { e.preventDefault(); pergi('/') } }
    addEventListener('keydown', k); addEventListener('popstate', bukaAlamat)
    return () => { removeEventListener('keydown', k); removeEventListener('popstate', bukaAlamat) }
  }, [])
  // Kanvas baru langsung terbuka di layar lebar.
  useEffect(() => {
    const lama = jumlah.current
    if (o?.sibuk && lama.id === t.id && kanvas.length > lama.n && innerWidth > 1000) atur({ panel: kanvas.at(-1)!.kunci })
    jumlah.current = { id: t.id ?? '', n: kanvas.length }
  }, [kanvas.length, t.id])
  useEffect(() => { document.title = o && o.judul !== 'Obrolan baru' ? `${o.judul} - Rembuk` : 'Rembuk' }, [o?.judul])
  useEffect(() => { if (lepas) atur({ panel: lepas.kunci }) }, [lepas])
  if (!t.siap) return <div className="memuat"><Lingkar putar ukuran={56} /></div>
  const d = t.dialog
  const adaPanel = t.panel && (lepas?.kunci === t.panel || kanvas.some((k) => k.kunci === t.panel))
  return (
    <div className={`app ${t.samping ? 'buka-samping' : ''} ${adaPanel ? 'ada-panel' : ''}`}>
      <Samping />
      <button className="tirai" aria-label="Tutup daftar" tabIndex={-1} onClick={() => atur({ samping: false })} />
      <main>
        <header className="atas-utama">
          <button className="ikon buka" aria-label="Buka daftar obrolan" onClick={() => { document.documentElement.classList.remove('tanpa-samping'); atur({ samping: true }) }}><IkonMenu size={22} /></button>
          <PilihModel />
          {ruang && <button className="cip-ruang" onClick={() => (ruang.tamu ? pergi(`/a/${ruang.id}`) : atur({ dialog: { jenis: 'ruang', tipe: ruang.jenis, ruang } }))}>{ruang.data.ikon}<span>{ruang.nama}</span>{!ruang.tamu && <Pencil size={14} />}</button>}
          {o?.sementara && <span className="cip-ruang"><EyeOff size={14} />Sementara</span>}
          <span className="regang" />
          {!t.id && !t.ruangBaru && <button className={`ikon ${t.sementara ? 'nyala' : ''}`} aria-pressed={t.sementara} aria-label="Obrolan sementara" title="Obrolan sementara" onClick={() => atur({ sementara: !t.sementara })}><EyeOff size={20} /></button>}
          {o && !o.sibuk && <button className="ikon" aria-label="Unduh obrolan" title="Unduh obrolan" onClick={() => unduh(`${namaFile(o.judul)}.md`, keMarkdown(o.judul, jalur(o.data)), 'text/markdown')}><Download size={20} /></button>}
          {o && !o.sementara && <button className="ikon" aria-label="Bagikan" title="Bagikan" onClick={() => atur({ dialog: { jenis: 'bagikan', id: o.id } })}><Share2 size={20} /></button>}
          {t.id && <button className="ikon" aria-label="Obrolan baru" title="Obrolan baru" onClick={() => pergi('/')}><SquarePen size={20} /></button>}
        </header>
        {t.id ? <Percakapan setLepas={setLepas} /> : <div className="gulung"><Beranda /></div>}
      </main>
      {adaPanel && <Panel semua={kanvas} kunci={t.panel!} lepas={lepas?.kunci === t.panel ? lepas : undefined} sibuk={Boolean(o?.sibuk)} />}
      {d?.jenis === 'setelan' && <DialogSetelan />}
      {d?.jenis === 'ruang' && <DialogRuang tipe={d.tipe} ruang={d.ruang} />}
      {d?.jenis === 'bagikan' && <DialogBagikan id={d.id} />}
      {d?.jenis === 'cari' && <DialogCari />}
      {d?.jenis === 'suara' && <ModeSuara />}
      <Kabar />
    </div>
  )
}
function Kabar() { const { kabar } = useToko(); return <div className="kabar-wadah" role="status">{kabar && <div className={`kabar ${kabar.galat ? 'galat' : ''}`}>{kabar.teks}</div>}</div> }

function Terbagi({ slug }: { slug: string }) {
  const [b, setB] = useState<{ judul: string; data: Data }>(), [galat, setGalat] = useState(''), [lepas, setLepas] = useState<Kanvas>()
  const { panel } = useToko()
  const buka = useCallback((simpul: string, k: { judul?: string; bahasa: string; kode: string }) => { const kunci = `lepas-${Date.now()}`; setLepas({ judul: k.judul ?? 'Pratinjau', bahasa: k.bahasa, kode: k.kode, simpul, lengkap: true, kunci }); atur({ panel: kunci }) }, [])
  useEffect(() => { api(`/bagikan/${slug}`).then((x) => { setB(x); document.title = `${x.judul} - Rembuk` }).catch((e) => setGalat(e.message)) }, [])
  return (
    <div className="terbagi">
      <header className="atas-utama"><a className="merek" href="/"><Lingkar />Rembuk</a><span className="regang" />{b && <button className="tombol utama" onClick={() => coba(() => lanjutkanSalinan(b.judul, b.data).then(() => location.reload()))}>Lanjutkan obrolan ini</button>}</header>
      {galat && <p className="galat tengah">{galat}</p>}
      {b && <div className="kolom"><h1>{b.judul}</h1>{jalur(b.data).map((s) => <Pesan key={s.id} s={s} buka={buka} />)}</div>}
      {lepas && panel === lepas.kunci && <Panel semua={[]} kunci={panel} lepas={lepas} sibuk={false} />}
      <Kabar />
    </div>
  )
}

pasangTema()
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => pasangTema())
const slug = location.pathname.match(/^\/s\/([\w-]+)/)?.[1]
createRoot(document.getElementById('root')!).render(<StrictMode>{slug ? <Terbagi slug={slug} /> : <App />}</StrictMode>)
