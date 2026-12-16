/*
 * Markdown / MDX が生成した <table> HTML を解析し、レスポンシブ表示
 * （デスクトップの説明欄幅確保・モバイルのコンパクトカード型）に必要な
 * data-cs-table / data-label 属性をビルド時に自動付与する。
 */

/** HTML 文字列からタグを取り除き、基本的な実体参照を戻してプレーンテキスト化する。 */
const stripHtml = (html: string): string =>
	html
		.replace(/<[^>]*>/g, '')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&#39;|&#x27;/g, "'")
		.replace(/&amp;/g, '&') // 最後に戻して二重デコードを防ぐ
		.replace(/\s+/g, ' ')
		.trim()

/** HTML 属性値向けに特殊文字をエスケープする。 */
const escapeAttr = (value: string): string =>
	value
		.replace(/&/g, '&amp;')
		.replace(/"/g, '&quot;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')

/** テーブルのヘッダー構成からレスポンシブレイアウト種別を判定する。 */
export const resolveTableLayout = (headers: string[]): string => {
	if (headers.length === 3 && headers[2] === '説明') return 'spec-3'
	if (headers.length === 4 && headers[3] === '説明') return 'spec-4'
	if (headers.length === 2) return 'pair'
	return 'stacked'
}

export interface EnhanceResponsiveTablesOptions {
	/** true のとき .sl-markdown-content 配下のテーブルのみを変換対象にする */
	requireMarkdownContent?: boolean
}

const VOID_ELEMENTS = new Set([
	'area',
	'base',
	'br',
	'col',
	'embed',
	'hr',
	'img',
	'input',
	'link',
	'meta',
	'param',
	'source',
	'track',
	'wbr',
])

const RAW_TEXT_ELEMENTS = new Set(['script', 'style'])

/**
 * 開始タグの属性文字列をクォートを考慮してパースし、
 * 小文字化した属性名と値のマップを返す（重複属性は HTML 仕様に従い最初の値を優先）。
 */
const parseTagAttributes = (attrs: string): Map<string, string> => {
	const map = new Map<string, string>()
	let i = 0
	while (i < attrs.length) {
		while (i < attrs.length && /\s/.test(attrs[i])) i += 1
		if (i >= attrs.length) break

		const nameStart = i
		while (i < attrs.length && !/[\s=/>"']/.test(attrs[i])) i += 1
		if (i === nameStart) {
			i += 1
			continue
		}
		const name = attrs.slice(nameStart, i).toLowerCase()

		while (i < attrs.length && /\s/.test(attrs[i])) i += 1

		let value = ''
		if (attrs[i] === '=') {
			i += 1
			while (i < attrs.length && /\s/.test(attrs[i])) i += 1
			if (i < attrs.length && (attrs[i] === '"' || attrs[i] === "'")) {
				const quote = attrs[i]
				i += 1
				const valStart = i
				while (i < attrs.length && attrs[i] !== quote) i += 1
				value = attrs.slice(valStart, i)
				if (i < attrs.length) i += 1
			} else {
				const valStart = i
				while (i < attrs.length && !/[\s>]/.test(attrs[i])) i += 1
				value = attrs.slice(valStart, i)
			}
		}

		if (!map.has(name)) {
			map.set(name, value)
		}
	}
	return map
}

/** タグ属性文字列に指定名の属性が存在するか判定する。 */
const hasAttr = (attrs: string, attrName: string): boolean =>
	parseTagAttributes(attrs).has(attrName.toLowerCase())

/** タグ属性文字列の class 属性に指定クラスが含まれるか判定する。 */
const hasClass = (attrs: string, className: string): boolean => {
	const classValue = parseTagAttributes(attrs).get('class')
	if (!classValue) return false
	return classValue.split(/\s+/).includes(className)
}

/** 開始位置 `<` に対応するタグ終端 `>` のインデックスを返す。 */
const findTagEnd = (html: string, start: number): number => {
	let quote: '"' | "'" | null = null
	for (let i = start + 1; i < html.length; i += 1) {
		const ch = html[i]
		if (quote) {
			if (ch === quote) quote = null
		} else if (ch === '"' || ch === "'") {
			quote = ch
		} else if (ch === '>') {
			return i
		}
	}
	return -1
}

/** `<table>` の開始タグ直後から対応する `</table>` の開始・終了位置を返す。 */
const findMatchingTableEnd = (
	html: string,
	contentStart: number
): { closeStart: number; closeEnd: number } | null => {
	let depth = 1
	let pos = contentStart
	while (pos < html.length) {
		const lt = html.indexOf('<', pos)
		if (lt === -1) return null
		if (html.startsWith('<!--', lt)) {
			const commentEnd = html.indexOf('-->', lt + 4)
			if (commentEnd === -1) return null
			pos = commentEnd + 3
			continue
		}
		const gt = findTagEnd(html, lt)
		if (gt === -1) return null
		const tagBody = html.slice(lt + 1, gt)
		if (/^table(?:\s|$|\/)/i.test(tagBody) && !tagBody.trimEnd().endsWith('/')) {
			depth += 1
		} else if (/^\/table(?:\s|$)/i.test(tagBody)) {
			depth -= 1
			if (depth === 0) {
				return { closeStart: lt, closeEnd: gt + 1 }
			}
		}
		pos = gt + 1
	}
	return null
}

/** 指定タグに role 属性が未設定の場合のみ role を付与する。 */
const addRoleIfMissing = (segment: string, tagPattern: string, role: string): string =>
	segment.replace(new RegExp(`<(${tagPattern})(\\b[^>]*)>`, 'gi'), (full, tag: string, attrs: string) => {
		if (hasAttr(attrs, 'role')) return full
		return `<${tag} role="${role}"${attrs}>`
	})

/** 単一の <table> 要素へ data-cs-table / data-label / role を付与する。 */
const enhanceSingleTable = (fullMatch: string, tableAttrs: string, innerHtml: string): string => {
	if (hasAttr(tableAttrs, 'data-cs-table')) return fullMatch

	const theadMatch = innerHtml.match(/<thead\b[^>]*>([\s\S]*?)<\/thead>/i)
	const tbodyMatch = innerHtml.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)
	if (!theadMatch || !tbodyMatch) return fullMatch

	const firstHeaderRowMatch = theadMatch[1].match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/i)
	if (!firstHeaderRowMatch) return fullMatch

	const headers = Array.from(firstHeaderRowMatch[1].matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)).map((m) =>
		stripHtml(m[1])
	)
	if (headers.length === 0) return fullMatch

	const layout = resolveTableLayout(headers)
	const enhancedInner = innerHtml.replace(
		/(<tbody\b[^>]*>)([\s\S]*?)(<\/tbody>)/i,
		(_tbodyFull, openTag: string, tbodyContent: string, closeTag: string) => {
			const enhancedRows = tbodyContent.replace(
				/(<tr\b[^>]*>)([\s\S]*?)(<\/tr>)/gi,
				(_trFull, trOpen: string, trContent: string, trClose: string) => {
					let cellIndex = 0
					const enhancedCells = trContent.replace(
						/<td(\b[^>]*)>/gi,
						(tdOpen: string, tdAttrs: string) => {
							const label = headers[cellIndex++]
							if (!label || hasAttr(tdAttrs, 'data-label')) return tdOpen
							return `<td${tdAttrs} data-label="${escapeAttr(label)}">`
						}
					)
					return `${trOpen}${enhancedCells}${trClose}`
				}
			)
			return `${openTag}${enhancedRows}${closeTag}`
		}
	)

	// モバイルで display を変えても表の意味（列見出しとセルの関係）を支援技術へ伝えるため role を明示する
	let withRoles = enhancedInner
	withRoles = addRoleIfMissing(withRoles, 'thead|tbody', 'rowgroup')
	withRoles = addRoleIfMissing(withRoles, 'tr', 'row')
	withRoles = addRoleIfMissing(withRoles, 'th', 'columnheader')
	withRoles = addRoleIfMissing(withRoles, 'td', 'cell')

	const tableRoleAttr = hasAttr(tableAttrs, 'role') ? '' : ' role="table"'
	return `<table${tableAttrs}${tableRoleAttr} data-cs-table="${layout}">${withRoles}</table>`
}

/** レンダリング済み HTML 内の各 <table> へ data-cs-table / data-label を付与する。 */
export const enhanceResponsiveTablesHtml = (
	html: string,
	options: EnhanceResponsiveTablesOptions = {}
): string => {
	if (!/<table\b/i.test(html)) return html

	const { requireMarkdownContent = false } = options
	const stack: Array<{ tag: string; notContent: boolean; markdownContent: boolean }> = []
	let result = ''
	let lastIndex = 0
	let pos = 0

	while (pos < html.length) {
		const lt = html.indexOf('<', pos)
		if (lt === -1) break

		if (html.startsWith('<!--', lt)) {
			const commentEnd = html.indexOf('-->', lt + 4)
			pos = commentEnd === -1 ? html.length : commentEnd + 3
			continue
		}

		const gt = findTagEnd(html, lt)
		if (gt === -1) break

		const tagBody = html.slice(lt + 1, gt)
		if (tagBody.startsWith('!') || tagBody.startsWith('?')) {
			pos = gt + 1
			continue
		}

		const closeMatch = tagBody.match(/^\/\s*([a-zA-Z][a-zA-Z0-9:-]*)/)
		if (closeMatch) {
			const closeTag = closeMatch[1].toLowerCase()
			for (let i = stack.length - 1; i >= 0; i -= 1) {
				if (stack[i].tag === closeTag) {
					stack.length = i
					break
				}
			}
			pos = gt + 1
			continue
		}

		const openMatch = tagBody.match(/^([a-zA-Z][a-zA-Z0-9:-]*)([\s\S]*)$/)
		if (!openMatch) {
			pos = gt + 1
			continue
		}

		const tagName = openMatch[1].toLowerCase()
		const rawAttrs = openMatch[2]
		const selfClosing = rawAttrs.trimEnd().endsWith('/')
		const attrs = selfClosing ? rawAttrs.replace(/\/\s*$/, '') : rawAttrs

		if (RAW_TEXT_ELEMENTS.has(tagName) && !selfClosing) {
			const closePattern = new RegExp(`</${tagName}\\s*>`, 'gi')
			closePattern.lastIndex = gt + 1
			const rawClose = closePattern.exec(html)
			pos = rawClose ? rawClose.index + rawClose[0].length : html.length
			continue
		}

		if (tagName === 'table' && !selfClosing) {
			const tableEnd = findMatchingTableEnd(html, gt + 1)
			if (!tableEnd) {
				pos = gt + 1
				continue
			}

			const insideNotContent =
				stack.some((entry) => entry.notContent) || hasClass(attrs, 'not-content')
			const insideMarkdownContent = stack.some((entry) => entry.markdownContent)

			if (!insideNotContent && (!requireMarkdownContent || insideMarkdownContent)) {
				const fullTable = html.slice(lt, tableEnd.closeEnd)
				const innerHtml = html.slice(gt + 1, tableEnd.closeStart)
				const enhanced = enhanceSingleTable(fullTable, attrs, innerHtml)
				result += html.slice(lastIndex, lt) + enhanced
				lastIndex = tableEnd.closeEnd
			}

			pos = tableEnd.closeEnd
			continue
		}

		if (!selfClosing && !VOID_ELEMENTS.has(tagName)) {
			stack.push({
				tag: tagName,
				notContent: hasClass(attrs, 'not-content'),
				markdownContent: hasClass(attrs, 'sl-markdown-content'),
			})
		}

		pos = gt + 1
	}

	if (lastIndex === 0) return html
	return result + html.slice(lastIndex)
}
