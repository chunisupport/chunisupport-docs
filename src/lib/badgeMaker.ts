/*
 * BadgeMaker コンポーネントで使用する shields.io バッジ URL と
 * Markdown スニペットの組み立てロジック。
 */

/** 末尾のスラッシュをすべて取り除く。 */
const stripTrailingSlashes = (url: string): string => url.replace(/\/+$/, '')

/**
 * URL パスパラメータ用に値をエンコードする。
 * encodeURIComponent は ( と ) をエンコードしないため、
 * Markdown のリンク構文 [...](...) を壊さないよう追加でエンコードする。
 */
export const encodeBadgeParam = (value: string): string =>
	encodeURIComponent(value).replace(/[()]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`)

export interface BadgeMakerInput {
	label: string
	endpoint: string
	linkTo: string
	baseUrl: string
	appUrl: string
	params: ReadonlyArray<readonly [key: string, value: string]>
}

export interface BadgeMakerOutput {
	badgeUrl: string
	markdown: string
}

/** パラメータを置換して shields.io バッジ URL と Markdown リンクを生成する。 */
export const buildBadgeOutput = ({
	label,
	endpoint,
	linkTo,
	baseUrl,
	appUrl,
	params,
}: BadgeMakerInput): BadgeMakerOutput => {
	let resolvedEndpoint = endpoint
	let resolvedLinkTo = linkTo
	const normalizedBaseUrl = stripTrailingSlashes(baseUrl)
	const normalizedAppUrl = stripTrailingSlashes(appUrl)

	for (const [key, rawValue] of params) {
		if (!key) continue
		const encoded = encodeBadgeParam(rawValue)
		resolvedEndpoint = resolvedEndpoint.replaceAll(`:${key}`, encoded)
		resolvedLinkTo = resolvedLinkTo.replaceAll(`:${key}`, encoded)
	}

	const badgeUrl = `https://img.shields.io/endpoint?url=${encodeBadgeParam(`${normalizedBaseUrl}${resolvedEndpoint}`)}`
	const linkUrl = `${normalizedAppUrl}${resolvedLinkTo}`
	return {
		badgeUrl,
		markdown: `[![${label}](${badgeUrl})](${linkUrl})`,
	}
}
