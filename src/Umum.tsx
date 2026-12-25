import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

/** Lambang Rembuk: kursi-kursi yang duduk melingkar. Tiap kursi menyala sesuai keadaan pesertanya. */
export function Lingkar({ kursi = ['selesai', 'diam', 'diam', 'diam', 'diam', 'diam'], ukuran = 28, putar = false }: { kursi?: string[]; ukuran?: number; putar?: boolean }) {
  return (
    <svg className={`lingkar ${putar ? 'putar' : ''}`} width={ukuran} height={ukuran} viewBox="0 0 48 48" aria-hidden="true">
      {kursi.map((k, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / kursi.length
        return <circle key={i} className={`kursi ${k}`} cx={24 + 16 * Math.cos(a)} cy={24 + 16 * Math.sin(a)} r={5} style={{ animationDelay: `${i * 0.16}s` }} />
      })}
    </svg>
  )
}

export function Dialog({ judul, tutup, children, lebar }: { judul: string; tutup: () => void; children: ReactNode; lebar?: boolean }) {
  const r = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = r.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={r} className={lebar ? 'lebar' : ''} aria-label={judul} onCancel={(e) => { e.preventDefault(); tutup() }} onMouseDown={(e) => { if (e.target === r.current) tutup() }}>
      <div className="dialog-isi">
        <header><h2>{judul}</h2><button className="ikon" onClick={tutup} aria-label="Tutup"><X size={20} /></button></header>
        {children}
      </div>
    </dialog>
  )
}

/** Menu kecil yang menutup saat menyentuh di luar atau menekan Escape. */
export function Menu({ tutup, children, kelas = '' }: { tutup: () => void; children: ReactNode; kelas?: string }) {
  const r = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const luar = (e: PointerEvent) => { if (!r.current?.parentElement?.contains(e.target as Node)) tutup() }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') tutup() }
    document.addEventListener('pointerdown', luar); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('pointerdown', luar); document.removeEventListener('keydown', esc) }
  }, [])
  return <div ref={r} className={`menu ${kelas}`} role="menu">{children}</div>
}

export async function salin(teks: string) {
  try { await navigator.clipboard.writeText(teks) } catch {
    const t = document.createElement('textarea'); t.value = teks; document.body.append(t); t.select(); document.execCommand('copy'); t.remove()
  }
}
