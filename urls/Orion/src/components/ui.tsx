import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useMemo } from "react";
import type { BrowserDef, NavCategory } from "../datas/browser";
import { useTexts } from "../locales/LocaleContext";
import { animateScrollTo } from "../utils/pagedScroll";
import styles from "./ui.module.css";

// ---- Tooltip ----

interface TooltipProps {
	text: string;
	children: ReactNode;
}

export const Tooltip = ({ text, children }: TooltipProps) => {
	const [show, setShow] = useState(false);
	const ref = useRef<HTMLSpanElement>(null);

	// 觸控裝置沒有 hover：點一下顯示，點別處收起
	useEffect(() => {
		if (!show) return;
		const close = (e: PointerEvent) => {
			if (!ref.current?.contains(e.target as Node)) setShow(false);
		};
		document.addEventListener("pointerdown", close);
		return () => document.removeEventListener("pointerdown", close);
	}, [show]);

	return (
		<span
			ref={ref}
			className={styles.tooltipWrapper}
			tabIndex={0}
			onMouseEnter={() => setShow(true)}
			onMouseLeave={() => setShow(false)}
			onFocus={() => setShow(true)}
			onBlur={() => setShow(false)}
			onClick={() => setShow(true)}
			onKeyDown={(e) => e.key === "Escape" && setShow(false)}
		>
			{children}
			{show && (
				<span role="tooltip" className={styles.tooltipBox}>
					{text}
				</span>
			)}
		</span>
	);
};

// ---- Table ----

interface TableProps {
	title?: string;
	subtitle?: string;
	items: readonly BrowserDef[];
}

export const Table = ({ title, subtitle, items }: TableProps) => {
	const t = useTexts();

	// 值在「顯示時」才讀取（不是載入時），讀不到（丟例外、undefined、null）就顯示不支援
	const rows = useMemo(
		() =>
			items.map((def) => {
				let value: string | null | undefined;
				try {
					value = def.read();
				} catch {
					value = null;
				}
				if (value === "" && def.empty) value = t.ui.values[def.empty];
				return { def, value: value || t.ui.values.notSupported };
			}),
		[items, t]
	);

	return (
		<div className={styles.glass}>
			{(title || subtitle) && (
				<div className={styles.tableHeader}>
					{title && <h3 className={styles.tableTitle}>{title}</h3>}
					{subtitle && <p className={styles.tableSubtitle}>{subtitle}</p>}
				</div>
			)}
			<div className={styles.grid}>
				{rows.map(({ def, value }) => {
					const info = t.browser.infos[def.id];
					const label = t.browser.titles[def.id];
					return (
						<div className={styles.cell} key={def.id}>
							<div className={styles.cellLabel}>
								{info ? (
									<Tooltip text={info.summary}>
										<span className={styles.hoverable}>{label}</span>
									</Tooltip>
								) : (
									label
								)}
							</div>
							<div className={styles.cellValue}>{value}</div>
						</div>
					);
				})}
			</div>
		</div>
	);
};

// ---- Filter ----

interface FilterBarProps {
	categories: { value: NavCategory; label: string }[];
	active: NavCategory[];
	onToggle: (category: NavCategory) => void;
}

export const FilterBar = ({ categories, active, onToggle }: FilterBarProps) => {
	return (
		<div className={styles.filterBar}>
			{categories.map((c) => (
				<button
					key={c.value}
					type="button"
					aria-pressed={active.includes(c.value)}
					className={
						active.includes(c.value)
							? `${styles.filterChip} ${styles.filterChipActive}`
							: styles.filterChip
					}
					onClick={() => onToggle(c.value)}
				>
					{c.label}
				</button>
			))}
		</div>
	);
};

// ---- 段落 ----
// 每個 Section 至少一個視窗高（100dvh），id 即網址 # 的錨點。

interface SectionProps {
	id: string;
	children: ReactNode;
	className?: string;
	align?: "center" | "start"; // 內容垂直置中，或貼齊頂端（工具型頁面用）
}

export const Section = ({ id, children, className, align = "center" }: SectionProps) => (
	<section id={id} data-align={align} className={`${styles.section} ${className ?? ""}`}>
		<div className={styles.inner}>{children}</div>
	</section>
);

interface SectionHeadProps {
	title: string;
	lead?: string;
}

export const SectionHead = ({ title, lead }: SectionHeadProps) => (
	<div className={styles.sectionHead}>
		<h2 className={styles.sectionTitle}>{title}</h2>
		{lead && <p className={styles.sectionLead}>{lead}</p>}
	</div>
);

// ---- 往下捲動提示 ----

interface ScrollHintProps {
	href: string;
	label: string;
	onActivate?: () => void; // 有提供時，點擊改走自訂的捲動動畫（href 仍保留給鍵盤與無 JS 情境）
}

export const ScrollHint = ({ href, label, onActivate }: ScrollHintProps) => (
	<a
		className={styles.hint}
		href={href}
		onClick={(e) => {
			if (!onActivate) return;
			e.preventDefault();
			onActivate();
		}}
	>
		<span>{label}</span>
		<svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
			<path d="M4 7.5 10 13.5 16 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
		</svg>
	</a>
);

// ---- 側邊章節導覽（跟著捲動高亮目前所在段落） ----

interface SectionNavProps {
	items: { id: string; label: string }[];
}

export const SectionNav = ({ items }: SectionNavProps) => {
	const t = useTexts();
	const [active, setActive] = useState(items[0]?.id ?? "");

	useEffect(() => {
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
			},
			{ rootMargin: "-45% 0px -45% 0px" }
		);
		items.forEach(({ id }) => {
			const el = document.getElementById(id);
			if (el) io.observe(el);
		});
		return () => io.disconnect();
	}, [items]);

	return (
		<nav className={styles.dots} aria-label={t.ui.sectionNavLabel}>
			{items.map((it) => (
				<a
					key={it.id}
					href={`#${it.id}`}
					className={it.id === active ? `${styles.dot} ${styles.dotActive}` : styles.dot}
					aria-label={it.label}
					aria-current={it.id === active ? "true" : undefined}
					onClick={(e) => {
						const el = document.getElementById(it.id);
						if (!el) return;
						e.preventDefault();
						animateScrollTo(el.getBoundingClientRect().top + window.scrollY);
						window.history.replaceState(null, "", `#${it.id}`); // 保持網址可分享，但不觸發 hashchange
					}}
				>
					<span className={styles.dotLabel}>{it.label}</span>
				</a>
			))}
		</nav>
	);
};

// 段落底部的小字說明
export const Note = ({ children }: { children: ReactNode }) => <p className={styles.note}>{children}</p>;
