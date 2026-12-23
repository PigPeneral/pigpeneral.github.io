import type { InfoDef } from "./types";

// 非標準或實驗性的 API，型別需要自己補
type NavExtras = Navigator & {
	deviceMemory?: number;
	connection?: { effectiveType?: string; downlink?: number };
};
const nav = navigator as NavExtras;

export const NAVS = [
	// 裝置與作業系統
	{ id: "navigator.userAgent", category: "device", read: () => navigator.userAgent },
	{ id: "navigator.platform", category: "device", read: () => navigator.platform },
	{ id: "navigator.hardwareConcurrency", category: "device", read: () => String(navigator.hardwareConcurrency) },
	{ id: "navigator.deviceMemory", category: "device", read: () => nav.deviceMemory?.toString() },
	{ id: "navigator.maxTouchPoints", category: "device", read: () => String(navigator.maxTouchPoints) },

	// 語言與地區
	{ id: "navigator.language", category: "language", read: () => navigator.language },
	{ id: "navigator.languages", category: "language", read: () => navigator.languages.join(", ") },

	// 螢幕與顯示
	{ id: "screen.width x screen.height", category: "screen", read: () => `${screen.width} x ${screen.height}` },
	{ id: "screen.availWidth x screen.availHeight", category: "screen", read: () => `${screen.availWidth} x ${screen.availHeight}` },
	{ id: "window.devicePixelRatio", category: "screen", read: () => String(window.devicePixelRatio) },
	{ id: "screen.colorDepth", category: "screen", read: () => String(screen.colorDepth) },

	// 瀏覽器功能與狀態
	{ id: "navigator.cookieEnabled", category: "browser", read: () => String(navigator.cookieEnabled) },
	{ id: "navigator.onLine", category: "browser", read: () => String(navigator.onLine) },
	{ id: "navigator.doNotTrack", category: "browser", read: () => navigator.doNotTrack },
	{ id: "document.referrer", category: "browser", read: () => document.referrer, empty: "directVisit" },

	// 時區
	{ id: "Intl.DateTimeFormat().resolvedOptions().timeZone", category: "timezone", read: () => Intl.DateTimeFormat().resolvedOptions().timeZone },
	{ id: "Date.getTimezoneOffset()", category: "timezone", read: () => String(new Date().getTimezoneOffset()) },

	// 連線資訊（實驗性 API，相容性不一）
	{ id: "navigator.connection.effectiveType", category: "connection", read: () => nav.connection?.effectiveType },
	{ id: "navigator.connection.downlink", category: "connection", read: () => nav.connection?.downlink?.toString() },

	// URL 與來源
	{ id: "window.location.href", category: "url", read: () => window.location.href },
	{ id: "window.location.protocol", category: "url", read: () => window.location.protocol },
] as const satisfies readonly InfoDef[];
