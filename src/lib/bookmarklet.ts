/*
 * ブックマークレットの読み込み先スクリプト URL を解決する。
 */

/**
 * ベース URL にサブパスが含まれる場合でもパスが欠落しないよう
 * 末尾スラッシュを保証してエントリポイント URL を解決する。
 */
export const resolveBookmarkletScriptUrl = (baseUrl: string, entrypoint: string): URL => {
	const parsedBaseUrl = new URL(baseUrl)
	if (!parsedBaseUrl.pathname.endsWith('/')) {
		parsedBaseUrl.pathname = `${parsedBaseUrl.pathname}/`
	}
	const normalizedEntrypoint = entrypoint.replace(/^\/+/, '')
	return new URL(normalizedEntrypoint, parsedBaseUrl)
}
