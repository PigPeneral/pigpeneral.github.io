// 首頁招呼語：每一句都只用瀏覽器本機就讀得到的資訊生成。
// via 欄位會顯示在招呼語下方，告訴使用者這句話是從哪個 API 讀到的。

export interface GreetingCtx {
	hour: number;
	minute: number;
	lang: string;
	tz: string;
	city: string | null;
	os: string | null;
	dark: boolean;
	reducedMotion: boolean;
	vw: number;
	vh: number;
	dpr: number;
	cores: number | null;
	touch: number;
	online: boolean;
	referrerHost: string | null;
}

export interface Greeting {
	id: string;
	text: string;
	via: string;
}

interface Def {
	id: string;
	via: string;
	when?: (c: GreetingCtx) => boolean;
	text: (c: GreetingCtx) => string;
}

// 時區 ID → 城市名稱。只收常見的；不在表內就不假裝知道，回傳 null。
// 注意：這是「裝置系統設定的時區」，不是定位，用 VPN 也不會改變它。
const TZ_CITY: Record<string, string> = {
	"Asia/Taipei": "台北", "Asia/Tokyo": "東京", "Asia/Seoul": "首爾", "Asia/Shanghai": "上海",
	"Asia/Hong_Kong": "香港", "Asia/Macau": "澳門", "Asia/Singapore": "新加坡", "Asia/Bangkok": "曼谷",
	"Asia/Kuala_Lumpur": "吉隆坡", "Asia/Manila": "馬尼拉", "Asia/Ho_Chi_Minh": "胡志明市",
	"Asia/Jakarta": "雅加達", "Asia/Dubai": "杜拜", "Europe/London": "倫敦", "Europe/Paris": "巴黎",
	"Europe/Berlin": "柏林", "Europe/Moscow": "莫斯科", "America/New_York": "紐約",
	"America/Chicago": "芝加哥", "America/Los_Angeles": "洛杉磯", "America/Toronto": "多倫多",
	"America/Vancouver": "溫哥華", "Australia/Sydney": "雪梨", "Pacific/Auckland": "奧克蘭",
};

const pad = (n: number) => String(n).padStart(2, "0");

function detectOs(): string | null {
	try {
		const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
		const s = `${nav.userAgentData?.platform ?? ""} ${navigator.platform ?? ""} ${navigator.userAgent}`;
		if (/android/i.test(s)) return "Android";
		if (/iphone|ipad|ipod/i.test(s)) return "iOS";
		if (/windows|win32|win64/i.test(s)) return "Windows";
		if (/mac/i.test(s)) return "macOS";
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

export function getGreetingContext(): GreetingCtx {
	const ctx = buildContext();
	ctx.city = TZ_CITY[ctx.tz] ?? null;
	return ctx;
}

function buildContext(): GreetingCtx {
	const now = new Date();
	const mq = (q: string) => {
		try {
			return window.matchMedia(q).matches;
		} catch {
			return false;
		}
	};
	return {
		hour: now.getHours(),
		minute: now.getMinutes(),
		lang: navigator.language || "",
		tz: (() => {
			try {
				return Intl.DateTimeFormat().resolvedOptions().timeZone;
			} catch {
				return "";
			}
		})(),
		city: null,
		os: detectOs(),
		dark: mq("(prefers-color-scheme: dark)"),
		reducedMotion: mq("(prefers-reduced-motion: reduce)"),
		vw: window.innerWidth,
		vh: window.innerHeight,
		dpr: window.devicePixelRatio || 1,
		cores: navigator.hardwareConcurrency || null,
		touch: navigator.maxTouchPoints || 0,
		online: navigator.onLine,
		referrerHost: referrerHost(),
	};
}

const period = (h: number) =>
	h < 5 ? "深夜" : h < 11 ? "早安" : h < 14 ? "午安" : h < 18 ? "下午好" : h < 23 ? "晚安" : "深夜";

// 招呼語的語氣：先說出瀏覽器「剛剛告訴我」的事實，再把它丟回給使用者。
// 每一句只陳述瀏覽器真的讀得到的東西；想改文字，直接改 text 即可。
const DEFS: Def[] = [
	{
		id: "tz-city",
		via: "Intl.DateTimeFormat().resolvedOptions().timeZone",
		when: (c) => c.city !== null,
		text: (c) => `瀏覽器跟我說，你的時區在${c.city}。${c.city}今天天氣好嗎？`,
	},
	{
		id: "tz",
		via: "Intl.DateTimeFormat().resolvedOptions().timeZone",
		when: (c) => !!c.tz && c.city === null,
		text: (c) => `瀏覽器跟我說，你的時區是 ${c.tz}。光這一行，你的位置就縮小到一個區域了。`,
	},
	{
		id: "clock",
		via: "new Date()",
		text: (c) => `${period(c.hour)}。你的裝置剛剛自己說，現在是 ${pad(c.hour)}:${pad(c.minute)}。我沒有問。`,
	},
	{
		id: "late",
		via: "new Date().getHours()",
		when: (c) => c.hour < 5,
		text: (c) => `${pad(c.hour)}:${pad(c.minute)}，還沒睡？你的裝置連你幾點在上網都講了。`,
	},
	{
		id: "lang-zh",
		via: "navigator.language",
		when: (c) => c.lang.toLowerCase().startsWith("zh"),
		text: (c) => `你的瀏覽器說，它習慣講 ${c.lang}。我連問都不用問，就知道該用哪種話跟你說。`,
	},
	{
		id: "lang-other",
		via: "navigator.language",
		when: (c) => !!c.lang && !c.lang.toLowerCase().startsWith("zh"),
		text: (c) => `你的瀏覽器說，它習慣講 ${c.lang}。可是這裡都是中文。你看得懂嗎？`,
	},
	{
		id: "os",
		via: "navigator.userAgent",
		when: (c) => !!c.os,
		text: (c) => `你在用 ${c.os}。瀏覽器一打招呼就自己報上來了，連版本號都附上。`,
	},
	{
		id: "theme-dark",
		via: 'matchMedia("(prefers-color-scheme)")',
		when: (c) => c.dark,
		text: () => "你把系統調成深色模式。連這種小習慣，網頁也看得到。",
	},
	{
		id: "theme-light",
		via: 'matchMedia("(prefers-color-scheme)")',
		when: (c) => !c.dark,
		text: () => "你的系統是淺色模式。這個偏好，每個你造訪的網站都讀得到。",
	},
	{
		id: "viewport",
		via: "window.innerWidth / innerHeight",
		text: (c) => `你的視窗現在是 ${c.vw} × ${c.vh}。拉一下視窗試試，我會馬上知道。`,
	},
	{
		id: "dpr",
		via: "window.devicePixelRatio",
		when: (c) => c.dpr >= 2,
		text: (c) => `你的螢幕畫素比是 ${c.dpr}。這種不起眼的數字，會被拿來和其他資訊一起認出你。`,
	},
	{
		id: "cores",
		via: "navigator.hardwareConcurrency",
		when: (c) => c.cores !== null,
		text: (c) => `你的裝置有 ${c.cores} 個處理器核心。沒有人問你，也沒有跳出任何同意視窗。`,
	},
	{
		id: "touch",
		via: "navigator.maxTouchPoints",
		when: (c) => c.touch > 0,
		text: (c) => `你的裝置最多能同時偵測 ${c.touch} 根手指。所以，你現在是用手指在滑嗎？`,
	},
	{
		id: "referrer-none",
		via: "document.referrer",
		when: (c) => c.referrerHost === null,
		text: () => "你是直接輸入網址，或從書籤點進來的。沒有人帶你來，也沒留下足跡。至少這次沒有。",
	},
	{
		id: "referrer",
		via: "document.referrer",
		when: (c) => c.referrerHost !== null,
		text: (c) => `你是從 ${c.referrerHost} 點過來的。你上一個停留的地方，我也知道。`,
	},
	{
		id: "online",
		via: "navigator.onLine",
		when: (c) => c.online,
		text: () => "你現在有連線。放心，這個網站的分析全在你的裝置上完成，沒有任何東西被送出去。",
	},
	{
		id: "motion",
		via: 'matchMedia("(prefers-reduced-motion)")',
		when: (c) => c.reducedMotion,
		text: () => "你開啟了「減少動態效果」。這個網站會盡量安靜地捲動，因為你說了算。",
	},
];

export function pickGreeting(ctx: GreetingCtx, lastId: string | null): Greeting {
	const pool = DEFS.filter((d) => (d.when ? d.when(ctx) : true) && d.id !== lastId);
	const d = pool[Math.floor(Math.random() * pool.length)] ?? DEFS[0];
	return { id: d.id, text: d.text(ctx), via: d.via };
}