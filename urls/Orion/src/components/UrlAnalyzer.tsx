import { Fragment, useMemo, useState } from "react";
import { analyzeUrl } from "../utils/analyzeUrl";
import { buildUrlDicts } from "../datas/url/build";
import { useTexts } from "../locales/LocaleContext";
import { parseEmphasis } from "../utils/richText";
import { resolveFinding } from "../utils/resolveFinding";
import type { SampleId } from "../locales/types";
import type { PartKey } from "../utils/analyzeUrl";
import type { Level } from "../datas/url/types";
import styles from "./UrlAnalyzer.module.css";

// 範例網址本身不分語言；顯示的名稱由 locales 提供
const SAMPLE_URLS: Record<SampleId, string> = {
	search: "https://www.google.com/search?q=orion&utm_source=newsletter&fbclid=IwAR0abc123#top",
	suspicious: "http://paypal-login.verify-account.xyz@192.168.0.1:8080/signin?redirect=https%3A%2F%2Fexample.org%2Fx&token=abc123",
	githubPages: "https://username.github.io/orion/#/about",
	shortener: "https://reurl.cc/abc123",
};
const SAMPLE_IDS = Object.keys(SAMPLE_URLS) as SampleId[];

const LEGEND: PartKey[] = ["scheme", "userinfo", "host", "port", "path", "query", "fragment"];

export const UrlAnalyzer = () => {
	const { ui, url, analysis } = useTexts();
	const a = ui.analyzer;
	const dicts = useMemo(() => buildUrlDicts(url), [url]);
	const [value, setValue] = useState(SAMPLE_URLS.search);
	const result = useMemo(() => analyzeUrl(value, dicts), [value, dicts]);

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
				placeholder={a.placeholder}
				aria-label={a.inputLabel}
				spellCheck={false}
				autoCapitalize="off"
				autoCorrect="off"
			/>

			<div className={styles.samples}>
				<span>{a.samplesLabel}</span>
				{SAMPLE_IDS.map((id) => (
					<button key={id} type="button" className={styles.sample} onClick={() => setValue(SAMPLE_URLS[id])}>
						{a.samples[id]}
					</button>
				))}
			</div>

			{!result ? (
				<p className={styles.empty}>{a.empty}</p>
			) : (
				<>
					<div>
						<code className={styles.view} aria-label={a.viewLabel}>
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
									<span>{a.parts[p]}</span>
								</span>
							))}
						</div>
					</div>

					<p className={styles.summary}>
						{parseEmphasis(a.summary(result.findings.length, counts)).map((p, i) =>
							p.em ? <strong key={i}>{p.text}</strong> : <Fragment key={i}>{p.text}</Fragment>
						)}
					</p>

					<ul className={styles.list}>
						{result.findings.map((f, i) => {
							const { title, note } = resolveFinding(f, analysis);
							return (
							<li key={i} className={`${styles.item} ${styles[`lv_${f.level}`]}`}>
								<span className={`${styles.partTag} ${styles[`p_${f.part}`]}`}>{a.parts[f.part]}</span>
								<div className={styles.body}>
									<div className={styles.titleRow}>
										<span className={styles.title}>{title}</span>
										<span className={`${styles.level} ${styles[`level_${f.level}`]}`}>{a.levels[f.level]}</span>
									</div>
									{f.raw && <code className={styles.raw}>{f.raw}</code>}
									<p className={styles.note}>{note}</p>
								</div>
							</li>
							);
						})}
					</ul>
				</>
			)}

			<p className={styles.fine}>{a.fine}</p>
		</div>
	);
};
