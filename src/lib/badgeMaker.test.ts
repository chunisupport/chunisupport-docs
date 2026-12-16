import assert from 'node:assert/strict'
import test from 'node:test'
import { buildBadgeOutput } from './badgeMaker.ts'

test('baseUrl と appUrl の末尾スラッシュを正規化して二重スラッシュを防ぐ', () => {
	const { badgeUrl, markdown } = buildBadgeOutput({
		label: 'CHUNITHM RATING',
		endpoint: '/badges/users/:username/rating',
		linkTo: '/users/:username',
		baseUrl: 'https://api.chunisupport.net/',
		appUrl: 'https://chunisupport.net///',
		params: [['username', 'sevenc7c']],
	})

	assert.equal(
		badgeUrl,
		`https://img.shields.io/endpoint?url=${encodeURIComponent('https://api.chunisupport.net/badges/users/sevenc7c/rating')}`
	)
	assert.equal(markdown, `[![CHUNITHM RATING](${badgeUrl})](https://chunisupport.net/users/sevenc7c)`)
})

test('入力値に丸括弧が含まれても Markdown リンク構文が壊れないようエンコードする', () => {
	const { badgeUrl, markdown } = buildBadgeOutput({
		label: 'CHUNITHM RATING',
		endpoint: '/badges/users/:username/rating',
		linkTo: '/users/:username',
		baseUrl: 'https://api.chunisupport.net',
		appUrl: 'https://chunisupport.net',
		params: [['username', 'user(name)']],
	})

	assert.doesNotMatch(badgeUrl, /[()]/)
	assert.equal(
		markdown,
		`[![CHUNITHM RATING](${badgeUrl})](https://chunisupport.net/users/user%28name%29)`
	)
})

test('同じパラメータプレースホルダが複数回出現してもすべて置換する', () => {
	const { badgeUrl, markdown } = buildBadgeOutput({
		label: 'TEST',
		endpoint: '/badges/:id/items/:id',
		linkTo: '/users/:id/:id',
		baseUrl: 'https://api.chunisupport.net',
		appUrl: 'https://chunisupport.net',
		params: [['id', 'abc']],
	})

	assert.equal(
		badgeUrl,
		`https://img.shields.io/endpoint?url=${encodeURIComponent('https://api.chunisupport.net/badges/abc/items/abc')}`
	)
	assert.equal(markdown, `[![TEST](${badgeUrl})](https://chunisupport.net/users/abc/abc)`)
})
