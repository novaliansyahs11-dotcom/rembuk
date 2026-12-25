import { memo, useMemo, useState } from 'react'
import Markdown, { type Components } from 'react-markdown'
import gfm from 'remark-gfm'
import math from 'remark-math'
import katex from 'rehype-katex'
import highlight from 'rehype-highlight'
import { Check, Copy, Download, FileText, Maximize2, Play } from 'lucide-react'
import { TAMPIL, judulMeta, judulOtomatis, siapkanMd, unduh, namaFile, type Sumber } from './lib/inti.ts'
import { salin } from './Umum.tsx'

const isiTeks = (n: any): string => (n?.type === 'text' ? n.value : (n?.children ?? []).map(isiTeks).join(''))
export const EKSTENSI: Record<string, string> = { html: 'html', svg: 'svg', mermaid: 'mmd', jsx: 'jsx', tsx: 'tsx', python: 'py', py: 'py', markdown: 'md', md: 'md', javascript: 'js', js: 'js', typescript: 'ts', css: 'css', sql: 'sql', json: 'json', java: 'java', bash: 'sh' }

function Kode({ node, children, buka }: { node: any; children: any; buka?: (k: { judul?: string; bahasa: string; kode: string }) => void }) {
  const [sudah, setSudah] = useState(false)
  const k = node?.children?.[0]
  const kelas: string[] = [k?.properties?.className ?? []].flat()
  const bahasa = (kelas.find((c) => String(c).startsWith('language-')) ?? '').slice(9).toLowerCase()
  const kode = isiTeks(k).replace(/\n$/, '')
  const judul = judulMeta(k?.data?.meta) ?? judulOtomatis(bahasa, kode)
  if (judul && buka) {
    return (
      <button className="kartu-kanvas" onClick={() => buka({ judul, bahasa, kode })}>
        <FileText size={22} /><span><b>{judul}</b><small>{bahasa === 'markdown' || bahasa === 'md' ? 'Dokumen' : bahasa.toUpperCase()}, {kode.split('\n').length} baris</small></span><Maximize2 size={18} />
      </button>
    )
  }
  return (
    <div className="kode">
      <div className="kode-atas">
        <span>{bahasa || 'teks'}</span>
        {buka && TAMPIL.includes(bahasa) && <button onClick={() => buka({ bahasa, kode })}><Play size={14} />Jalankan</button>}
        <button onClick={() => unduh(`${namaFile(judul ?? 'kode')}.${EKSTENSI[bahasa] ?? 'txt'}`, kode)} aria-label="Unduh kode"><Download size={14} /></button>
        <button onClick={() => { salin(kode); setSudah(true); setTimeout(() => setSudah(false), 1500) }}>{sudah ? <Check size={14} /> : <Copy size={14} />}{sudah ? 'Tersalin' : 'Salin'}</button>
      </div>
      <pre>{children}</pre>
    </div>
  )
}

export const Md = memo(function Md({ teks, sumber, buka }: { teks: string; sumber?: Sumber[]; buka?: (k: { judul?: string; bahasa: string; kode: string }) => void }) {
  const komponen = useMemo<Components>(() => ({
    pre: ({ node, children }) => <Kode node={node} buka={buka}>{children}</Kode>,
    a: ({ href, children }) => {
      const nomor = typeof children === 'string' && /^\d{1,2}$/.test(children)
      const s = nomor ? sumber?.[Number(children) - 1] : undefined
      return <a href={href} target="_blank" rel="noopener noreferrer" className={s ? 'rujukan' : undefined} title={s?.judul}>{children}</a>
    },
    table: ({ children }) => <div className="tabel"><table>{children}</table></div>,
    img: ({ src, alt }) => <a href={typeof src === 'string' ? src : undefined} target="_blank" rel="noopener noreferrer">{alt || 'Lihat gambar'}</a>,
  }), [sumber, buka])
  return (
    <div className="md">
      <Markdown remarkPlugins={[gfm, [math, { singleDollarTextMath: false }]]} rehypePlugins={[[katex, { throwOnError: false }], [highlight, { detect: false }]]} components={komponen}>{siapkanMd(teks, sumber)}</Markdown>
    </div>
  )
})
