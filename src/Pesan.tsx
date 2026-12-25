import { memo, useState } from 'react'
import { Brain, Check, ChevronDown, ChevronLeft, ChevronRight, Copy, FileText, Globe, Pencil, RefreshCw, Square, Volume2 } from 'lucide-react'
import { daunTerbaru, saudara, urai, type Data, type Lampiran, type Pendapat, type Simpul } from './lib/inti.ts'
import { kirim, lihat, pilihCabang, ulangi } from './lib/toko.ts'
import { Md } from './Md.tsx'
import { Lingkar, Menu, salin } from './Umum.tsx'
import { bacakan, diam } from './Suara.tsx'

function DaftarLampiran({ l }: { l: Lampiran[] }) {
  return <div className="lampiran">{l.map((x, i) => (x.jenis === 'gambar'
    ? <a key={i} href={`/api/berkas/${x.id}`} target="_blank" rel="noreferrer"><img src={`/api/berkas/${x.id}`} alt={x.nama} loading="lazy" /></a>
    : <span key={i} className="berkas"><FileText size={18} />{x.nama}</span>))}</div>
}

function Forum({ r }: { r: Pendapat[] }) {
  const [buka, setBuka] = useState<number | null>(null)
  return (
    <section className="forum" aria-label="Pendapat tiap AI">
      <div className="forum-meja">
        <Lingkar kursi={r.map((x) => x.status)} ukuran={44} />
        <div className="forum-kursi">{r.map((x, i) => (
          <button key={i} className={`${x.status} ${buka === i ? 'aktif' : ''}`} aria-expanded={buka === i} onClick={() => setBuka(buka === i ? null : i)}>
            <b>{x.nama}</b><small>{{ menunggu: 'menunggu', menulis: 'sedang menulis', selesai: 'lihat pendapatnya', gagal: 'tidak hadir' }[x.status]}</small>
          </button>))}</div>
      </div>
      {buka !== null && <div className="forum-isi"><Md teks={r[buka].isi || 'Belum ada tulisan.'} /></div>}
    </section>
  )
}

type Props = { s: Simpul; data?: Data; sibuk?: string; akhir?: boolean; buka?: (simpul: string, k: { judul?: string; bahasa: string; kode: string }) => void }
export const Pesan = memo(function Pesan({ s, data, sibuk, akhir, buka }: Props) {
  const [sunting, setSunting] = useState<string | null>(null)
  const [sudah, setSudah] = useState(false)
  const [suara, setSuara] = useState(false)
  const [menu, setMenu] = useState(false)
  const bersaudara = data ? saudara(data, s) : [s]
  const ke = bersaudara.findIndex((x) => x.id === s.id)
  const cabang = data && bersaudara.length > 1 && (
    <span className="cabang">
      <button className="ikon" disabled={ke === 0} onClick={() => pilihCabang(daunTerbaru(data, bersaudara[ke - 1].id))} aria-label="Versi sebelumnya"><ChevronLeft size={16} /></button>
      {ke + 1}/{bersaudara.length}
      <button className="ikon" disabled={ke === bersaudara.length - 1} onClick={() => pilihCabang(daunTerbaru(data, bersaudara[ke + 1].id))} aria-label="Versi berikutnya"><ChevronRight size={16} /></button>
    </span>)
  const tombolSalin = <button className="ikon" aria-label="Salin pesan" title="Salin" onClick={() => { salin(urai(s.isi).isi); setSudah(true); setTimeout(() => setSudah(false), 1500) }}>{sudah ? <Check size={16} /> : <Copy size={16} />}</button>

  if (s.peran === 'user') {
    return (
      <article className="pesan kamu">
        {s.lampiran && <DaftarLampiran l={s.lampiran} />}
        {sunting !== null ? (
          <form className="sunting" onSubmit={(e) => { e.preventDefault(); const t = sunting.trim(); if (t) { setSunting(null); kirim(t, s.lampiran, s) } }}>
            <textarea autoFocus value={sunting} onChange={(e) => setSunting(e.target.value)} rows={Math.min(12, sunting.split('\n').length + 1)} aria-label="Ubah pesan" />
            <div className="baris-tombol"><button type="button" className="tombol" onClick={() => setSunting(null)}>Batal</button><button className="tombol utama">Kirim ulang</button></div>
          </form>
        ) : s.isi && <div className="gelembung">{s.isi}</div>}
        {data && sunting === null && <div className="aksi">{cabang}{tombolSalin}<button className="ikon" aria-label="Ubah pesan" title="Ubah" disabled={Boolean(sibuk)} onClick={() => setSunting(s.isi)}><Pencil size={16} /></button></div>}
      </article>
    )
  }

  const u = urai(s.isi)
  const pikir = s.pikir || u.pikir
  const menulis = akhir && Boolean(sibuk)
  return (
    <article className="pesan ai" aria-busy={menulis}>
      {s.rembuk && <Forum r={s.rembuk} />}
      {(pikir || s.langkah?.length) && (
        <details className="proses">
          <summary>{s.langkah?.length ? <Globe size={16} /> : <Brain size={16} />}{s.langkah?.length ? `Mencari ${s.langkah.length > 1 ? `${s.langkah.length} hal` : s.langkah[0]}` : 'Proses berpikir'}<ChevronDown size={16} /></summary>
          {s.langkah && s.langkah.length > 1 && <ul>{s.langkah.map((x) => <li key={x}>{x}</li>)}</ul>}
          {pikir && <div className="pikir">{pikir}</div>}
        </details>)}
      {menulis && !u.isi && <p className="status" role="status"><Lingkar putar ukuran={26} kursi={['diam', 'diam', 'diam', 'diam', 'diam', 'diam']} />{sibuk}</p>}
      {u.isi && <Md teks={u.isi} sumber={s.sumber} buka={buka && ((k) => buka(s.id, k))} />}
      {s.lampiran && <DaftarLampiran l={s.lampiran} />}
      {s.galat && <p className="galat" role="alert">{s.galat}</p>}
      {!menulis && s.sumber && s.sumber.length > 0 && (
        <details className="proses sumber"><summary><Globe size={16} />{s.sumber.length} sumber<ChevronDown size={16} /></summary>
          <ol>{s.sumber.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.judul}</a><small>{new URL(x.url).hostname.replace(/^www\./, '')}</small></li>)}</ol>
        </details>)}
      {data && !menulis && (
        <div className="aksi">
          {cabang}{tombolSalin}
          {'speechSynthesis' in window && u.isi && <button className="ikon" aria-label={suara ? 'Berhenti membaca' : 'Bacakan'} title={suara ? 'Berhenti' : 'Bacakan'} onClick={() => { if (suara) { diam(); setSuara(false) } else { setSuara(true); bacakan(u.isi).then(() => setSuara(false)) } }}>{suara ? <Square size={16} /> : <Volume2 size={16} />}</button>}
          <span className="jangkar">
            <button className="ikon" aria-label="Jawab ulang" title="Jawab ulang" aria-haspopup="menu" disabled={Boolean(sibuk)} onClick={() => setMenu(!menu)}><RefreshCw size={16} /></button>
            {menu && <Menu tutup={() => setMenu(false)} kelas="atas">
              <button role="menuitem" onClick={() => { setMenu(false); ulangi(s) }}>Jawab ulang</button>
              {[...lihat().model.combo.map((id) => ({ id, nama: id })), ...lihat().model.cadangan].map((m) => <button role="menuitem" key={m.id} onClick={() => { setMenu(false); ulangi(s, m.id) }}>Pakai {m.nama}</button>)}
            </Menu>}
          </span>
          {s.model && <small className="model">{s.model}</small>}
        </div>)}
      {akhir && !sibuk && data && u.lanjut.length > 0 && <div className="lanjut">{u.lanjut.map((x) => <button key={x} onClick={() => kirim(x)}>{x}</button>)}</div>}
    </article>
  )
})
