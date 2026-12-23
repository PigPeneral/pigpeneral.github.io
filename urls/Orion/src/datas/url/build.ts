// 把「語言無關的資料」與「某個語言的文字」合併成分析器要用的字典。
// 新增字典條目時：先在 datas/url/*.ts 加鍵，編譯器會要求每個語言檔補上對應文字。

import type { UrlTexts, Entry } from "../../locales/types";
import type { Dict, Level } from "./types";
import { SCHEMES, NO_AUTHORITY_SCHEMES, DEFAULT_PORTS } from "./schemes";
import { PORTS } from "./ports";
import { TLDS } from "./tlds";
import { HOSTING } from "./hosting";
import { KNOWN_SITES } from "./sites";
import { SUBDOMAINS } from "./subdomains";
import { PATH_WORDS } from "./paths";
import { EXTENSIONS } from "./extensions";
import { QUERY_KEYS } from "./queryKeys";
import { PHISH_WORDS, LANG_CODES } from "./misc";

export interface Site {
	name: string;
	note: string;
	brand?: string;
	short?: boolean;
}

export interface UrlDicts {
	SCHEMES: Dict;
	NO_AUTHORITY_SCHEMES: Set<string>;
	DEFAULT_PORTS: Record<string, number>;
	PORTS: Dict;
	TLDS: Dict;
	SECOND_LEVEL: Record<string, string>;
	HOSTING: Dict;
	KNOWN_SITES: Record<string, Site>;
	BRANDS: Map<string, string>; // 品牌代號 → 顯示名稱
	SUBDOMAINS: Dict;
	PHISH_WORDS: Set<string>;
	PATH_WORDS: Dict;
	EXTENSIONS: Dict;
	QUERY_KEYS: Dict;
	LANG_CODES: Set<string>;
}

function merge(data: Record<string | number, { level?: Level }>, text: Record<string | number, Entry>): Dict {
	const out: Dict = {};
	for (const k of Object.keys(data)) {
		const e = text[k];
		out[k] = [e.title, e.note, data[k].level];
	}
	return out;
}

const cache = new WeakMap<UrlTexts, UrlDicts>();

export function buildUrlDicts(t: UrlTexts): UrlDicts {
	const hit = cache.get(t);
	if (hit) return hit;

	const sites: Record<string, Site> = {};
	const brands = new Map<string, string>();
	for (const [k, v] of Object.entries(KNOWN_SITES) as [keyof typeof KNOWN_SITES, { brand?: string; short?: boolean }][]) {
		const e = t.sites[k];
		sites[k] = { name: e.title, note: e.note, brand: v.brand, short: v.short };
		if (v.brand && !brands.has(v.brand)) brands.set(v.brand, e.title);
	}

	const built: UrlDicts = {
		SCHEMES: merge(SCHEMES, t.schemes),
		NO_AUTHORITY_SCHEMES: new Set(NO_AUTHORITY_SCHEMES),
		DEFAULT_PORTS,
		PORTS: merge(PORTS, t.ports),
		TLDS: merge(TLDS, t.tlds),
		SECOND_LEVEL: t.secondLevel,
		HOSTING: merge(HOSTING, t.hosting),
		KNOWN_SITES: sites,
		BRANDS: brands,
		SUBDOMAINS: merge(SUBDOMAINS, t.subdomains),
		PHISH_WORDS: new Set(PHISH_WORDS),
		PATH_WORDS: merge(PATH_WORDS, t.paths),
		EXTENSIONS: merge(EXTENSIONS, t.extensions),
		QUERY_KEYS: merge(QUERY_KEYS, t.queryKeys),
		LANG_CODES: new Set(LANG_CODES),
	};
	cache.set(t, built);
	return built;
}
