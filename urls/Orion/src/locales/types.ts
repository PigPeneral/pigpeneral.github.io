// 所有「會顯示給使用者看的文字」的型別，是各語言檔案的單一規格。
// 新增一個語言時，照著這個型別填；少填的欄位，編譯器會逐一列出來。

import type { BrowserId, NavCategory } from "../datas/browser";
import type { GreetingCtx, GreetingId } from "../datas/greetings";
import type { SchemeKey } from "../datas/url/schemes";
import type { PortKey } from "../datas/url/ports";
import type { TldKey, SecondLevelKey } from "../datas/url/tlds";
import type { HostingKey } from "../datas/url/hosting";
import type { SiteKey } from "../datas/url/sites";
import type { SubdomainKey } from "../datas/url/subdomains";
import type { PathWordKey } from "../datas/url/paths";
import type { ExtensionKey } from "../datas/url/extensions";
import type { QueryKey } from "../datas/url/queryKeys";
import type { Level } from "../datas/url/types";
import type { PartKey } from "../utils/analyzeUrl";
import type { AnalysisTexts } from "../utils/analysisTypes";

export interface Entry {
	title: string;
	note: string;
}

export interface InfoText {
	summary: string;
	detail?: string;
}

export type SampleId = "search" | "suspicious" | "githubPages" | "shortener";

export interface UiTexts {
	documentTitle: { home: string; url: string };
	header: { brandLabel: string; navLabel: string; home: string; url: string };
	hero: { caption: string; sourcePrefix: string; reroll: string; hint: string };
	sectionNavLabel: string;
	sections: { top: string; now: string; fingerprint: string };
	categories: Record<NavCategory, string>;
	values: { notSupported: string; directVisit: string };
	home: {
		nowTitle: string;
		nowLead: string;
		basicTitle: string;
		basicSubtitle: string;
		fingerprintTitle: string;
		fingerprintLead: string;
		advancedTitle: string;
		advancedSubtitle: string;
		scopeNote: string; // 「只讀瀏覽器交給任何網頁的東西，沒有後端」的說明
	};
	urlPage: { title: string; lead: string };
	analyzer: {
		inputLabel: string;
		placeholder: string;
		viewLabel: string;
		samplesLabel: string;
		samples: Record<SampleId, string>;
		empty: string;
		summary: (total: number, counts: Record<Level, number>) => string; // 可用 {{ }} 標出強調
		parts: Record<PartKey, string>;
		levels: Record<Level, string>;
		fine: string;
	};
}

export interface BrowserTexts {
	titles: Record<BrowserId, string>;
	infos: Record<BrowserId, InfoText>;
}

export interface GreetingTexts {
	cities: Record<string, string>; // 時區 ID → 城市名稱
	// 缺項代表這個語言不使用那一句（有些句子本來就不該跨語言）
	lines: Partial<Record<GreetingId, (c: GreetingCtx) => string[]>>;
}

export interface UrlTexts {
	schemes: Record<SchemeKey, Entry>;
	ports: Record<PortKey, Entry>;
	tlds: Record<TldKey, Entry>;
	secondLevel: Record<SecondLevelKey, string>;
	hosting: Record<HostingKey, Entry>;
	sites: Record<SiteKey, Entry>;
	subdomains: Record<SubdomainKey, Entry>;
	paths: Record<PathWordKey, Entry>;
	extensions: Record<ExtensionKey, Entry>;
	queryKeys: Record<QueryKey, Entry>;
}

export interface Texts {
	ui: UiTexts;
	browser: BrowserTexts;
	greetings: GreetingTexts;
	url: UrlTexts;
	analysis: AnalysisTexts;
}
