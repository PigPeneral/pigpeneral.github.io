// 招呼語的「定義」：何時適用（when）、是否優先（lead）、資料來源（via）。語言無關。
// 實際的句子在 locales/<語言>/greetings.ts，用同一個 id 對應；
// 某個語言沒有寫的 id，就代表那個語言不使用這一句。

import type { GreetingCtx } from "./context";

export interface GreetingDef {
	id: string;
	via: string; // 畫面上顯示「這句話來自哪個 API」
	lead?: boolean; // 第一次進站時優先出現
	when?: (c: GreetingCtx) => boolean;
}

export const GREETING_DEFS = [
	// ---- 從多項資訊「推測」出的 ----
	{ id: "iphone-guess", via: "screen.width × screen.height + devicePixelRatio + userAgent", lead: true, when: (c) => c.iphoneGuess !== null },
	{ id: "ipad-disguise", via: "navigator.userAgent + navigator.maxTouchPoints", lead: true, when: (c) => c.os === "iPadOS" },
	{ id: "android-model", via: "navigator.userAgentData.getHighEntropyValues()", when: (c) => c.os === "Android" && !!c.uaModel },
	{
		id: "windows-11",
		via: "navigator.userAgentData.getHighEntropyValues()",
		when: (c) => c.os === "Windows" && Number((c.uaPlatformVersion ?? "0").split(".")[0]) >= 13,
	},
	{ id: "mac-arm", via: "navigator.userAgentData.getHighEntropyValues()", when: (c) => c.os === "macOS" && c.uaArch === "arm" },

	// ---- 單項資訊 ----
	{ id: "tz-city", via: "Intl.DateTimeFormat().resolvedOptions().timeZone", lead: true, when: (c) => c.city !== null },
	{ id: "tz", via: "Intl.DateTimeFormat().resolvedOptions().timeZone", when: (c) => !!c.tz && c.city === null },
	{ id: "clock", via: "new Date()" },
	{ id: "late", via: "new Date().getHours()", when: (c) => c.hour < 5 },
	{ id: "lang-zh", via: "navigator.language", when: (c) => c.lang.toLowerCase().startsWith("zh") },
	{ id: "lang-other", via: "navigator.language", when: (c) => !!c.lang && !c.lang.toLowerCase().startsWith("zh") },
	{ id: "os", via: "navigator.userAgent", when: (c) => !!c.os && c.os !== "iPadOS" },
	{ id: "theme-dark", via: 'matchMedia("(prefers-color-scheme)")', when: (c) => c.dark },
	{ id: "theme-light", via: 'matchMedia("(prefers-color-scheme)")', when: (c) => !c.dark },
	{ id: "viewport", via: "window.innerWidth / innerHeight" },
	{ id: "dpr", via: "window.devicePixelRatio", when: (c) => c.dpr >= 2 },
	{ id: "cores", via: "navigator.hardwareConcurrency", when: (c) => c.cores !== null },
	{ id: "touch", via: "navigator.maxTouchPoints", when: (c) => c.touch > 0 && c.os !== "iPadOS" },
	{ id: "referrer-none", via: "document.referrer", when: (c) => c.referrerHost === null },
	{ id: "referrer", via: "document.referrer", when: (c) => c.referrerHost !== null },
	{ id: "online", via: "navigator.onLine", when: (c) => c.online },
	{ id: "motion", via: 'matchMedia("(prefers-reduced-motion)")', when: (c) => c.reducedMotion },
] as const satisfies readonly GreetingDef[];

export type GreetingId = (typeof GREETING_DEFS)[number]["id"];
