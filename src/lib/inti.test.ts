import { expect, test } from 'vitest'
import { bacaKanvas, daunTerbaru, jalur, siapkanMd, urai, type Data } from './inti.ts'

test('tanda khusus dipisah, termasuk yang belum selesai', () => {
  const u = urai('<think>hm</think>Halo.<ingat>Suka kopi</ingat>\n<lanjut>a|b|c</lanjut>')
  expect(u).toEqual({ isi: 'Halo.', pikir: 'hm', ingat: ['Suka kopi'], lanjut: ['a', 'b', 'c'] })
  expect(urai('Halo.\n<lanjut>a|b').isi).toBe('Halo.')
  expect(urai('Halo.\n<lan').isi).toBe('Halo.')
  expect(urai('jika a < b maka').isi).toBe('jika a < b maka')
})
test('kanvas terbaca saat masih ditulis dan dengan pagar bersarang', () => {
  expect(bacaKanvas('x\n```html judul="Kal kulator"\n<b>\n', 's')[0]).toMatchObject({ judul: 'Kal kulator', bahasa: 'html', kode: '<b>\n', lengkap: false })
  const k = bacaKanvas('````markdown judul="Surat"\n```js\n1\n```\nakhir\n````\nselesai', 's')
  expect(k).toHaveLength(1)
  expect(k[0]).toMatchObject({ kode: '```js\n1\n```\nakhir', lengkap: true })
  expect(bacaKanvas('```js\nlet a\n```', 's')).toEqual([])
})
test('program panjang tanpa judul tetap jadi kanvas', () => {
  const k = bacaKanvas('```jsx\n<h1 className="a">\n Hitung Hari\n</h1>\n' + 'x\n'.repeat(15) + '```', 's')
  expect(k[0]).toMatchObject({ judul: 'Hitung Hari', lengkap: true, kunci: 's:0' })
})
test('rumus dan sumber diubah di luar kode saja', () => {
  const s = [{ judul: 'A', url: 'https://a.id/x' }]
  expect(siapkanMd('nilai \\(x^2\\) [1] `[1]`', s)).toBe('nilai $$x^2$$ [1](<https://a.id/x>) `[1]`')
  expect(siapkanMd('```js\na[1]\n```\nb[1]', s)).toBe('```js\na[1]\n```\nb[1](<https://a.id/x>)')
  expect(siapkanMd('\\[a\\]')).toBe('\n$$\na\n$$\n')
})
test('cabang', () => {
  const n = (id: string, induk: string | null, waktu: number) => ({ id, induk, waktu, peran: 'user' as const, isi: id })
  const d: Data = { daun: 'c', simpul: { a: n('a', null, 1), b: n('b', 'a', 2), c: n('c', 'a', 3), d: n('d', 'b', 4) } }
  expect(jalur(d).map((x) => x.id)).toEqual(['a', 'c'])
  expect(daunTerbaru(d, 'b')).toBe('d')
})
