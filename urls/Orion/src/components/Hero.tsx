import { useEffect, useState } from "react";
import { getGreetingContext, pickGreeting } from "../datas/greetings";
import { Section, ScrollHint } from "./ui";
import styles from "./Hero.module.css";

const ROTATE_MS = 8000;

export const Hero = () => {
	// 只在首次載入時讀取一次瀏覽器資訊
	const [ctx] = useState(getGreetingContext);
	const [greeting, setGreeting] = useState(() => pickGreeting(ctx, null));

	const next = () => setGreeting((prev) => pickGreeting(ctx, prev.id));

	// 沒有操作時，每隔一段時間自動換一句（手動換句後重新計時）
	useEffect(() => {
		const t = window.setInterval(() => setGreeting((prev) => pickGreeting(ctx, prev.id)), ROTATE_MS);
		return () => window.clearInterval(t);
	}, [ctx, greeting.id]);

	return (
		<Section id="top" className={styles.hero}>
			<div className={styles.stage}>
				<button key={greeting.id} type="button" className={styles.greeting} onClick={next} aria-live="polite">
					{greeting.text}
				</button>
				<p className={styles.meta}>
					<span>
						這句話來自 <code>{greeting.via}</code>
					</span>
					<button type="button" className={styles.reroll} onClick={next}>
						換一句
					</button>
				</p>
			</div>
			<ScrollHint href="#now" label="往下看，瀏覽器剛剛交出了什麼" />
		</Section>
	);
};