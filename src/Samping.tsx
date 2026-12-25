import { useState } from 'react'
import { Bot, Ellipsis, Folder, PanelLeftClose, Pin, Plus, Search, Settings, SquarePen } from 'lucide-react'
import type { Baris, Ruang } from './lib/inti.ts'
import { atur, coba, hapusObrolan, pergi, ubahBaris, useToko } from './lib/toko.ts'
import { Lingkar, Menu } from './Umum.tsx'

function kelompok(d: Baris) {
  if (d.sematkan) return 'Disematkan'
  const h = (new Date().setHours(0, 0, 0, 0) - new Date(d.updated_at).setHours(0, 0, 0, 0)) / 86400000
  return h < 1 ? 'Hari ini' : h < 2 ? 'Kemarin' : h < 7 ? '7 hari terakhir' : h < 30 ? '30 hari terakhir' : 'Lebih lama'
}

export function BarisObrolan({ d }: { d: Baris }) {
  const { id, ruang, obrolan } = useToko()
  const [menu, setMenu] = useState(false)
  const [nama, setNama] = useState<string | null>(null)
  const proyek = ruang.filter((r) => r.jenis === 'proyek')
  if (nama !== null) return <form className="ganti-nama" onSubmit={(e) => { e.preventDefault(); const n = nama.trim(); setNama(null); if (n) coba(() => ubahBaris(d.id, { judul: n })) }}><input autoFocus value={nama} maxLength={120} aria-label="Nama obrolan" onChange={(e) => setNama(e.target.value)} onBlur={(e) => e.currentTarget.form?.requestSubmit()} /></form>
  return (
    <div className={`baris ${id === d.id ? 'aktif' : ''}`}>
      <a href={`/c/${d.id}`} onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); pergi(`/c/${d.id}`) }}>{d.sematkan ? <Pin size={14} /> : null}<span>{d.judul}</span>{obrolan[d.id]?.sibuk && <i className="titik" aria-label="Sedang menjawab" />}</a>
      <span className="jangkar">
        <button className="ikon" aria-label={`Menu ${d.judul}`} aria-haspopup="menu" onClick={() => setMenu(!menu)}><Ellipsis size={18} /></button>
        {menu && <Menu tutup={() => setMenu(false)} kelas="kanan">
          <button role="menuitem" onClick={() => { setMenu(false); coba(() => ubahBaris(d.id, { sematkan: !d.sematkan })) }}>{d.sematkan ? 'Lepas sematan' : 'Sematkan'}</button>
          <button role="menuitem" onClick={() => { setMenu(false); setNama(d.judul) }}>Ganti nama</button>
          <button role="menuitem" onClick={() => { setMenu(false); atur({ dialog: { jenis: 'bagikan', id: d.id } }) }}>Bagikan</button>
          {proyek.filter((p) => p.id !== d.ruang_id).map((p) => <button role="menuitem" key={p.id} onClick={() => { setMenu(false); coba(() => ubahBaris(d.id, { ruang_id: p.id })) }}>Pindah ke {p.nama}</button>)}
          {d.ruang_id && proyek.some((p) => p.id === d.ruang_id) && <button role="menuitem" onClick={() => { setMenu(false); coba(() => ubahBaris(d.id, { ruang_id: null })) }}>Keluarkan dari proyek</button>}
          <button role="menuitem" className="bahaya" onClick={() => { setMenu(false); if (confirm(`Hapus "${d.judul}"? Ini tidak bisa dikembalikan.`)) coba(() => hapusObrolan(d.id)) }}>Hapus</button>
        </Menu>}
      </span>
    </div>
  )
}

function DaftarRuang({ tipe, isi }: { tipe: 'proyek' | 'asisten'; isi: Ruang[] }) {
  const { ruangBaru, id } = useToko()
  const Ikon = tipe === 'proyek' ? Folder : Bot
  return (
    <section>
      <h3>{tipe === 'proyek' ? 'Proyek' : 'Asisten'}<button className="ikon" aria-label={`Buat ${tipe}`} title={`Buat ${tipe}`} onClick={() => atur({ dialog: { jenis: 'ruang', tipe } })}><Plus size={18} /></button></h3>
      {isi.map((r) => <div key={r.id} className={`baris ${!id && ruangBaru === r.id ? 'aktif' : ''}`}><a href={`/a/${r.id}`} onClick={(e) => { e.preventDefault(); pergi(`/a/${r.id}`) }}><span className="emoji">{r.data.ikon}</span><span>{r.nama}</span></a></div>)}
      {!isi.length && <button className="kosong" onClick={() => atur({ dialog: { jenis: 'ruang', tipe } })}><Ikon size={16} />{tipe === 'proyek' ? 'Kumpulkan obrolan dan berkas satu topik' : 'Buat AI dengan peran dan pengetahuan sendiri'}</button>}
    </section>
  )
}

export function Samping() {
  const { daftar, ruang, user, setelan } = useToko()
  const [batas, setBatas] = useState(60)
  let lalu = ''
  return (
    <nav className="samping" aria-label="Obrolan">
      <header>
        <a className="merek" href="/" onClick={(e) => { e.preventDefault(); pergi('/') }}><Lingkar />Rembuk</a>
        <button className="ikon" aria-label="Tutup daftar" onClick={() => { atur({ samping: false }); document.documentElement.classList.add('tanpa-samping') }}><PanelLeftClose size={20} /></button>
      </header>
      <button className="utama-samping" onClick={() => pergi('/')}><SquarePen size={18} />Obrolan baru</button>
      <button className="utama-samping" onClick={() => atur({ dialog: { jenis: 'cari' } })}><Search size={18} />Cari obrolan<kbd>Ctrl K</kbd></button>
      <div className="gulung">
        <DaftarRuang tipe="proyek" isi={ruang.filter((r) => r.jenis === 'proyek')} />
        <DaftarRuang tipe="asisten" isi={ruang.filter((r) => r.jenis === 'asisten')} />
        {daftar.slice(0, batas).map((d) => { const k = kelompok(d), baru = k !== lalu; lalu = k; return <div key={d.id}>{baru && <h3>{k}</h3>}<BarisObrolan d={d} /></div> })}
        {daftar.length > batas && <button className="kosong" onClick={() => setBatas(batas + 100)}>Tampilkan lebih banyak</button>}
      </div>
      <button className="akun" onClick={() => atur({ dialog: { jenis: 'setelan' } })}>
        {user?.picture ? <img src={user.picture} alt="" referrerPolicy="no-referrer" /> : <span className="huruf">{(setelan.nama || user?.name || 'T')[0].toUpperCase()}</span>}
        <span>{setelan.nama || user?.name || 'Tamu'}</span><Settings size={18} />
      </button>
    </nav>
  )
}
