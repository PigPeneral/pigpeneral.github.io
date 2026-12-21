// 網址靜態分析：把輸入當成純字串拆解，只比對 datas/urlDict.ts 的字典。
// 這個檔案不使用 fetch、不建立任何連線，也不呼叫 new URL()（避免不合法網址直接丟例外）。

import {
	SCHEMES, NO_AUTHORITY_SCHEMES, DEFAULT_PORTS, PORTS, TLDS, SECOND_LEVEL, HOSTING,
	KNOWN_SITES, SUBDOMAINS, PHISH_WORDS, PATH_WORDS, EXTENSIONS, QUERY_KEYS, LANG_CODES,
} from "../datas/urlDict";
import type { Level } from "../datas/urlDict";

export type { Level };
export type PartKey = "scheme" | "userinfo" | "host" | "port" | "path" | "query" | "fragment" | "sep" | "unknown";

export interface Finding {
	part: PartKey;
	raw: string;
	title: string;
	note: string;
	level: Level;
}

export interface Segment {
	part: PartKey;
	text: string;
}

export interface UrlAnalysis {
	segments: Segment[];
	findings: Finding[];
}

type Add = (part: PartKey, raw: string, title: string, note: string, level?: Level) => void;

const BRANDS = new Map<string, string>();
for (const site of Object.values(KNOWN_SITES)) {
	if (site.brand) BRANDS.set(site.brand, site.name);
}

const decPath = (s: string) => {
	try {
		return decodeURIComponent(s);
	} catch {
		return s;
	}
};
const decQuery = (s: string) => decPath(s.replace(/\+/g, " "));
const clip = (s: string, n = 60) => (s.length > n ? `${s.slice(0, n)}…` : s);

export function analyzeUrl(input: string): UrlAnalysis | null {
	const raw = input.trim();
	if (!raw) return null;

	const segments: Segment[] = [];
	const findings: Finding[] = [];
	const add: Add = (part, text, title, note, level = "known") => {
		findings.push({ part, raw: text, title, note, level });
	};
	const seg = (part: PartKey, text: string) => {
		if (text) segments.push({ part, text });
	};

	if (/\s/.test(raw)) {
		add("unknown", clip(raw, 24), "含有空白字元", "合法的網址不會直接包含空白，空白應該被編碼成 %20。複製時多帶了空白或換行很常見，以下仍照字面分析。", "guess");
	}
	if (raw.length > 300) {
		add("unknown", clip(raw, 24), "網址非常長", `共 ${raw.length} 個字元。過長的網址常見於夾帶大量追蹤參數、巢狀轉址或編碼過的內容。`, "guess");
	}

	// ---- 1. 通訊協定 ----
	let rest = raw;
	let scheme: string | null = null;

	const withAuthority = rest.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//);
	if (withAuthority) {
		scheme = withAuthority[1];
		rest = rest.slice(withAuthority[0].length);
		seg("scheme", scheme);
		seg("sep", "://");
		analyzeScheme(scheme, add);
	} else {
		const noAuthority = rest.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
		if (noAuthority && NO_AUTHORITY_SCHEMES.has(noAuthority[1].toLowerCase())) {
			scheme = noAuthority[1];
			const body = rest.slice(noAuthority[0].length);
			seg("scheme", scheme);
			seg("sep", ":");
			seg("path", body);
			analyzeScheme(scheme, add);
			analyzeOpaque(scheme.toLowerCase(), body, add);
			return { segments, findings };
		}
		if (rest.startsWith("//")) {
			seg("sep", "//");
			rest = rest.slice(2);
			add("scheme", "//", "省略通訊協定的網址", "開頭只有 //，瀏覽器會沿用目前頁面的協定（http 或 https）。", "guess");
		} else {
			add("scheme", "", "沒有寫通訊協定", "開頭沒有 http:// 或 https://。瀏覽器網址列會自動補上，但在別的地方它可能被當成相對路徑。以下推測最前面是主機名稱。", "guess");
		}
	}

	// ---- 2. 切出 authority 與後半段 ----
	const end = rest.search(/[/?#]/);
	const authority = end === -1 ? rest : rest.slice(0, end);
	const tail = end === -1 ? "" : rest.slice(end);

	let hostport = authority;
	const at = authority.lastIndexOf("@");
	if (at !== -1) {
		const userinfo = authority.slice(0, at);
		hostport = authority.slice(at + 1);
		seg("userinfo", userinfo);
		seg("sep", "@");
		analyzeUserinfo(userinfo, add);
	}

	let host = hostport;
	let port: string | null = null;
	const pm = hostport.startsWith("[")
		? hostport.match(/^(\[[^\]]*\])(?::(\d*))?$/)
		: hostport.match(/^([^:]*):(\d*)$/);
	if (pm) {
		host = pm[1];
		port = pm[2] ?? null;
	}
	seg("host", host);
	if (port !== null) {
		seg("sep", ":");
		seg("port", port);
	}

	analyzeHost(host, add);
	if (port !== null) analyzePort(port, scheme, add);

	// ---- 3. 路徑／查詢／片段 ----
	const hashIdx = tail.indexOf("#");
	const beforeHash = hashIdx === -1 ? tail : tail.slice(0, hashIdx);
	const fragment = hashIdx === -1 ? null : tail.slice(hashIdx + 1);
	const qIdx = beforeHash.indexOf("?");
	const path = qIdx === -1 ? beforeHash : beforeHash.slice(0, qIdx);
	const query = qIdx === -1 ? null : beforeHash.slice(qIdx + 1);

	seg("path", path);
	if (query !== null) {
		seg("sep", "?");
		seg("query", query);
	}
	if (fragment !== null) {
		seg("sep", "#");
		seg("fragment", fragment);
	}

	analyzePath(path, add);
	if (query !== null) analyzeQuery(query, add);
	if (fragment !== null) analyzeFragment(fragment, add);

	return { segments, findings };
}

// ---------------------------------------------------------------

function analyzeScheme(scheme: string, add: Add) {
	const e = SCHEMES[scheme.toLowerCase()];
	if (e) {
		add("scheme", scheme, e[0], e[1], e[2] ?? "known");
	} else {
		add("scheme", scheme, "不常見的通訊協定", `「${scheme}」不在字典中，可能是某個應用程式自訂的協定（例如 steam://、zoommtg://），點下去會交給對應的程式處理。`, "guess");
	}
}

function analyzeOpaque(scheme: string, body: string, add: Add) {
	if (scheme === "mailto") {
		const addr = body.split("?")[0];
		add("path", addr, "收件地址", `點下去會寫信給「${decPath(addr)}」。問號後面若有 subject、body，會預先填好主旨與內文。`, "known");
	} else if (scheme === "tel" || scheme === "sms") {
		add("path", body, "電話號碼", `號碼是「${decPath(body)}」。`, "known");
	} else if (scheme === "javascript") {
		add("path", clip(body), "要執行的程式碼", "這段文字會被當成 JavaScript 執行。除非你知道它在做什麼（例如自己建立的書籤小工具），否則不要點。", "warn");
	} else if (scheme === "data") {
		const mime = body.split(/[,;]/)[0] || "（未標示）";
		add("path", clip(body, 40), "內嵌資料", `內容類型為「${mime}」。資料直接寫在網址裡，沒有指向任何伺服器；如果是 text/html，等於一整個網頁都藏在網址中。`, "warn");
	} else {
		add("path", clip(body), "協定後的內容", "此協定的內容不是一般的主機與路徑格式。", "plain");
	}
}

function analyzeUserinfo(userinfo: string, add: Add) {
	if (userinfo.includes(":")) {
		add("userinfo", userinfo, "帳號與密碼寫在網址裡", "「帳號:密碼@」是古老的寫法，密碼會以明文留在瀏覽紀錄與日誌中。真正要連去的主機是 @ 之後的部分。", "warn");
	} else if (userinfo.includes(".")) {
		add("userinfo", userinfo, "@ 前面看起來像網域", "@ 前面的內容是帳號資訊，瀏覽器真正連去的是 @ 後面的主機。把熟悉的網域寫在 @ 前面，是常見的偽裝手法。", "warn");
	} else {
		add("userinfo", userinfo, "帳號資訊", "@ 前面是登入用的帳號資訊，真正要連去的主機在 @ 之後。這種寫法現在很少見。", "warn");
	}
}

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const ODD_IP = /^(0x[0-9a-f]+|\d+)(\.(0x[0-9a-f]+|\d+))*$/i;

function analyzeHost(hostRaw: string, add: Add) {
	if (!hostRaw) {
		add("host", "", "沒有主機名稱", "主機位置是空的，瀏覽器無法判斷要連去哪裡。", "warn");
		return;
	}
	if (hostRaw !== hostRaw.toLowerCase()) {
		add("host", hostRaw, "大小寫混用", "網域名稱不分大小寫，ExAmple.COM 與 example.com 是同一個地方。", "plain");
	}
	if (hostRaw.endsWith(".")) {
		add("host", ".", "結尾多了一個點", "這是完整網域（FQDN）的寫法，仍然有效。", "guess");
	}
	const host = hostRaw.replace(/\.$/, "").toLowerCase();

	if (host.startsWith("[")) {
		if (host === "[::1]") add("host", host, "IPv6 本機位址", "等同於 localhost，指向你自己的電腦。");
		else add("host", host, "IPv6 位址", "直接用 IPv6 位址連線，而不是網域名稱。正規服務對外很少這樣寫。", "warn");
		return;
	}
	if (host === "localhost" || host.endsWith(".localhost")) {
		add("host", host, "本機（localhost）", "指向你自己的電腦，不會連到網際網路。常見於開發測試。");
		return;
	}

	const m = host.match(IPV4);
	if (m && m.slice(1).every((n) => Number(n) <= 255)) {
		const a = Number(m[1]);
		const b = Number(m[2]);
		if (a === 127) add("host", host, "本機位址（loopback）", "127.x.x.x 都指向你自己的電腦。");
		else if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168))
			add("host", host, "私有網路位址", "這類位址只在區域網路（家裡、公司內網）有效，外面的人連不到。如果是別人傳給你的，這個連結對你多半打不開。", "guess");
		else if (a === 169 && b === 254) add("host", host, "自動配置位址", "169.254.x.x 是裝置拿不到正常 IP 時自行配置的位址。", "guess");
		else if (a === 0) add("host", host, "未指定位址", "0.0.0.0 表示「所有位址」，不是一個可連線的目的地。", "guess");
		else add("host", host, "直接使用 IP 位址", "正規服務對外通常使用網域名稱。以 IP 直連常見於測試伺服器，也常見於釣魚與惡意連結。這只是統計特徵，不代表一定有問題。", "warn");
		return;
	}
	if (ODD_IP.test(host)) {
		add("host", host, "非標準的 IP 寫法", "看起來是把 IP 位址寫成十進位整數、十六進位或不完整的格式。瀏覽器多半仍能解析，但正常網站不會這樣寫，常用來躲避肉眼檢查。", "warn");
		return;
	}

	analyzeDomain(host, add);
}

function analyzeDomain(host: string, add: Add) {
	const labels = host.split(".");

	if (labels.some((l) => l === "")) {
		add("host", host, "出現連續的點或空白標籤", "網域名稱中不應該有空的區段，這個網址格式可能有誤。", "warn");
	}
	if (labels.length === 1) {
		add("host", host, "單一標籤主機名稱", "名稱裡沒有點，通常是內網主機（如 nas、router）或只是打字不完整。", "guess");
		return;
	}
	if (/[^\x00-\x7f]/.test(host)) {
		add("host", host, "含有非 ASCII 字元", "網域直接使用了中文或其他文字。要小心有些字母外觀和英文字母幾乎一樣（例如西里爾字母的 а），可以拿來偽造知名網站。", "warn");
	}
	const puny = labels.filter((l) => l.startsWith("xn--"));
	if (puny.length) {
		add("host", puny.join("."), "Punycode 編碼的網域", "xn-- 開頭代表這一段原本含有非英文字元。外觀像知名網站的網域，可能是用形狀相近的字母拼成，需要特別確認。", "warn");
	}

	// 找出「註冊網域」：先看共用託管平台，再看二級公共後綴
	const last2 = labels.slice(-2).join(".");
	const tld = labels[labels.length - 1];
	let registrable = last2;
	const hosting = HOSTING[last2];
	const second = SECOND_LEVEL[last2];

	const tldEntry = TLDS[tld];
	if (tldEntry) add("host", `.${tld}`, tldEntry[0], tldEntry[1], tldEntry[2] ?? "known");
	else add("host", `.${tld}`, "不在字典中的頂級網域", `「.${tld}」沒有收錄在字典裡，可能是較新或較冷門的網域後綴。`, "guess");

	if (hosting) {
		registrable = labels.length >= 3 ? labels.slice(-3).join(".") : host;
		add("host", last2, hosting[0], hosting[1], hosting[2] ?? "known");
		if (labels.length >= 3) {
			add("host", labels[labels.length - 3], "子網域是使用者自取的名稱", `在這種平台上，「${labels[labels.length - 3]}」是使用者自己選的名稱，任何人都能註冊，不能代表平台本身。`, "known");
		}
	} else if (second) {
		registrable = labels.length >= 3 ? labels.slice(-3).join(".") : host;
		add("host", last2, `.${last2}`, `${second}。「${last2}」整段是公共後綴，真正的註冊名稱在它左邊。`, "known");
	}

	if (!hosting) {
		const site = KNOWN_SITES[registrable];
		const nameLabel = registrable.split(".")[0];
		if (site) {
			add("host", registrable, `已辨識：${site.name}`, site.short ? `${site.note}短網址會把真正的目的地藏起來，點開前無法得知會去哪裡。` : site.note, site.short ? "warn" : "known");
		} else {
			add("host", registrable, "主要網域（註冊名稱）", `「${nameLabel}」是這個網址實際註冊的名稱，字典中沒有它的紀錄，無法判斷是什麼網站。`, "plain");
		}
		if (!nameLabel.startsWith("xn--") && (nameLabel.match(/-/g) ?? []).length >= 3) {
			add("host", nameLabel, "名稱中連字號很多", "網域名稱裡用很多連字號串接字詞，是拼湊式假網址常見的特徵。", "guess");
		}
	}

	// 子網域
	const regLen = registrable.split(".").length;
	const subs = labels.slice(0, Math.max(0, labels.length - regLen));
	const unknownSubs: string[] = [];
	for (const s of subs) {
		const e = SUBDOMAINS[s];
		if (e) add("host", s, `子網域：${e[0]}`, e[1], e[2] ?? "known");
		else unknownSubs.push(s);
	}
	if (unknownSubs.length) {
		add("host", unknownSubs.join("."), "其他子網域", "字典中沒有這些名稱，通常是網站自己切分的服務或區域。", "plain");
	}
	if (subs.length >= 4) {
		add("host", subs.join("."), "子網域層數很多", "層層疊疊的子網域會把真正的註冊網域擠到最後面，讓人誤以為前面出現的名字才是網站本身。", "guess");
	}

	// 品牌名稱出現在非官方網域
	// 託管平台本身的名稱（例如 github.io 的 github）不算品牌冒用
	const brandScope = hosting ? labels.slice(0, -2).join(".") : host;
	const tokens = brandScope.split(/[.-]/);
	for (const [brand, name] of BRANDS) {
		if (tokens.includes(brand) && KNOWN_SITES[registrable]?.brand !== brand) {
			add("host", brand, `網址中出現「${name}」，但網域不是官方的`, `網域真正的註冊名稱是「${registrable}」。品牌名稱出現在子網域或其他位置，是假冒網站常見的手法；也可能只是剛好同名。請以註冊網域為準。`, "warn");
			break;
		}
	}
	const phish = tokens.filter((t) => PHISH_WORDS.has(t));
	if (phish.length) {
		add("host", [...new Set(phish)].join(", "), "含有常見於釣魚網址的字眼", "這些字在釣魚網址中出現頻率偏高，只是統計上的特徵，正常網站也會用。", "guess");
	}
}

function analyzePort(port: string, scheme: string | null, add: Add) {
	if (port === "") {
		add("port", "", "埠號是空的", "冒號後面沒有數字，瀏覽器會改用預設埠。", "guess");
		return;
	}
	const n = Number(port);
	if (n > 65535) {
		add("port", port, "無效的埠號", "埠號最大只到 65535。", "warn");
		return;
	}
	const def = scheme ? DEFAULT_PORTS[scheme.toLowerCase()] : undefined;
	const p = PORTS[n];
	if (def === n) {
		add("port", port, "預設埠", `這是 ${scheme} 的預設埠，通常會省略不寫。`, "known");
	} else if (p) {
		add("port", port, p[0], p[1], p[2] ?? "known");
	} else {
		add("port", port, "非標準埠", "不是常見服務的埠號，可能是開發中的伺服器、管理介面或自架服務。", "plain");
	}
	if (scheme?.toLowerCase() === "https" && n === 80) {
		add("port", port, "https 搭配 80 埠", "80 是未加密 HTTP 的預設埠，與 https 搭配很少見，可能是設定錯誤。", "guess");
	}
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX = /^[0-9a-f]{16,}$/i;
const TOKENISH = /^[A-Za-z0-9_-]{20,}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)+$/i;

function analyzePath(path: string, add: Add) {
	if (path === "") {
		add("path", "", "沒有路徑", "省略路徑時，瀏覽器會當作根目錄 /，也就是網站首頁。", "plain");
		return;
	}
	if (path === "/") {
		add("path", "/", "根目錄", "網站首頁。", "plain");
		return;
	}
	const parts = path.split("/").filter(Boolean);
	if (path.endsWith("/")) {
		add("path", "/", "結尾斜線", "結尾的 / 通常表示這是一個資料夾（或目錄頁）。", "plain");
	}
	parts.forEach((s, i) => {
		const d = decPath(s);
		const lower = d.toLowerCase();
		const encoded = d !== s ? ` 原始寫法經過百分比編碼，解碼後是「${clip(d)}」。` : "";
		const out = (title: string, note: string, level: Level = "known") => add("path", s, title, note + encoded, level);

		if (d.split("/").includes("..") || d === ".") {
			out("路徑回溯", "「..」代表上一層資料夾，出現在網址中可能是想讀取不該公開的檔案（路徑穿越攻擊）。", "warn");
			return;
		}
		if (/\.(\w{2,5})\.(exe|scr|bat|cmd|js|vbs|ps1|msi|jar)$/i.test(d)) {
			out("雙重副檔名", "檔名用無害的副檔名（如 .pdf）當幌子，實際結尾卻是可執行檔，是常見的偽裝手法。", "warn");
			return;
		}
		const word = PATH_WORDS[lower];
		if (word) {
			out(word[0], word[1], word[2] ?? "known");
			return;
		}
		const ext = lower.match(/\.([a-z0-9]{1,8})$/);
		if (ext && i === parts.length - 1 && EXTENSIONS[ext[1]]) {
			const e = EXTENSIONS[ext[1]];
			out(e[0], e[1], e[2] ?? "known");
			return;
		}
		if (i === 0 && LANG_CODES.has(lower.replace("_", "-"))) {
			out("語言代碼", "第一層是語言代碼，代表這是多語系網站，換掉它通常就能切換語言。", "guess");
			return;
		}
		if (/^\d+$/.test(d)) {
			if (d.length === 4 && /^(19|20)\d\d$/.test(d)) out("可能是年份", "四位數字且落在 1900–2099，常見於依日期整理的文章路徑。", "guess");
			else out("數字識別碼", "純數字，通常是文章、商品或使用者的 ID，也可能是頁碼。", "guess");
			return;
		}
		if (UUID.test(d)) {
			out("UUID", "標準格式的隨機識別碼，常用來代表單一資料、檔案或分享連結。", "guess");
			return;
		}
		if (HEX.test(d)) {
			const kind = d.length === 32 ? "長度與 MD5 雜湊相同" : d.length === 40 ? "長度與 SHA-1 雜湊相同" : d.length === 64 ? "長度與 SHA-256 雜湊相同" : "是一長串十六進位字元";
			out("雜湊或識別碼", `${kind}，常見於檔案雜湊或隨機 ID。`, "guess");
			return;
		}
		if (TOKENISH.test(d)) {
			out("隨機長字串", "看起來像識別碼、檔案 ID 或權杖。如果是「知道連結就能存取」的分享連結，把它轉貼出去就等於把權限一起交出去。", "guess");
			return;
		}
		if (/[^\x00-\x7f]/.test(d)) {
			out("非 ASCII 的路徑片段", "路徑裡含中文或其他文字，網址傳輸時會被編碼成 %XX 的形式。", "guess");
			return;
		}
		if (SLUG.test(d)) {
			out("文章代稱（slug）", "用連字號串起來的英文字，通常是文章或頁面標題轉成的網址寫法。", "guess");
			return;
		}
		out("字典中沒有紀錄", "可能是網站自訂的路徑、資料夾或名稱。", "plain");
	});
}

function analyzeQuery(query: string, add: Add) {
	if (query === "") {
		add("query", "", "空的查詢字串", "問號後面沒有任何參數。", "plain");
		return;
	}
	const pairs = query.split("&").filter(Boolean);
	const seen = new Map<string, number>();

	pairs.slice(0, 40).forEach((p) => {
		const eq = p.indexOf("=");
		const k = decQuery(eq === -1 ? p : p.slice(0, eq));
		const vRaw = eq === -1 ? null : p.slice(eq + 1);
		const v = vRaw === null ? "" : decQuery(vRaw);
		const key = k.toLowerCase();
		seen.set(key, (seen.get(key) ?? 0) + 1);

		const entry = QUERY_KEYS[key] ?? (key.startsWith("utm_") ? (["UTM 行銷追蹤參數", "行銷追蹤參數，對頁面內容沒有影響。"] as [string, string]) : undefined);
		let title = "一般參數";
		let note = "字典中沒有這個參數名稱，通常是網站自訂的設定。";
		let level: Level = "plain";
		if (entry) {
			title = entry[0];
			note = entry[1];
			level = entry[2] ?? "known";
		} else if (vRaw === null) {
			title = "沒有值的參數";
			note = "只有名稱、沒有等號與值，常被當成開關使用。";
		}

		if (/^[a-z][a-z0-9+.-]*:\/\//i.test(v) || /^\/\//.test(v)) {
			note += " 值本身是另一個網址，這是巢狀網址，實際會去的地方要看它。";
			if (level === "plain" || level === "known") level = "guess";
		}
		if (/^eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(v)) {
			note += " 值的格式是 JWT（JSON Web Token），通常代表登入身分，不應該被分享。";
			level = "warn";
		}
		if (vRaw !== null && v !== vRaw) note += ` 解碼後的值：「${clip(v)}」。`;

		add("query", clip(p, 80), `${k}：${title}`, note, level);
	});

	if (pairs.length > 40) add("query", "", "參數數量很多", `共 ${pairs.length} 個參數，只列出前 40 個。`, "guess");
	for (const [k, n] of seen) {
		if (n > 1) add("query", k, "重複的參數名稱", `「${k}」出現了 ${n} 次。有些伺服器取第一個、有些取最後一個，這種差異有時會被用來繞過檢查。`, "guess");
	}
}

function analyzeFragment(f: string, add: Add) {
	if (f === "") {
		add("fragment", "", "空的片段", "只有一個 #，後面沒有內容。", "plain");
	} else if (/^(access_token|id_token|token|code|state)=/i.test(f)) {
		add("fragment", clip(f, 40), "片段中帶有權杖或授權碼", "OAuth 的隱含流程會把權杖放在 # 後面。它不會被送到伺服器，但頁面上的腳本讀得到，也會留在瀏覽紀錄中，不要把這串連結貼給別人。", "warn");
	} else if (f.startsWith(":~:text=")) {
		add("fragment", clip(f, 40), "文字片段（Text Fragment）", "瀏覽器會捲動到並標示頁面上符合的文字。常見於搜尋結果與分享選取內容的連結。");
	} else if (/^!?\//.test(f)) {
		add("fragment", clip(f, 40), "雜湊路由", "看起來像單頁應用程式（SPA）用 # 做的前端路由，同一個 HTML 檔，由 JavaScript 依 # 後面的內容切換畫面。", "guess");
	} else if (f.includes("=")) {
		add("fragment", clip(f, 40), "鍵值型片段", "# 後面像是 key=value 的格式，通常是前端程式自己約定的狀態。", "guess");
	} else {
		add("fragment", clip(f, 40), "頁內錨點", `指向頁面中 id 為「${decPath(f)}」的位置。片段不會被送到伺服器，只由瀏覽器用來捲動，頁面上的 JavaScript 則可以讀到它。`);
	}
}