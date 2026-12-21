import { useMemo, useState } from "react";
import { analyzeUrl } from "../utils/analyzeUrl";
import type { Level, PartKey } from "../utils/analyzeUrl";
import styles from "./UrlAnalyzer.module.css";

const SAMPLES: { label: string; url: string }[] = [
	{
		label: "一般搜尋連結",
		url: "https://www.google.com/search?q=orion&utm_source=newsletter&fbclid=IwAR0abc123#top",
	},
	{
		label: "可疑的登入連結",
		url: "http://paypal-login.verify-account.xyz@192.168.0.1:8080/signin?redirect=https%3A%2F%2Fexample.org%2Fx&token=abc123",
	},
	{
		label: "GitHub Pages",
		url: "https://username.github.io/orion/#/about",
	},
	{
		label: "短網址",
		url: "https://reurl.cc/abc123",
	},
];

const PART_LABEL: Record<PartKey, string> = {
	scheme: "通訊協定",
	userinfo: "帳號資訊",
	host: "主機",
	port: "埠號",
	path: "路徑",
	query: "查詢參數",
	fragment: "片段",
	sep: "",
	unknown: "整體",
};

const LEGEND: PartKey[] = ["scheme", "userinfo", "host", "port", "path", "query", "fragment"];

const LEVEL_LABEL: Record<Level, string> = {
	known: "已辨識",
	guess: "推測",
	warn: "留意",
	plain: "無紀錄",
};

export const UrlAnalyzer = () => {
	const [value, setValue] = useState(SAMPLES[0].url);
	const result = useMemo(() => analyzeUrl(value), [value]);

	const counts = useMemo(() => {
		const c: Record<Level, number> = { known: 0, guess: 0, warn: 0, plain: 0 };
		result?.findings.forEach((f) => (c[f.level] += 1));
		return c;
	}, [result]);

	return (
		<div className={styles.wrap}>
			<textarea
				className={styles.input}
				value={value}
				onChange={(e) => setValue(e.target.value)}
				placeholder="貼上或輸入任何網址，例如 https://example.com/path?a=1#top"
				aria-label="要分析的網址"
				spellCheck={false}
				autoCapitalize="off"
				autoCorrect="off"
			/>

			<div className={styles.samples}>
				<span>試試看：</span>
				{SAMPLES.map((s) => (
					<button key={s.label} type="button" className={styles.sample} onClick={() => setValue(s.url)}>
						{s.label}
					</button>
				))}
			</div>

			{!result ? (
				<p className={styles.empty}>輸入網址後，這裡會把它拆成一段一段，並用內建字典說明每一段是什麼。</p>
			) : (
				<>
					<div>
						<code className={styles.view} aria-label="拆解後的網址">
							{result.segments.map((s, i) => (
								<span key={i} className={styles[`p_${s.part}`]}>
									{s.text}
								</span>
							))}
						</code>
						<div className={styles.legend}>
							{LEGEND.map((p) => (
								<span key={p} className={`${styles.legendItem} ${styles[`p_${p}`]}`}>
									<span className={styles.swatch} />
									<span>{PART_LABEL[p]}</span>
								</span>
							))}
						</div>
					</div>

					<p className={styles.summary}>
						共拆出 <strong>{result.findings.length}</strong> 項：
						已辨識 {counts.known}、推測 {counts.guess}、留意 {counts.warn}、無紀錄 {counts.plain}
					</p>

					<ul className={styles.list}>
						{result.findings.map((f, i) => (
							<li key={i} className={`${styles.item} ${styles[`lv_${f.level}`]}`}>
								<span className={`${styles.partTag} ${styles[`p_${f.part}`]}`}>{PART_LABEL[f.part]}</span>
								<div className={styles.body}>
									<div className={styles.titleRow}>
										<span className={styles.title}>{f.title}</span>
										<span className={`${styles.level} ${styles[`level_${f.level}`]}`}>{LEVEL_LABEL[f.level]}</span>
									</div>
									{f.raw && <code className={styles.raw}>{f.raw}</code>}
									<p className={styles.note}>{f.note}</p>
								</div>
							</li>
						))}
					</ul>
				</>
			)}

			<p className={styles.fine}>
				分析只在你的瀏覽器裡，把輸入當成一般文字拆開、再和內建字典比對，不會連線，也不會送出你輸入的內容。
				「留意」是依常見手法做的統計式提示，不代表那個網址一定有問題；字典沒有的部分只能標示為無紀錄。
			</p>
		</div>
	);
};