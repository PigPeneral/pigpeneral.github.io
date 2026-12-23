// 首頁招呼語用的「瀏覽器資訊快照」。全部只用瀏覽器本機就讀得到的資訊。

import { guessIphone } from "../../utils/guessDevice";

export interface GreetingCtx {
	hour: number;
	minute: number;
	lang: string;
	tz: string;
	city: string | null; // 時區對應的城市名稱（名稱表在 locales，因為城市名稱因語言而異）
	os: string | null;
	dark: boolean;
	reducedMotion: boolean;
	screenW: number;
	screenH: number;
	iphoneGuess: string | null; // 由螢幕尺寸與畫素比查表推測的 iPhone 世代
	uaModel: string | null; // 以下三項是 Chromium 才有的「高精度」資訊，需非同步取得
	uaArch: string | null;
	uaPlatformVersion: string | null;
	vw: number;
	vh: number;
	dpr: number;
	cores: number | null;
	touch: number;
	online: boolean;
	referrerHost: string | null;
}

function detectOs(): string | null {
	try {
		const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
		const s = `${nav.userAgentData?.platform ?? ""} ${navigator.platform ?? ""} ${navigator.userAgent}`;
		if (/android/i.test(s)) return "Android";
		if (/iphone|ipad|ipod/i.test(s)) return "iOS";
		if (/windows|win32|win64/i.test(s)) return "Windows";
		// iPadOS 的 Safari 預設自稱是 Mac，但 Mac 沒有觸控螢幕，靠觸控點數揭穿它
		if (/mac/i.test(s)) return navigator.maxTouchPoints > 1 ? "iPadOS" : "macOS";
		if (/cros/i.test(s)) return "ChromeOS";
		if (/linux|x11/i.test(s)) return "Linux";
	} catch {
		/* 讀不到就當作不知道 */
	}
	return null;
}

function referrerHost(): string | null {
	try {
		if (!document.referrer) return null;
		return new URL(document.referrer).hostname || null;
	} catch {
		return null;
	}
}

const mq = (q: string) => {
	try {
		return window.matchMedia(q).matches;
	} catch {
		return false;
	}
};

// cities：時區 ID → 城市名稱（由目前語言提供）。注意這是「裝置系統設定的時區」，不是定位。
export function getGreetingContext(cities: Record<string, string>): GreetingCtx {
	const now = new Date();
	let tz = "";
	try {
		tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
	} catch {
		/* 讀不到就留空 */
	}
	const dpr = window.devicePixelRatio || 1;
	return {
		hour: now.getHours(),
		minute: now.getMinutes(),
		lang: navigator.language || "",
		tz,
		city: cities[tz] ?? null,
		os: detectOs(),
		dark: mq("(prefers-color-scheme: dark)"),
		reducedMotion: mq("(prefers-reduced-motion: reduce)"),
		screenW: window.screen.width,
		screenH: window.screen.height,
		iphoneGuess: /iphone/i.test(navigator.userAgent) ? guessIphone(window.screen.width, window.screen.height, dpr) : null,
		uaModel: null,
		uaArch: null,
		uaPlatformVersion: null,
		vw: window.innerWidth,
		vh: window.innerHeight,
		dpr,
		cores: navigator.hardwareConcurrency || null,
		touch: navigator.maxTouchPoints || 0,
		online: navigator.onLine,
		referrerHost: referrerHost(),
	};
}

// Chromium 系瀏覽器（Chrome、Edge）只要「問一句」就會交出更細的資訊，不需要任何權限或同意。
// 在 Android 上包含手機型號；在桌機上包含真正的系統版本與處理器架構。
export async function loadHighEntropy(): Promise<Partial<GreetingCtx>> {
	try {
		const uad = (
			navigator as Navigator & {
				userAgentData?: { getHighEntropyValues?: (hints: string[]) => Promise<Record<string, string>> };
			}
		).userAgentData;
		if (!uad?.getHighEntropyValues) return {};
		const v = await uad.getHighEntropyValues(["model", "architecture", "platformVersion"]);
		return {
			uaModel: v.model || null,
			uaArch: v.architecture || null,
			uaPlatformVersion: v.platformVersion || null,
		};
	} catch {
		return {};
	}
}
