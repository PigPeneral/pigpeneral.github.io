import type { Texts } from "./types";
import { zhTW } from "./zh-TW";

// 目前只有繁體中文。新增語言時：
//   1. 在 locales/ 下建立同名資料夾，照 types.ts 填寫（編譯器會列出所有缺項）
//   2. 把語言代碼加進 Locale 與 TEXTS
//   語言多了、或單一語言檔變大時，可改成 import() 動態載入，沒人用的語言就不會被下載。
export type Locale = "zh-TW";

export const DEFAULT_LOCALE: Locale = "zh-TW";

const TEXTS: Record<Locale, Texts> = { "zh-TW": zhTW };
export const SUPPORTED = Object.keys(TEXTS) as Locale[];

export const getTexts = (locale: Locale): Texts => TEXTS[locale];

// 依「語言前兩碼」比對，例如 zh-HK 會落到 zh-TW
function match(tag: string | null | undefined): Locale | null {
	if (!tag) return null;
	const p = tag.toLowerCase().slice(0, 2);
	return SUPPORTED.find((l) => l.toLowerCase().startsWith(p)) ?? null;
}

// 順序：網址 ?lang= → 上次的選擇 → navigator.language → 預設。
// 刻意不用 hash，因為 hash 已經用來切換頁面與錨點。
export function detectLocale(): Locale {
	try {
		const fromQuery = match(new URLSearchParams(window.location.search).get("lang"));
		if (fromQuery) return fromQuery;
		const stored = match(window.localStorage.getItem("orion.lang"));
		if (stored) return stored;
	} catch {
		/* 讀不到網址或儲存空間就往下 */
	}
	return match(navigator.language) ?? DEFAULT_LOCALE;
}

export function rememberLocale(locale: Locale) {
	try {
		window.localStorage.setItem("orion.lang", locale);
	} catch {
		/* 無痕模式等情況寫不進去，忽略 */
	}
}
