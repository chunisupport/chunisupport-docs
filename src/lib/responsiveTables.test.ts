import assert from 'node:assert/strict'
import test from 'node:test'
import { enhanceResponsiveTablesHtml } from './responsiveTables.ts'

test('3列の説明付きテーブルへ spec-3 と各セルの data-label を付与する', () => {
	const input =
		'<table><thead><tr><th>コード</th><th>HTTP</th><th>説明</th></tr></thead><tbody><tr><td><code>player_metric_history_not_found</code></td><td>404</td><td>履歴が存在しません</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<table role="table" data-cs-table="spec-3">/)
	assert.match(output, /<td role="cell" data-label="コード"><code>player_metric_history_not_found<\/code><\/td>/)
	assert.match(output, /<td role="cell" data-label="HTTP">404<\/td>/)
	assert.match(output, /<td role="cell" data-label="説明">履歴が存在しません<\/td>/)
})

test('4列の説明付きテーブルへ spec-4 を付与する', () => {
	const input =
		'<table><thead><tr><th>パラメータ</th><th>型</th><th>必須</th><th>説明</th></tr></thead><tbody><tr><td><code>username</code></td><td>string</td><td>○</td><td>ユーザー名</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<table role="table" data-cs-table="spec-4">/)
	assert.match(output, /<td role="cell" data-label="必須">○<\/td>/)
})

test('2列テーブルへ pair を付与する', () => {
	const input =
		'<table><thead><tr><th>目的</th><th>エンドポイント</th></tr></thead><tbody><tr><td>楽曲一覧</td><td><code>GET /v1/songs</code></td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<table role="table" data-cs-table="pair">/)
})

test('末尾が説明でない4列比較テーブルへ stacked を付与し、属性値のクォートをエスケープする', () => {
	const input =
		'<table><thead><tr><th>項目</th><th>型</th><th>通常楽曲</th><th>WORLD&#39;S END</th></tr></thead><tbody><tr><td><code>title</code></td><td>string</td><td>曲名</td><td>曲名【属性】</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<table role="table" data-cs-table="stacked">/)
	assert.match(output, /<td role="cell" data-label="WORLD'S END">曲名【属性】<\/td>/)
})

test('th 内に code 要素が含まれてもプレーンテキストとして data-label を抽出する', () => {
	const input =
		'<table><thead><tr><th>HTTP / <code>error.code</code></th><th><code>error.message</code></th><th>説明</th></tr></thead><tbody><tr><td>404</td><td><code>not found.</code></td><td>詳細</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<table role="table" data-cs-table="spec-3">/)
	assert.match(output, /<td role="cell" data-label="HTTP \/ error\.code">404<\/td>/)
	assert.match(output, /<td role="cell" data-label="error\.message"><code>not found\.<\/code><\/td>/)
})

test('エスケープ済みの実体参照を二重にデコードしない', () => {
	const input =
		'<table><thead><tr><th><code>&amp;lt;</code></th><th>説明</th></tr></thead><tbody><tr><td>a</td><td>b</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<td role="cell" data-label="&amp;lt;">a<\/td>/)
})

test('表示を変えても表の意味が残るよう各要素へ role を付与する', () => {
	const input =
		'<table><thead><tr><th>項目</th><th>型</th><th>説明</th></tr></thead><tbody><tr><td>id</td><td>string</td><td>ID</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<thead role="rowgroup"><tr role="row"><th role="columnheader">項目<\/th><th role="columnheader">型<\/th>/)
	assert.match(output, /<tbody role="rowgroup"><tr role="row"><td role="cell" data-label="項目">id<\/td>/)
})

test('.not-content 配下および .not-content 自身のテーブルは変換しない', () => {
	const input =
		'<div class="sl-markdown-content"><div class="not-content"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div><table class="not-content"><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table><table><thead><tr><th>項目</th><th>説明</th></tr></thead><tbody><tr><td>x</td><td>y</td></tr></tbody></table></div>'

	const output = enhanceResponsiveTablesHtml(input, { requireMarkdownContent: true })

	assert.match(
		output,
		/<div class="not-content"><table><thead><tr><th>A<\/th><th>B<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td>2<\/td><\/tr><\/tbody><\/table><\/div>/
	)
	assert.match(
		output,
		/<table class="not-content"><thead><tr><th>A<\/th><th>B<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td>2<\/td><\/tr><\/tbody><\/table>/
	)
	assert.match(output, /<table role="table" data-cs-table="pair">/)
})

test('requireMarkdownContent 指定時は .sl-markdown-content 外のテーブルを変換しない', () => {
	const input =
		'<main><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table><div class="sl-markdown-content"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div></main>'

	const output = enhanceResponsiveTablesHtml(input, { requireMarkdownContent: true })

	assert.match(
		output,
		/<main><table><thead><tr><th>A<\/th><th>B<\/th><\/tr><\/thead><tbody><tr><td>1<\/td><td>2<\/td><\/tr><\/tbody><\/table><div class="sl-markdown-content"><table role="table" data-cs-table="pair">/
	)
})

test('既に role 属性を持つ要素には role を重複付与しない', () => {
	const input =
		'<table role="grid"><thead role="presentation"><tr role="row"><th role="columnheader">項目</th><th>説明</th></tr></thead><tbody><tr><td role="gridcell">id</td><td>ID</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<table role="grid" data-cs-table="pair">/)
	assert.match(output, /<thead role="presentation"><tr role="row"><th role="columnheader">項目<\/th><th role="columnheader">説明<\/th>/)
	assert.match(output, /<td role="gridcell" data-label="項目">id<\/td><td role="cell" data-label="説明">ID<\/td>/)
})

test('複数行ヘッダーでは thead の1行目の th だけを列ラベルとして使用する', () => {
	const input =
		'<table><thead><tr><th>項目</th><th>説明</th></tr><tr><th>補足1</th><th>補足2</th></tr></thead><tbody><tr><td>id</td><td>識別子</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(output, /<table role="table" data-cs-table="pair">/)
	assert.match(output, /<td role="cell" data-label="項目">id<\/td>/)
	assert.match(output, /<td role="cell" data-label="説明">識別子<\/td>/)
})

test('data-class や属性値内の文字列を class 属性と誤認しない', () => {
	const input =
		'<div data-class="not-content" title=\'class="not-content"\' class="sl-markdown-content"><table><thead><tr><th>項目</th><th>説明</th></tr></thead><tbody><tr><td>id</td><td>識別子</td></tr></tbody></table></div>'

	const output = enhanceResponsiveTablesHtml(input, { requireMarkdownContent: true })

	assert.match(output, /<table role="table" data-cs-table="pair">/)
})

test('data-role や属性値内の文字列を role 属性と誤認せず role を付与する', () => {
	const input =
		'<table data-role="example" title=\'role="grid"\'><thead><tr><th>項目</th><th>説明</th></tr></thead><tbody><tr><td data-role="cell-example" title=\'role="gridcell"\'>id</td><td>識別子</td></tr></tbody></table>'

	const output = enhanceResponsiveTablesHtml(input)

	assert.match(
		output,
		/<table data-role="example" title='role="grid"' role="table" data-cs-table="pair">/
	)
	assert.match(
		output,
		/<td role="cell" data-role="cell-example" title='role="gridcell"' data-label="項目">id<\/td>/
	)
})
