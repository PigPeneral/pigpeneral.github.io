import { k } from "../../utils/richText";
import type { GreetingTexts } from "../types";

// 招呼語的語氣：先說出瀏覽器「剛剛告訴我」的事實，再把它丟回給使用者。
// 每句只陳述瀏覽器真的讀得到的東西；{{ }} 包住的是強調的關鍵字（見 utils/richText.ts）。
// 沒有寫的 id 就是這個語言不使用那一句。

const pad = (n: number) => String(n).padStart(2, "0");
const period = (h: number) =>
	h < 5 ? "深夜" : h < 11 ? "早安" : h < 14 ? "午安" : h < 18 ? "下午好" : h < 23 ? "晚安" : "深夜";

export const greetings: GreetingTexts = {
	// 時區 ID → 城市名稱。只收常見的；不在表內就不假裝知道。
	// 注意：這是「裝置系統設定的時區」，不是定位，用 VPN 也不會改變它。
	cities: {
		"Asia/Taipei": "台北", "Asia/Tokyo": "東京", "Asia/Seoul": "首爾", "Asia/Shanghai": "上海",
		"Asia/Hong_Kong": "香港", "Asia/Macau": "澳門", "Asia/Singapore": "新加坡", "Asia/Bangkok": "曼谷",
		"Asia/Kuala_Lumpur": "吉隆坡", "Asia/Manila": "馬尼拉", "Asia/Ho_Chi_Minh": "胡志明市",
		"Asia/Jakarta": "雅加達", "Asia/Dubai": "杜拜", "Europe/London": "倫敦", "Europe/Paris": "巴黎",
		"Europe/Berlin": "柏林", "Europe/Moscow": "莫斯科", "America/New_York": "紐約",
		"America/Chicago": "芝加哥", "America/Los_Angeles": "洛杉磯", "America/Toronto": "多倫多",
		"America/Vancouver": "溫哥華", "Australia/Sydney": "雪梨", "Pacific/Auckland": "奧克蘭",
	},
	lines: {
		// ---- 從多項資訊「推測」出的 ----
		"iphone-guess": (c) => [
			`你正在用 ${k("iOS")}。`,
			`螢幕 ${k(`${c.screenW}×${c.screenH}`)}、畫素比 ${k(c.dpr)}，應該是 ${k(c.iphoneGuess ?? "")} 對吧？`,
		],
		"ipad-disguise": (c) => [
			`你的瀏覽器自稱是 ${k("Mac")}。`,
			`但它有 ${k(c.touch)} 個觸控點，Mac 沒有觸控螢幕，所以你其實是在用 ${k("iPad")}。`,
		],
		"android-model": (c) => [`你的 ${k("Android")} 剛剛報上了型號：${k(c.uaModel ?? "")}。`, "我只是問了一句，它就回答了，沒有任何同意視窗。"],
		"windows-11": () => ["User Agent 字串只會說你用 Windows 10。", `但瀏覽器被多問一句，就說實話了：${k("Windows 11")}。`],
		"mac-arm": () => [`你用的是 ${k("macOS")}，處理器架構是 ${k("arm")}。`, `也就是 ${k("Apple 晶片")}的 Mac。瀏覽器自己說的。`],

		// ---- 單項資訊 ----
		"tz-city": (c) => [`瀏覽器跟我說，你的時區在${k(c.city ?? "")}。`, `${c.city}今天天氣好嗎？`],
		tz: (c) => [`瀏覽器跟我說，你的時區是 ${k(c.tz)}。`, "光這一行，你的位置就縮小到一個區域了。"],
		clock: (c) => [`${period(c.hour)}。你的裝置剛剛自己說，現在是 ${k(`${pad(c.hour)}:${pad(c.minute)}`)}。`, "我沒有問。"],
		late: (c) => [`${k(`${pad(c.hour)}:${pad(c.minute)}`)}，還沒睡？`, "你的裝置連你幾點在上網都講了。"],
		"lang-zh": (c) => [`你的瀏覽器說，它習慣講 ${k(c.lang)}。`, "我連問都不用問，就知道該用哪種話跟你說。"],
		"lang-other": (c) => [`你的瀏覽器說，它習慣講 ${k(c.lang)}。`, "可是這裡都是中文。你看得懂嗎？"],
		os: (c) => [`你在用 ${k(c.os ?? "")}。`, "不用問，瀏覽器一打招呼就自己報上來了。"],
		"theme-dark": () => [`你把系統調成${k("深色模式")}。`, "連這種小習慣，網頁也看得到。"],
		"theme-light": () => [`你的系統是${k("淺色模式")}。`, "這個偏好，每個你造訪的網站都讀得到。"],
		viewport: (c) => [`你的視窗現在是 ${k(`${c.vw} × ${c.vh}`)}。`, "拉一下視窗試試，我會馬上知道。"],
		dpr: (c) => [`你的螢幕畫素比是 ${k(c.dpr)}。`, "這種不起眼的數字，會被拿來和其他資訊一起認出你。"],
		cores: (c) => [`你的裝置有 ${k(c.cores ?? 0)} 個處理器核心。`, "沒有人問你，也沒有跳出任何同意視窗。"],
		touch: (c) => [`你的裝置最多能同時偵測 ${k(c.touch)} 根手指。`, "所以，你現在是用手指在滑嗎？"],
		"referrer-none": () => ["你是直接輸入網址，或從書籤點進來的。", "沒有人帶你來，也沒留下足跡。至少這次沒有。"],
		referrer: (c) => [`你是從 ${k(c.referrerHost ?? "")} 點過來的。`, "你上一個停留的地方，我也知道。"],
		online: () => [`你現在有${k("連線")}。`, "放心，這個網站的分析全在你的裝置上完成，沒有任何東西被送出去。"],
		motion: () => [`你開啟了${k("減少動態效果")}。`, "這個網站會盡量安靜地捲動，因為你說了算。"],
	},
};
