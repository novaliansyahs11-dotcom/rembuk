import { useEffect, useRef, useState } from 'react'
import { FileText, Paperclip, Trash2, X } from 'lucide-react'
import { api, type Baris, type Ruang } from './lib/inti.ts'
import { atur, bacaTema, coba, kabari, muatDaftar, muatModel, muatRuang, pasangTema, pergi, simpanSetelan, useToko } from './lib/toko.ts'
import { TERIMA, bacaBerkas } from './lib/berkas.ts'
import { Dialog, salin } from './Umum.tsx'

const tutup = () => atur({ dialog: null })

export function DialogSetelan() {
  const { setelan, user, google, model } = useToko()
  const [d, setD] = useState(setelan)
  const [bagian, setBagian] = useState<'diri' | 'ingatan' | 'tampilan' | 'akun'>('diri')
  const [tema, setTema] = useState(bacaTema)
  const [kode, setKode] = useState(''), [isian, setIsian] = useState('')
  return (
    <Dialog judul="Setelan" tutup={tutup} lebar>
      <div className="pilah penuh" role="tablist">{([['diri', 'Tentangmu'], ['ingatan', 'Ingatan'], ['tampilan', 'Tampilan'], ['akun', 'Akun']] as const).map(([k, n]) => <button key={k} role="tab" aria-selected={bagian === k} onClick={() => setBagian(k)}>{n}</button>)}</div>
      {bagian === 'diri' && <form className="isian" onSubmit={(e) => { e.preventDefault(); coba(async () => { await simpanSetelan({ nama: d.nama, tentang: d.tentang, gaya: d.gaya }); kabari('Setelan disimpan') }) }}>
        <label>Nama panggilan<input value={d.nama} maxLength={60} onChange={(e) => setD({ ...d, nama: e.target.value })} /></label>
        <label>Hal yang perlu AI tahu tentangmu<textarea rows={3} maxLength={1500} value={d.tentang} placeholder="Mahasiswa Sistem Informasi, sedang belajar SQL" onChange={(e) => setD({ ...d, tentang: e.target.value })} /></label>
        <label>Cara menjawab yang kamu suka<textarea rows={3} maxLength={1500} value={d.gaya} placeholder="Santai, singkat, beri contoh" onChange={(e) => setD({ ...d, gaya: e.target.value })} /></label>
        <button className="tombol utama">Simpan</button>
      </form>}
      {bagian === 'ingatan' && <div className="isian">
        <label className="saklar"><input type="checkbox" checked={setelan.memoriAktif} onChange={(e) => coba(() => simpanSetelan({ memoriAktif: e.target.checked }))} /><span>Ingat hal penting antarobrolan<small>Obrolan sementara tidak pernah memakai atau menambah ingatan.</small></span></label>
        {setelan.memori.map((m, i) => <div className="ingatan" key={i}><span>{m}</span><button className="ikon" aria-label={`Lupakan ${m}`} onClick={() => coba(() => simpanSetelan({ memori: setelan.memori.filter((_, j) => j !== i) }))}><Trash2 size={16} /></button></div>)}
        {!setelan.memori.length && <p className="redup">Belum ada. Coba kirim "ingat, aku lebih suka contoh kode Python".</p>}
        {setelan.memori.length > 0 && <button className="tombol" onClick={() => confirm('Lupakan semuanya?') && coba(() => simpanSetelan({ memori: [] }))}>Lupakan semua</button>}
      </div>}
      {bagian === 'tampilan' && <div className="isian">
        <label>Tema<select value={tema} onChange={(e) => { setTema(e.target.value); pasangTema(e.target.value) }}><option value="sistem">Ikuti perangkat</option><option value="terang">Terang</option><option value="gelap">Gelap</option></select></label>
        <label className="saklar"><input type="checkbox" checked={setelan.saran} onChange={(e) => coba(() => simpanSetelan({ saran: e.target.checked }))} /><span>Saran pesan lanjutan<small>Tiga ide pesan berikutnya di bawah jawaban.</small></span></label>
        <div className="kotak-info"><b>9Router</b><span>{{ aktif: `Tersambung, ${model.combo.length} combo tersedia.`, belum: 'Belum disambungkan. Jawaban memakai AI cadangan.', gagal: 'Tidak bisa dihubungi. Jawaban memakai AI cadangan.', memuat: 'Sedang dihubungi. Bisa sampai satu menit kalau baru bangun.' }[model.router]}</span>{model.router !== 'memuat' && <span className="redup">{model.cari ? 'Cari web memakai mesin pencari di 9Router.' : 'Cari web masih terbatas, kebanyakan dari Wikipedia. Tambahkan penyedia pencarian seperti Tavily di 9Router untuk hasil lengkap.'}</span>}{model.router === 'gagal' && <button className="tombol kecil" onClick={muatModel}>Hubungi lagi</button>}</div>
      </div>}
      {bagian === 'akun' && <div className="isian">
        {google && !user?.google && <a className="tombol utama" href="/auth/google/start">Masuk dengan Google</a>}
        {user?.google && <><p>Masuk sebagai <b>{user.name}</b>.</p><button className="tombol" onClick={() => coba(async () => { await api('/logout', { method: 'POST' }); location.href = '/' })}>Keluar</button></>}
        <h3>Buka di perangkat lain</h3>
        {kode ? <p className="kode-pindah"><b>{kode}</b><small>Masukkan kode ini di Setelan, Akun, pada perangkat lain. Berlaku 10 menit untuk sekali pakai. Jangan berikan ke orang lain.</small></p>
          : <button className="tombol" onClick={() => coba(async () => setKode((await api('/kode', { method: 'POST' })).kode))}>Buat kode</button>}
        <form className="sebaris" onSubmit={(e) => { e.preventDefault(); coba(async () => { await api('/kode/pakai', { isi: { kode: isian } }); location.href = '/' }) }}><input value={isian} aria-label="Kode dari perangkat lain" placeholder="Punya kode dari perangkat lain?" autoCapitalize="characters" autoComplete="off" onChange={(e) => setIsian(e.target.value)} /><button className="tombol" disabled={isian.trim().length < 10}>Pakai</button></form>
        {user && <><h3>Hapus data</h3><p className="redup">Menghapus akun, semua obrolan, proyek, asisten, gambar, dan link berbagi.</p><button className="tombol bahaya" onClick={() => confirm('Hapus akun dan semua datamu? Ini tidak bisa dikembalikan.') && coba(async () => { await api('/akun', { method: 'DELETE' }); location.href = '/' })}>Hapus semua dataku</button></>}
      </div>}
      <p className="kredit">Dibuat oleh @Novaliansyahs11. AI bisa keliru, periksa hal penting.</p>
    </Dialog>
  )
}

export function DialogRuang({ tipe, ruang }: { tipe: 'proyek' | 'asisten'; ruang?: Ruang }) {
  const [r, setR] = useState<Ruang>(ruang ?? { id: '', jenis: tipe, nama: '', publik: false, data: { ikon: tipe === 'proyek' ? '📁' : '🤖', keterangan: '', instruksi: '', pembuka: [], berkas: [] } })
  const [sibuk, setSibuk] = useState(false)
  const pilih = useRef<HTMLInputElement>(null)
  const isi = (p: Partial<Ruang['data']>) => setR((x) => ({ ...x, data: { ...x.data, ...p } }))
  const asisten = tipe === 'asisten'
  const simpan = () => coba(async () => {
    setSibuk(true)
    try {
      const { id } = await api(ruang ? `/ruang/${ruang.id}` : '/ruang', { method: ruang ? 'PUT' : 'POST', isi: r })
      await muatRuang(); tutup(); pergi(`/a/${id}`)
    } finally { setSibuk(false) }
  })
  return (
    <Dialog judul={`${ruang ? 'Ubah' : 'Buat'} ${tipe}`} tutup={tutup} lebar>
      <form className="isian" onSubmit={(e) => { e.preventDefault(); simpan() }}>
        <div className="sebaris"><input className="ikon-isian" aria-label="Ikon (emoji)" value={r.data.ikon} maxLength={8} onChange={(e) => isi({ ikon: e.target.value })} /><input required autoFocus aria-label="Nama" placeholder={asisten ? 'Guru Bahasa Inggris' : 'Skripsi'} maxLength={60} value={r.nama} onChange={(e) => setR({ ...r, nama: e.target.value })} /></div>
        {asisten && <label>Keterangan singkat<input maxLength={200} value={r.data.keterangan} placeholder="Melatih percakapan sehari-hari" onChange={(e) => isi({ keterangan: e.target.value })} /></label>}
        <label>Instruksi<textarea rows={6} maxLength={8000} value={r.data.instruksi} placeholder={asisten ? 'Kamu guru yang sabar. Koreksi kesalahanku, lalu beri satu latihan.' : 'Skripsi tentang sistem stok FIFO. Pakai bahasa Indonesia baku.'} onChange={(e) => isi({ instruksi: e.target.value })} /></label>
        {asisten && <label>Contoh pesan pembuka, satu per baris<textarea rows={3} value={r.data.pembuka.join('\n')} onChange={(e) => isi({ pembuka: e.target.value.split('\n').slice(0, 4) })} /></label>}
        <div><b>Berkas pengetahuan</b>
          <div className="lampiran">{r.data.berkas.map((f, i) => <span key={i} className="berkas"><FileText size={18} /><span>{f.nama}</span><button type="button" className="ikon" aria-label={`Buang ${f.nama}`} onClick={() => isi({ berkas: r.data.berkas.filter((_, j) => j !== i) })}><X size={14} /></button></span>)}</div>
          <button type="button" className="tombol" disabled={sibuk} onClick={() => pilih.current!.click()}><Paperclip size={16} />{sibuk ? 'Sebentar' : 'Tambah berkas'}</button>
          <input ref={pilih} type="file" hidden multiple accept={TERIMA.replace('image/*,', '')} onChange={(e) => { const f = [...e.target.files!]; e.target.value = ''; coba(async () => { setSibuk(true); try { for (const x of f) { const h = (await bacaBerkas(x)).flatMap((l) => (l.jenis === 'teks' ? [{ nama: l.nama, teks: l.teks }] : [])); if (!h.length) throw new Error(`${x.name} berupa hasil scan, jadi teksnya tidak bisa diambil.`); setR((y) => ({ ...y, data: { ...y.data, berkas: [...y.data.berkas, ...h] } })) } } finally { setSibuk(false) } }) }} />
        </div>
        {asisten && <label className="saklar"><input type="checkbox" checked={r.publik} onChange={(e) => setR({ ...r, publik: e.target.checked })} /><span>Bisa dipakai orang yang punya link<small>Instruksi dan berkas tidak ditampilkan, tapi AI bisa menyebut isinya.</small></span></label>}
        <div className="baris-tombol">
          {ruang && <button type="button" className="tombol bahaya" onClick={() => confirm(`Hapus ${ruang.nama}? Obrolannya tetap ada.`) && coba(async () => { await api(`/ruang/${ruang.id}`, { method: 'DELETE' }); await Promise.all([muatRuang(), muatDaftar()]); tutup(); pergi('/', true) })}>Hapus</button>}
          {ruang?.publik && <button type="button" className="tombol" onClick={() => { salin(`${location.origin}/a/${ruang.id}`); kabari('Link asisten tersalin') }}>Salin link</button>}
          <button className="tombol utama" disabled={sibuk}>{ruang ? 'Simpan' : `Buat ${tipe}`}</button>
        </div>
      </form>
    </Dialog>
  )
}

export function DialogBagikan({ id }: { id: string }) {
  const { daftar } = useToko()
  const slug = daftar.find((d) => d.id === id)?.slug
  const link = `${location.origin}/s/${slug}`
  const buat = () => coba(async () => { await api(`/obrolan/${id}/bagikan`, { method: 'POST' }); await muatDaftar(); kabari(slug ? 'Isi link diperbarui' : 'Link dibuat') })
  return (
    <Dialog judul="Bagikan obrolan" tutup={tutup}>
      <div className="isian">
        <p>Siapa pun yang punya link bisa membaca obrolan ini seperti isinya sekarang, termasuk gambarnya. Isi dokumen yang kamu unggah tidak ikut, hanya namanya.</p>
        {slug ? <><div className="sebaris"><input readOnly value={link} aria-label="Link" onFocus={(e) => e.target.select()} /><button className="tombol utama" onClick={() => { salin(link); kabari('Link tersalin') }}>Salin</button></div>
          <div className="baris-tombol"><button className="tombol" onClick={buat}>Perbarui isi</button><button className="tombol bahaya" onClick={() => coba(async () => { await api(`/obrolan/${id}/bagikan`, { method: 'DELETE' }); await muatDaftar(); kabari('Link ditutup') })}>Tutup link</button></div></>
          : <button className="tombol utama" onClick={buat}>Buat link</button>}
      </div>
    </Dialog>
  )
}

export function DialogCari() {
  const { daftar } = useToko()
  const [q, setQ] = useState(''), [hasil, setHasil] = useState<Baris[]>(daftar.slice(0, 12))
  useEffect(() => {
    if (!q.trim()) { setHasil(daftar.slice(0, 12)); return }
    let batal = false
    const t = setTimeout(() => coba(async () => { const h = await api<Baris[]>(`/obrolan?q=${encodeURIComponent(q.trim())}`); if (!batal) setHasil(h) }), 250)
    return () => { batal = true; clearTimeout(t) }
  }, [q])
  return (
    <Dialog judul="Cari obrolan" tutup={tutup}>
      <div className="isian cari">
        <input autoFocus type="search" value={q} placeholder="Kata di judul atau isi obrolan" aria-label="Cari" onChange={(e) => setQ(e.target.value)} />
        <div>{hasil.map((h) => <button key={h.id} onClick={() => { tutup(); pergi(`/c/${h.id}`) }}><span>{h.judul}</span><small>{new Date(h.updated_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</small></button>)}
          {!hasil.length && <p className="redup">{q ? 'Tidak ada yang cocok. Coba kata lain.' : 'Belum ada obrolan.'}</p>}</div>
      </div>
    </Dialog>
  )
}
