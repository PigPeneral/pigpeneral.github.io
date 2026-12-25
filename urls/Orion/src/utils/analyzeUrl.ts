// 網址靜態分析：把輸入當成純字串拆解，只比對 datas/url 的字典。
// 這個檔案不使用 fetch、不建立任何連線，也不呼叫 new URL()（避免不合法網址直接丟例外）。
// 它也不組句子：只回報「代碼 + 參數」（見 analysisTypes.ts），句子由 locales 負責。

import type { UrlDicts } from "../datas/url/build";
import type { Level } from "../datas/url/types";
import type { AnalysisCode, AnalysisParams } from "./analysisTypes";

export type { Level };
export type PartKey = "scheme" | "userinfo" | "host" | "port" | "path" | "query" | "fragment" | "sep" | "unknown";

interface FindingBase {
	part: PartKey;
	raw: string;
	level: Level;
	decoded?: string; // 原文經過百分比編碼時，解碼後的內容
}

// 來自字典的發現：標題與說明已由字典（目前語言）提供
export interface TextFinding extends FindingBase {
	kind: "text";
	title: string;
	note: string;
}

// 分析器自己判斷出的發現：代碼 + 參數
export type CodeFinding = {
	[C in AnalysisCode]: FindingBase & { kind: "code"; code: C; params: AnalysisParams[C] };
}[AnalysisCode];

export type Finding = TextFinding | CodeFinding;

export interface Segment {
	part: PartKey;
	text: string;
}

export interface UrlAnalysis {
	segments: Segment[];
	findings: Finding[];
}

type NoParams = Record<string, never>;
type Args<C extends AnalysisCode> = NoParams extends AnalysisParams[C] ? [params?: AnalysisParams[C]] : [params: AnalysisParams[C]];

interface Add {
	code: <C extends AnalysisCode>(part: PartKey, raw: string, level: Level, code: C, ...args: Args<C>) => Finding;
	text: (part: PartKey, raw: string, level: Level, title: string, note: string) => Finding;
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

export function analyzeUrl(input: string, d: UrlDicts): UrlAnalysis | null {
	const raw = input.trim();
	if (!raw) return null;

	const segments: Segment[] = [];
	const findings: Finding[] = [];
	const add: Add = {
		code: (part, text, level, code, ...args) => {
			const f = { kind: "code", part, raw: text, level, code, params: args[0] ?? {} } as Finding;
			findings.push(f);
			return f;
		},
		text: (part, text, level, title, note) => {
			const f: Finding = { kind: "text", part, raw: text, level, title, note };
			findings.push(f);
			return f;
		},
	};
	const seg = (part: PartKey, text: string) => {
		if (text) segments.push({ part, text });
	};

	if (/\s/.test(raw)) add.code("unknown", clip(raw, 24), "guess", "spaces");
	if (raw.length > 300) add.code("unknown", clip(raw, 24), "guess", "longUrl", { length: raw.length });

	// ---- 1. 通訊協定 ----
	let rest = raw;
	let scheme: string | null = null;

	const withAuthority = rest.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):\/\//);
	if (withAuthority) {
		scheme = withAuthority[1];
		rest = rest.slice(withAuthority[0].length);
		seg("scheme", scheme);
		seg("sep", "://");
		analyzeScheme(scheme, add, d);
	} else {
		const noAuthority = rest.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
		if (noAuthority && d.NO_AUTHORITY_SCHEMES.has(noAuthority[1].toLowerCase())) {
			scheme = noAuthority[1];
			const body = rest.slice(noAuthority[0].length);
			seg("scheme", scheme);
			seg("sep", ":");
			seg("path", body);
			analyzeScheme(scheme, add, d);
			analyzeOpaque(scheme.toLowerCase(), body, add);
			return { segments, findings };
		}
		if (rest.startsWith("//")) {
			seg("sep", "//");
			rest = rest.slice(2);
			add.code("scheme", "//", "guess", "protocolRelative");
		} else {
			add.code("scheme", "", "guess", "noScheme");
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

	analyzeHost(host, add, d);
	if (port !== null) analyzePort(port, scheme, add, d);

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

	analyzePath(path, add, d);
	if (query !== null) analyzeQuery(query, add, d);
	if (fragment !== null) analyzeFragment(fragment, add);

	return { segments, findings };
}

// ---------------------------------------------------------------

function analyzeScheme(scheme: string, add: Add, d: UrlDicts) {
	const e = d.SCHEMES[scheme.toLowerCase()];
	if (e) add.text("scheme", scheme, e[2] ?? "known", e[0], e[1]);
	else add.code("scheme", scheme, "guess", "schemeUnknown", { scheme });
}

function analyzeOpaque(scheme: string, body: string, add: Add) {
	if (scheme === "mailto") add.code("path", body.split("?")[0], "known", "mailto", { address: decPath(body.split("?")[0]) });
	else if (scheme === "tel" || scheme === "sms") add.code("path", body, "known", "phoneNumber", { number: decPath(body) });
	else if (scheme === "javascript") add.code("path", clip(body), "warn", "jsCode");
	else if (scheme === "data") add.code("path", clip(body, 40), "warn", "dataUrl", { mime: body.split(/[,;]/)[0] || null });
	else add.code("path", clip(body), "plain", "opaqueOther");
}

function analyzeUserinfo(userinfo: string, add: Add) {
	if (userinfo.includes(":")) add.code("userinfo", userinfo, "warn", "userinfoPassword");
	else if (userinfo.includes(".")) add.code("userinfo", userinfo, "warn", "userinfoDomainLike");
	else add.code("userinfo", userinfo, "warn", "userinfoPlain");
}

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const ODD_IP = /^(0x[0-9a-f]+|\d+)(\.(0x[0-9a-f]+|\d+))*$/i;

function analyzeHost(hostRaw: string, add: Add, d: UrlDicts) {
	if (!hostRaw) {
		add.code("host", "", "warn", "hostEmpty");
		return;
	}
	if (hostRaw !== hostRaw.toLowerCase()) add.code("host", hostRaw, "plain", "mixedCase");
	if (hostRaw.endsWith(".")) add.code("host", ".", "guess", "trailingDot");
	const host = hostRaw.replace(/\.$/, "").toLowerCase();

	if (host.startsWith("[")) {
		if (host === "[::1]") add.code("host", host, "known", "ipv6Loopback");
		else add.code("host", host, "warn", "ipv6Other");
		return;
	}
	if (host === "localhost" || host.endsWith(".localhost")) {
		add.code("host", host, "known", "localhost");
		return;
	}

	const m = host.match(IPV4);
	if (m && m.slice(1).every((n) => Number(n) <= 255)) {
		const a = Number(m[1]);
		const b = Number(m[2]);
		if (a === 127) add.code("host", host, "known", "ipLoopback");
		else if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) add.code("host", host, "guess", "ipPrivate");
		else if (a === 169 && b === 254) add.code("host", host, "guess", "ipLinkLocal");
		else if (a === 0) add.code("host", host, "guess", "ipUnspecified");
		else add.code("host", host, "warn", "ipPublic");
		return;
	}
	if (ODD_IP.test(host)) {
		add.code("host", host, "warn", "ipOdd");
		return;
	}

	analyzeDomain(host, add, d);
}

function analyzeDomain(host: string, add: Add, d: UrlDicts) {
	const labels = host.split(".");

	if (labels.some((l) => l === "")) add.code("host", host, "warn", "emptyLabel");
	if (labels.length === 1) {
		add.code("host", host, "guess", "singleLabel");
		return;
	}
	if (/[^\x00-\x7f]/.test(host)) add.code("host", host, "warn", "nonAscii");
	const puny = labels.filter((l) => l.startsWith("xn--"));
	if (puny.length) add.code("host", puny.join("."), "warn", "punycode");

	// 找出「註冊網域」：先看共用託管平台，再看二級公共後綴
	const last2 = labels.slice(-2).join(".");
	const tld = labels[labels.length - 1];
	let registrable = last2;
	const hosting = d.HOSTING[last2];
	const second = d.SECOND_LEVEL[last2];

	const tldEntry = d.TLDS[tld];
	if (tldEntry) add.text("host", `.${tld}`, tldEntry[2] ?? "known", tldEntry[0], tldEntry[1]);
	else add.code("host", `.${tld}`, "guess", "unknownTld", { tld });

	if (hosting) {
		registrable = labels.length >= 3 ? labels.slice(-3).join(".") : host;
		add.text("host", last2, hosting[2] ?? "known", hosting[0], hosting[1]);
		if (labels.length >= 3) add.code("host", labels[labels.length - 3], "known", "hostingOwner", { owner: labels[labels.length - 3] });
	} else if (second) {
		registrable = labels.length >= 3 ? labels.slice(-3).join(".") : host;
		add.code("host", last2, "known", "secondLevel", { suffix: last2, desc: second });
	}

	if (!hosting) {
		const site = d.KNOWN_SITES[registrable];
		const nameLabel = registrable.split(".")[0];
		if (site) add.code("host", registrable, site.short ? "warn" : "known", "knownSite", { name: site.name, note: site.note, short: !!site.short });
		else add.code("host", registrable, "plain", "registrableUnknown", { label: nameLabel });
		if (!nameLabel.startsWith("xn--") && (nameLabel.match(/-/g) ?? []).length >= 3) add.code("host", nameLabel, "guess", "hyphenHeavy");
	}

	// 子網域
	const regLen = registrable.split(".").length;
	const subs = labels.slice(0, Math.max(0, labels.length - regLen));
	const unknownSubs: string[] = [];
	for (const s of subs) {
		const e = d.SUBDOMAINS[s];
		if (e) add.code("host", s, e[2] ?? "known", "subdomain", { title: e[0], note: e[1] });
		else unknownSubs.push(s);
	}
	if (unknownSubs.length) add.code("host", unknownSubs.join("."), "plain", "otherSubdomains");
	if (subs.length >= 4) add.code("host", subs.join("."), "guess", "manySubdomains");

	// 品牌名稱出現在非官方網域。託管平台本身的名稱（例如 github.io 的 github）不算
	const brandScope = hosting ? labels.slice(0, -2).join(".") : host;
	const tokens = brandScope.split(/[.-]/);
	for (const [brand, name] of d.BRANDS) {
		if (tokens.includes(brand) && d.KNOWN_SITES[registrable]?.brand !== brand) {
			add.code("host", brand, "warn", "brandMismatch", { name, registrable });
			break;
		}
	}
	const phish = tokens.filter((t) => d.PHISH_WORDS.has(t));
	if (phish.length) add.code("host", [...new Set(phish)].join(", "), "guess", "phishWords");
}

function analyzePort(port: string, scheme: string | null, add: Add, d: UrlDicts) {
	if (port === "") {
		add.code("port", "", "guess", "portEmpty");
		return;
	}
	const n = Number(port);
	if (n > 65535) {
		add.code("port", port, "warn", "portInvalid");
		return;
	}
	const def = scheme ? d.DEFAULT_PORTS[scheme.toLowerCase()] : undefined;
	const p = d.PORTS[n];
	if (def === n) add.code("port", port, "known", "portDefault", { scheme: scheme ?? "" });
	else if (p) add.text("port", port, p[2] ?? "known", p[0], p[1]);
	else add.code("port", port, "plain", "portNonStandard");
	if (scheme?.toLowerCase() === "https" && n === 80) add.code("port", port, "guess", "httpsPort80");
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX = /^[0-9a-f]{16,}$/i;
const TOKENISH = /^[A-Za-z0-9_-]{20,}$/;
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)+$/i;

function analyzePath(path: string, add: Add, d: UrlDicts) {
	if (path === "") {
		add.code("path", "", "plain", "pathNone");
		return;
	}
	if (path === "/") {
		add.code("path", "/", "plain", "pathRoot");
		return;
	}
	const parts = path.split("/").filter(Boolean);
	if (path.endsWith("/")) add.code("path", "/", "plain", "trailingSlash");

	parts.forEach((s, i) => {
		const dec = decPath(s);
		const lower = dec.toLowerCase();
		// 片段原本經過百分比編碼時，標上解碼後的內容（由語言檔決定怎麼說）
		const mark = (f: Finding) => {
			if (dec !== s) f.decoded = clip(dec);
		};
		const code = <C extends AnalysisCode>(level: Level, c: C, ...args: Args<C>) => mark(add.code("path", s, level, c, ...args));
		const text = (level: Level, title: string, note: string) => mark(add.text("path", s, level, title, note));

		if (dec.split("/").includes("..") || dec === ".") return code("warn", "traversal");
		if (/\.(\w{2,5})\.(exe|scr|bat|cmd|js|vbs|ps1|msi|jar)$/i.test(dec)) return code("warn", "doubleExt");

		const word = d.PATH_WORDS[lower];
		if (word) return text(word[2] ?? "known", word[0], word[1]);

		const ext = lower.match(/\.([a-z0-9]{1,8})$/);
		if (ext && i === parts.length - 1 && d.EXTENSIONS[ext[1]]) {
			const e = d.EXTENSIONS[ext[1]];
			return text(e[2] ?? "known", e[0], e[1]);
		}
		if (i === 0 && d.LANG_CODES.has(lower.replace("_", "-"))) return code("guess", "langCode");
		if (/^\d+$/.test(dec)) {
			if (dec.length === 4 && /^(19|20)\d\d$/.test(dec)) return code("guess", "year");
			return code("guess", "numericId");
		}
		if (UUID.test(dec)) return code("guess", "uuid");
		if (HEX.test(dec)) {
			const kind = dec.length === 32 ? "md5" : dec.length === 40 ? "sha1" : dec.length === 64 ? "sha256" : "hex";
			return code("guess", "hash", { kind });
		}
		if (TOKENISH.test(dec)) return code("guess", "token");
		if (/[^\x00-\x7f]/.test(dec)) return code("guess", "nonAsciiSegment");
		if (SLUG.test(dec)) return code("guess", "slug");
		return code("plain", "unknownSegment");
	});
}

function analyzeQuery(query: string, add: Add, d: UrlDicts) {
	if (query === "") {
		add.code("query", "", "plain", "queryEmpty");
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

		const entry = d.QUERY_KEYS[key];
		// 字典沒收錄、但以 utm_ 開頭的參數，同樣視為已辨識的追蹤參數
		let level: Level = entry ? (entry[2] ?? "known") : key.startsWith("utm_") ? "known" : "plain";
		const nested = /^[a-z][a-z0-9+.-]*:\/\//i.test(v) || /^\/\//.test(v);
		const jwt = /^eyJ[\w-]+\.[\w-]+\.[\w-]*$/.test(v);
		if (nested && (level === "plain" || level === "known")) level = "guess";
		if (jwt) level = "warn";

		add.code("query", clip(p, 80), level, "queryParam", {
			key: k,
			entry: entry ? { title: entry[0], note: entry[1] } : null,
			utmPrefix: !entry && key.startsWith("utm_"),
			noValue: vRaw === null,
			nested,
			jwt,
			decodedValue: vRaw !== null && v !== vRaw ? clip(v) : null,
		});
	});

	if (pairs.length > 40) add.code("query", "", "guess", "queryTruncated", { count: pairs.length });
	for (const [key, count] of seen) {
		if (count > 1) add.code("query", key, "guess", "duplicateKey", { key, count });
	}
}

function analyzeFragment(f: string, add: Add) {
	if (f === "") add.code("fragment", "", "plain", "fragEmpty");
	else if (/^(access_token|id_token|token|code|state)=/i.test(f)) add.code("fragment", clip(f, 40), "warn", "fragToken");
	else if (f.startsWith(":~:text=")) add.code("fragment", clip(f, 40), "known", "fragTextDirective");
	else if (/^!?\//.test(f)) add.code("fragment", clip(f, 40), "guess", "fragHashRoute");
	else if (f.includes("=")) add.code("fragment", clip(f, 40), "guess", "fragKeyValue");
	else add.code("fragment", clip(f, 40), "known", "fragAnchor", { id: decPath(f) });
}
