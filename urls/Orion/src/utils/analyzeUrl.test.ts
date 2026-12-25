import { describe, expect, it } from "vitest";
import { analyzeUrl } from "./analyzeUrl";
import type { Finding } from "./analyzeUrl";
import type { AnalysisCode } from "./analysisTypes";
import { resolveFinding } from "./resolveFinding";
import { buildUrlDicts } from "../datas/url/build";
import { zhTW } from "../locales/zh-TW";

// 表格式測試：輸入網址 → 預期出現的發現。
// 斷言的是「代碼」而不是中文句子，所以改措辭、換語言都不會讓測試壞掉。
// 字典擴充時，每次踩到誤報或漏報，就在這裡加一列，之後就不會再退步。

const dicts = buildUrlDicts(zhTW.url);
const run = (u: string) => analyzeUrl(u, dicts)!.findings;
const hasCode = (f: Finding[], code: AnalysisCode) => f.some((x) => x.kind === "code" && x.code === code);
const hasText = (f: Finding[], title: string) => f.some((x) => x.kind === "text" && x.title === title);

describe("analyzeUrl", () => {
	it("空字串回傳 null", () => {
		expect(analyzeUrl("   ", dicts)).toBeNull();
	});

	it("一般搜尋連結：辨識 Google、追蹤參數與片段", () => {
		const f = run("https://www.google.com/search?q=orion&utm_source=newsletter&fbclid=abc#top");
		expect(f.some((x) => x.kind === "code" && x.code === "knownSite" && x.params.name === "Google" && x.level === "known")).toBe(true);
		expect(f.some((x) => x.kind === "code" && x.code === "queryParam" && x.params.key === "fbclid")).toBe(true);
		expect(hasCode(f, "fragAnchor")).toBe(true);
	});

	it("可疑登入連結：@ 偽裝、私有 IP、轉址與權杖都要標為留意", () => {
		const f = run("http://paypal-login.verify-account.xyz@192.168.0.1:8080/signin?redirect=https%3A%2F%2Fexample.org&token=abc");
		expect(f.some((x) => x.part === "userinfo" && x.level === "warn")).toBe(true);
		expect(hasCode(f, "ipPrivate")).toBe(true);
		expect(f.filter((x) => x.part === "query" && x.level === "warn").length).toBe(2);
		expect(f.some((x) => x.part === "scheme" && x.level === "warn")).toBe(true);
	});

	it("github.io 不該被當成品牌冒用（曾經的誤報）", () => {
		const f = run("https://username.github.io/orion/");
		expect(hasText(f, "GitHub Pages")).toBe(true);
		expect(hasCode(f, "brandMismatch")).toBe(false);
	});

	it("punycode 不該被判成「連字號很多」（曾經的誤報）", () => {
		const f = run("https://xn--pple-43d.com/");
		expect(hasCode(f, "punycode")).toBe(true);
		expect(hasCode(f, "hyphenHeavy")).toBe(false);
	});

	it("品牌名出現在非官方網域要標為留意", () => {
		const f = run("https://login.paypal.evil.zip/a");
		expect(f.some((x) => x.kind === "code" && x.code === "brandMismatch" && x.params.name === "PayPal" && x.level === "warn")).toBe(true);
	});

	it("短網址標為留意", () => {
		const f = run("https://reurl.cc/abc123");
		expect(f.some((x) => x.kind === "code" && x.code === "knownSite" && x.params.short && x.level === "warn")).toBe(true);
	});

	it("雙重副檔名、javascript 偽協定", () => {
		expect(hasCode(run("example.com/report.pdf.exe"), "doubleExt")).toBe(true);
		expect(run("javascript:alert(1)").some((x) => x.part === "scheme" && x.level === "warn")).toBe(true);
	});

	it("二級公共後綴：com.tw 的註冊網域是前一段", () => {
		const f = run("https://www.momoshop.com.tw/");
		expect(f.some((x) => x.kind === "code" && x.code === "knownSite" && x.params.name.includes("momo"))).toBe(true);
	});

	it("路徑經過百分比編碼時，說明會附上解碼後的內容", () => {
		const f = run("https://example.com/%E4%B8%AD%E6%96%87");
		const seg = f.find((x) => x.part === "path" && x.decoded);
		expect(seg?.decoded).toBe("中文");
		expect(resolveFinding(seg!, zhTW.analysis).note).toContain("中文");
	});
});
