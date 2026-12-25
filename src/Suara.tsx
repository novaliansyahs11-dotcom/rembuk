import { useEffect, useRef, useState } from 'react'
import { Mic, X } from 'lucide-react'
import { urai } from './lib/inti.ts'
import { atur, kirim, henti } from './lib/toko.ts'
import { Lingkar } from './Umum.tsx'

const Pengenal = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition
export const bisaDengar = Boolean(Pengenal)
const polos = (t: string) => t.replace(/```[\s\S]*?(```|$)/g, ' (kode ada di layar) ').replace(/\\[[(][\s\S]*?\\[\])]/g, ' (rumus ada di layar) ').replace(/\[(\d+)\]|\[([^\]]+)\]\([^)]*\)/g, '$2').replace(/[*_#>`|]/g, ' ').replace(/\s+/g, ' ').trim()

export const diam = () => speechSynthesis.cancel()
/** Teks panjang dipotong per kalimat karena Chrome berhenti di tengah kalau terlalu panjang. */
export async function bacakan(t: string) {
  diam()
  const bahasa = /\b(yang|dan|adalah|untuk|dengan|ini|itu|tidak)\b/i.test(t) ? 'id-ID' : /\b(the|and|is|for|with)\b/i.test(t) ? 'en-US' : 'id-ID'
  for (const k of polos(t).match(/[\s\S]{1,220}(?:[.!?,;:]|\s|$)/g) ?? []) {
    const lanjut = await new Promise<boolean>((ya) => {
      const u = new SpeechSynthesisUtterance(k)
      u.lang = bahasa
      u.onend = () => ya(true); u.onerror = () => ya(false)
      speechSynthesis.speak(u)
    })
    if (!lanjut) return
  }
}

export function dengarkan(pada: (t: string, final: boolean) => void, selesai: (galat?: string) => void) {
  const p = new Pengenal()
  p.lang = 'id-ID'; p.interimResults = true; p.continuous = false
  let galat: string | undefined
  p.onresult = (e: any) => { const h = [...e.results]; pada(h.map((x: any) => x[0].transcript).join(''), h.at(-1).isFinal) }
  p.onerror = (e: any) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') galat = 'Izinkan mikrofon untuk situs ini di setelan browser.'; else if (e.error === 'network') galat = 'Pengenal suara butuh internet.' }
  p.onend = () => selesai(galat)
  p.start()
  return () => p.abort()
}

/** Percakapan suara: dengar, jawab, bacakan, lalu dengar lagi. */
export function ModeSuara() {
  const [tahap, setTahap] = useState<'dengar' | 'pikir' | 'bicara' | 'jeda'>('dengar')
  const [teks, setTeks] = useState('')
  const hidup = useRef(true), batal = useRef<() => void>(() => {})
  const dengar = () => {
    setTahap('dengar'); setTeks('')
    let akhir = ''
    batal.current = dengarkan((t) => { akhir = t; setTeks(t) }, async (galat) => {
      if (!hidup.current) return
      if (!akhir.trim()) { setTahap('jeda'); setTeks(galat ?? 'Tidak terdengar apa-apa.'); return }
      setTahap('pikir')
      const j = await kirim(akhir.trim())
      if (!hidup.current) return
      const isi = j?.isi ? urai(j.isi).isi : j?.galat ?? 'Belum bisa menjawab.'
      setTahap('bicara'); setTeks(polos(isi).slice(0, 300))
      await bacakan(isi)
      if (hidup.current) dengar()
    })
  }
  useEffect(() => { hidup.current = true; dengar(); return () => { hidup.current = false; batal.current(); diam() } }, [])
  return (
    <div className={`suara ${tahap}`} role="dialog" aria-label="Mode suara">
      <Lingkar ukuran={200} putar={tahap !== 'jeda'} kursi={Array(6).fill(tahap === 'dengar' ? 'menulis' : tahap === 'bicara' ? 'selesai' : 'diam')} />
      <h2>{{ dengar: 'Mendengarkan', pikir: 'Sebentar', bicara: 'Berbicara', jeda: 'Dijeda' }[tahap]}</h2>
      <p>{teks}</p>
      <div className="baris-tombol">
        {tahap === 'jeda' && <button className="tombol utama" onClick={dengar}><Mic size={18} />Bicara lagi</button>}
        {tahap === 'bicara' && <button className="tombol" onClick={diam}>Potong</button>}
        <button className="tombol" onClick={() => { henti(); atur({ dialog: null }) }}><X size={18} />Selesai</button>
      </div>
    </div>
  )
}
