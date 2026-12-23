import { Fragment, useEffect, useState } from "react";
import { getGreetingContext, loadHighEntropy, pickGreeting } from "../datas/greetings";
import { useTexts } from "../locales/LocaleContext";
import { parseEmphasis } from "../utils/richText";
import { useHeroPaging } from "../utils/pagedScroll";
import { Section, ScrollHint } from "./ui";
import styles from "./Hero.module.css";

const ROTATE_MS = 9000; // 句子自動換句的間隔

export const Hero = () => {
	const { ui, greetings: gt } = useTexts();
	// 先用同步能讀到的資訊；Chromium 的「高精度」資訊（手機型號、真正的系統版本）稍後非同步補上
	const [ctx, setCtx] = useState(() => getGreetingContext(gt.cities));
	const [greeting, setGreeting] = useState(() => pickGreeting(ctx, null, gt));
	const { goNext } = useHeroPaging("now");

	useEffect(() => {
		let alive = true;
		loadHighEntropy().then((extra) => {
			if (alive && Object.keys(extra).length) setCtx((c) => ({ ...c, ...extra }));
		});
		return () => {
			alive = false;
		};
	}, []);

	const next = () => setGreeting((prev) => pickGreeting(ctx, prev.id, gt));

	// 沒有操作時，每隔一段時間自動換一句（手動換句後重新計時）
	useEffect(() => {
		const t = window.setInterval(() => setGreeting((prev) => pickGreeting(ctx, prev.id, gt)), ROTATE_MS);
		return () => window.clearInterval(t);
	}, [ctx, gt, greeting.id]);

	return (
		<Section id="top" className={styles.hero}>
			{/* 會變動的內容集中在這一區；不會動的標語與提示放在下方，不夾住變動的元素 */}
			<div className={styles.stage}>
				<button key={greeting.id} type="button" className={styles.sentence} onClick={next} aria-live="polite">
					{greeting.lines.map((line, i) => (
						<span key={i} className={styles.line}>
							{parseEmphasis(line).map((p, j) =>
								p.em ? (
									<strong key={j} className={styles.em}>
										{p.text}
									</strong>
								) : (
									<Fragment key={j}>{p.text}</Fragment>
								)
							)}
						</span>
					))}
				</button>

				<p className={styles.meta}>
					<span>
						{ui.hero.sourcePrefix} <code>{greeting.via}</code>
					</span>
					<button type="button" className={styles.reroll} onClick={next}>
						{ui.hero.reroll}
					</button>
				</p>
			</div>

			<div className={styles.foot}>
				<h1 className={styles.caption}>{ui.hero.caption}</h1>
				<ScrollHint href="#now" label={ui.hero.hint} onActivate={goNext} />
			</div>
		</Section>
	);
};
