import { describe, expect, it } from "vitest";
import { analyzeUrl } from "./analyzeUrl";
import { buildUrlDicts } from "../datas/url/build";
import { zhTW } from "../locales/zh-TW";

// 表格式測試：輸入網址 → 預期出現的發現。
// 字典擴充時，每次踩到誤報或漏報，就在這裡加一列，之後就不會再退步。

const dicts = buildUrlDicts(zhTW.url);
const run = (u: string) => analyzeUrl(u, dicts)!.findings;

describe("analyzeUrl", () => {
	it("空字串回傳 null", () => {
		expect(analyzeUrl("   ", dicts)).toBeNull();
	});

	it("一般搜尋連結：辨識 Google、追蹤參數與片段", () => {
		const f = run("https://www.google.com/search?q=orion&utm_source=newsletter&fbclid=abc#top");
		expect(f.some((x) => x.title.includes("Google") && x.level === "known")).toBe(true);
		expect(f.some((x) => x.part === "query" && x.title.includes("fbclid"))).toBe(true);
		expect(f.some((x) => x.part === "fragment" && x.title === "頁內錨點")).toBe(true);
	});

	it("可疑登入連結：@ 偽裝、私有 IP、轉址與權杖都要標為留意", () => {
		const f = run("http://paypal-login.verify-account.xyz@192.168.0.1:8080/signin?redirect=https%3A%2F%2Fexample.org&token=abc");
		expect(f.some((x) => x.part === "userinfo" && x.level === "warn")).toBe(true);
		expect(f.some((x) => x.title.includes("私有網路"))).toBe(true);
		expect(f.filter((x) => x.part === "query" && x.level === "warn").length).toBe(2);
		expect(f.some((x) => x.part === "scheme" && x.level === "warn")).toBe(true);
	});

	it("github.io 不該被當成品牌冒用（曾經的誤報）", () => {
		const f = run("https://username.github.io/orion/");
		expect(f.some((x) => x.title.includes("GitHub Pages"))).toBe(true);
		expect(f.some((x) => x.title.includes("但網域不是官方的"))).toBe(false);
	});

	it("punycode 不該被判成「連字號很多」（曾經的誤報）", () => {
		const f = run("https://xn--pple-43d.com/");
		expect(f.some((x) => x.title.includes("Punycode"))).toBe(true);
		expect(f.some((x) => x.title === "名稱中連字號很多")).toBe(false);
	});

	it("品牌名出現在非官方網域要標為留意", () => {
		const f = run("https://login.paypal.evil.zip/a");
		expect(f.some((x) => x.level === "warn" && x.title.includes("PayPal"))).toBe(true);
	});

	it("短網址標為留意", () => {
		const f = run("https://reurl.cc/abc123");
		expect(f.some((x) => x.level === "warn" && x.title.includes("reurl"))).toBe(true);
	});

	it("雙重副檔名、javascript 偽協定", () => {
		expect(run("example.com/report.pdf.exe").some((x) => x.title === "雙重副檔名")).toBe(true);
		expect(run("javascript:alert(1)").some((x) => x.part === "scheme" && x.level === "warn")).toBe(true);
	});

	it("二級公共後綴：com.tw 的註冊網域是前一段", () => {
		const f = run("https://www.momoshop.com.tw/");
		expect(f.some((x) => x.title.includes("momo"))).toBe(true);
	});
});
