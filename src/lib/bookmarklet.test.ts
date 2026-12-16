import assert from 'node:assert/strict'
import test from 'node:test'
import { resolveBookmarkletScriptUrl } from './bookmarklet.ts'

test('ルート URL のベースに対してエントリポイントを解決する', () => {
	assert.equal(
		resolveBookmarkletScriptUrl('https://dist.chunisupport.net', 'main.js').href,
		'https://dist.chunisupport.net/main.js'
	)
	assert.equal(
		resolveBookmarkletScriptUrl('https://dist.chunisupport.net/', 'main.js').href,
		'https://dist.chunisupport.net/main.js'
	)
})

test('サブパス付き URL でもサブパスを欠落させずに解決する', () => {
	assert.equal(
		resolveBookmarkletScriptUrl('https://dist.chunisupport.net/bookmarklet', 'main.js').href,
		'https://dist.chunisupport.net/bookmarklet/main.js'
	)
	assert.equal(
		resolveBookmarkletScriptUrl('https://dist.chunisupport.net/bookmarklet/', 'main.js').href,
		'https://dist.chunisupport.net/bookmarklet/main.js'
	)
})

test('エントリポイント先頭のスラッシュがあってもサブパスを維持する', () => {
	assert.equal(
		resolveBookmarkletScriptUrl('https://dist.chunisupport.net/bookmarklet', '/main.js').href,
		'https://dist.chunisupport.net/bookmarklet/main.js'
	)
})

test('ベース URL にクエリ文字列やフラグメントがあってもサブパスを維持する', () => {
	assert.equal(
		resolveBookmarkletScriptUrl('https://dist.chunisupport.net/bookmarklet?channel=stable', 'main.js')
			.href,
		'https://dist.chunisupport.net/bookmarklet/main.js'
	)
	assert.equal(
		resolveBookmarkletScriptUrl('https://dist.chunisupport.net/bookmarklet#section', 'main.js').href,
		'https://dist.chunisupport.net/bookmarklet/main.js'
	)
})
