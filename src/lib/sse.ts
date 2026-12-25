/** Membaca potongan teks dari berbagai bentuk aliran AI (OpenAI/9Router dan Cloudflare). */
export function deltaText(data: unknown): string {
  if (!data || typeof data !== 'object') return ''
  const d = data as Record<string, any>
  const choice = d.choices?.[0]
  if (choice) {
    const content = choice.delta?.content ?? choice.message?.content ?? choice.text
    if (typeof content === 'string') return content
    if (Array.isArray(content)) return content.map((c) => (typeof c?.text === 'string' ? c.text : '')).join('')
    return ''
  }
  if (typeof d.response === 'string') return d.response
  if (d.type === 'response.output_text.delta' && typeof d.delta === 'string') return d.delta
  return ''
}

export function errorText(data: unknown): string {
  const e = (data as any)?.error
  if (!e) return ''
  return typeof e === 'string' ? e : String(e.message ?? 'AI gagal')
}

/** Pengurai Server-Sent Events: panggil dengan potongan teks, hasilnya isi baris `data:`. */
export function sseReader() {
  let sisa = ''
  return (chunk: string): unknown[] => {
    sisa += chunk
    const baris = sisa.split(/\r?\n/)
    sisa = baris.pop() ?? ''
    const hasil: unknown[] = []
    for (const b of baris) {
      if (!b.startsWith('data:')) continue
      const isi = b.slice(5).trim()
      if (!isi || isi === '[DONE]') continue
      try { hasil.push(JSON.parse(isi)) } catch { /* potongan rusak dilewati */ }
    }
    return hasil
  }
}

/** Isi proses berpikir, kalau modelnya mengirim terpisah. */
export function pikirText(data: unknown): string {
  const d = (data as any)?.choices?.[0]
  const t = d?.delta?.reasoning_content ?? d?.delta?.reasoning ?? d?.message?.reasoning_content
  return typeof t === 'string' ? t : ''
}
