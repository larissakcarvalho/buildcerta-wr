// Ícones embutidos em base64: garante que os binários emitidos no
// build são PNG/ICO válidos nos tamanhos que o HTML/manifesto pedem.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import icones from '../scripts/icones-app-dados.js'

const ler = (caminho) => readFileSync(new URL(`../${caminho}`, import.meta.url), 'utf8')

test('ícone próprio: PNG/ICO embutidos são binários válidos nos tamanhos certos', () => {
  const esperado = {
    'favicon-16x16.png': 16,
    'favicon-32x32.png': 32,
    'apple-touch-icon.png': 180,
    'icon-192.png': 192,
    'icon-512.png': 512,
    'icon-maskable-512.png': 512,
  }
  for (const [nome, tamanho] of Object.entries(esperado)) {
    const buf = Buffer.from(icones[nome], 'base64')
    assert.equal(buf.subarray(1, 4).toString(), 'PNG', nome)
    assert.equal(buf.readUInt32BE(16), tamanho, `${nome} largura`)
    assert.equal(buf.readUInt32BE(20), tamanho, `${nome} altura`)
  }
  const ico = Buffer.from(icones['favicon.ico'], 'base64')
  assert.equal(ico.readUInt16LE(0), 0)
  assert.equal(ico.readUInt16LE(2), 1) // tipo ícone
  assert.ok(ico.readUInt16LE(4) >= 3) // 16/32/48
})

test('ícone próprio: index.html e manifest referenciam todos os tamanhos', () => {
  const html = ler('index.html')
  for (const trecho of [
    'rel="icon" type="image/svg+xml" href="/icon.svg"',
    'sizes="32x32" href="/favicon-32x32.png"',
    'sizes="16x16" href="/favicon-16x16.png"',
    'rel="shortcut icon" href="/favicon.ico"',
    'rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png"',
  ]) {
    assert.ok(html.includes(trecho), trecho)
  }
  const manifest = JSON.parse(ler('public/manifest.webmanifest'))
  const porSrc = Object.fromEntries(manifest.icons.map((i) => [i.src, i]))
  assert.equal(porSrc['/icon-192.png'].sizes, '192x192')
  assert.equal(porSrc['/icon-512.png'].sizes, '512x512')
  assert.equal(porSrc['/icon-maskable-512.png'].purpose, 'maskable')
  assert.ok(porSrc['/icon.svg'])
})
