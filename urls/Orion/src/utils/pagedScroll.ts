import { useCallback, useEffect, useRef } from "react";

// ---- 自訂捲動動畫 ----
// 不用瀏覽器內建的 smooth（時間與曲線由瀏覽器決定、也無法得知何時結束），
// 改成自己用 requestAnimationFrame 逐格設定 scrollY，才能控制速度曲線並鎖定手勢。

const DURATION = 850;
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let raf = 0;
let animating = false;

export function animateScrollTo(top: number, onDone?: () => void) {
	cancelAnimationFrame(raf);
	const from = window.scrollY;
	const dist = top - from;
	if (prefersReducedMotion() || Math.abs(dist) < 1) {
		window.scrollTo({ top, behavior: "instant" });
		animating = false;
		onDone?.();
		return;
	}
	animating = true;
	const t0 = performance.now();
	const step = (now: number) => {
		const p = Math.min(1, (now - t0) / DURATION);
		window.scrollTo({ top: from + dist * easeInOutCubic(p), behavior: "instant" });
		if (p < 1) {
			raf = requestAnimationFrame(step);
		} else {
			animating = false;
			onDone?.();
		}
	};
	raf = requestAnimationFrame(step);
}

export const topOf = (id: string) => {
	const el = document.getElementById(id);
	return el ? el.getBoundingClientRect().top + window.scrollY : 0;
};

// ---- 首頁 Hero 的「換頁式」捲動 ----
// 只作用在 Hero 與下一段的交界：
//   在 Hero 範圍內往下滾（滾輪、滑動、方向鍵）→ 動畫到下一段
//   在下一段的起點往上滾 → 動畫回 Hero
// 其他地方都是正常的自由捲動。

const INERTIA_GAP = 120; // 毫秒：滾輪事件之間超過這個間隔，視為「上一次手勢已結束」
const START_ZONE = 40; // 像素：距離下一段頂端多近，算作「起點」
const TEXT_INPUT = /^(INPUT|TEXTAREA|SELECT)$/;

export function useHeroPaging(nextId: string) {
	const guard = useRef(false); // 動畫剛結束時，吞掉同一次手勢殘留的慣性
	const lastWheel = useRef(0);

	const goNext = useCallback(() => {
		animateScrollTo(topOf(nextId), () => (guard.current = true));
	}, [nextId]);

	useEffect(() => {
		if (prefersReducedMotion()) return; // 減少動態效果：完全不劫持，使用原生捲動

		const inHero = () => window.scrollY < topOf(nextId) - 2;
		const atStart = () => {
			const y = window.scrollY;
			const t = topOf(nextId);
			return y >= t - 2 && y <= t + START_ZONE;
		};
		const toNext = () => animateScrollTo(topOf(nextId), () => (guard.current = true));
		const toHero = () => animateScrollTo(0, () => (guard.current = true));

		const onWheel = (e: WheelEvent) => {
			if (e.ctrlKey || Math.abs(e.deltaY) < 1) return; // 縮放手勢、橫向滾動不處理
			const now = performance.now();
			const gap = now - lastWheel.current;
			lastWheel.current = now;

			if (animating) {
				e.preventDefault();
				return;
			}
			const hero = inHero();
			const start = atStart();
			if (guard.current) {
				if (gap > INERTIA_GAP || !(hero || start)) guard.current = false;
				else {
					e.preventDefault(); // 同一次手勢的慣性，吞掉
					return;
				}
			}
			const down = e.deltaY > 0;
			if (hero && down) {
				e.preventDefault();
				toNext();
			} else if (start && !down) {
				e.preventDefault();
				toHero();
			}
		};

		let startY = 0;
		const onTouchStart = (e: TouchEvent) => {
			startY = e.touches[0].clientY;
		};
		const onTouchMove = (e: TouchEvent) => {
			const dy = startY - e.touches[0].clientY; // > 0：手指往上滑＝往下捲
			if ((animating || (inHero() && dy > 0) || (atStart() && dy < 0)) && e.cancelable) e.preventDefault();
		};
		const onTouchEnd = (e: TouchEvent) => {
			const dy = startY - e.changedTouches[0].clientY;
			if (animating || Math.abs(dy) < 40) return;
			if (inHero() && dy > 0) toNext();
			else if (atStart() && dy < 0) toHero();
		};

		const onKey = (e: KeyboardEvent) => {
			const t = e.target as HTMLElement | null;
			if (t && (TEXT_INPUT.test(t.tagName) || t.isContentEditable)) return;
			if (e.altKey || e.ctrlKey || e.metaKey) return;
			const space = e.key === " ";
			// 空白鍵在按鈕與連結上是「點擊」，不能攔
			if (space && t && /^(BUTTON|A)$/.test(t.tagName)) return;
			const down = e.key === "ArrowDown" || e.key === "PageDown" || (space && !e.shiftKey);
			const up = e.key === "ArrowUp" || e.key === "PageUp" || (space && e.shiftKey);
			if (!down && !up) return;
			if (animating) {
				e.preventDefault();
				return;
			}
			if (down && inHero()) {
				e.preventDefault();
				toNext();
			} else if (up && atStart()) {
				e.preventDefault();
				toHero();
			}
		};

		window.addEventListener("wheel", onWheel, { passive: false });
		window.addEventListener("touchstart", onTouchStart, { passive: true });
		window.addEventListener("touchmove", onTouchMove, { passive: false });
		window.addEventListener("touchend", onTouchEnd, { passive: true });
		window.addEventListener("keydown", onKey);
		return () => {
			window.removeEventListener("wheel", onWheel);
			window.removeEventListener("touchstart", onTouchStart);
			window.removeEventListener("touchmove", onTouchMove);
			window.removeEventListener("touchend", onTouchEnd);
			window.removeEventListener("keydown", onKey);
			cancelAnimationFrame(raf);
			animating = false;
		};
	}, [nextId]);

	return { goNext };
}
