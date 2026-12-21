import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { NavItem, NavCategory } from "../datas/navs";
import { INFO_TEXTS } from "../datas/infotexts";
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
	items: NavItem[];
}

export const Table = ({ title, subtitle, items }: TableProps) => {
	return (
		<div className={styles.glass}>
			{(title || subtitle) && (
				<div className={styles.tableHeader}>
					{title && <h3 className={styles.tableTitle}>{title}</h3>}
					{subtitle && <p className={styles.tableSubtitle}>{subtitle}</p>}
				</div>
			)}
			<div className={styles.grid}>
				{items.map((item) => {
					const info = INFO_TEXTS[item.label];
					return (
						<div className={styles.cell} key={item.label}>
							<div className={styles.cellLabel}>
								{info ? (
									<Tooltip text={info.summary}>
										<span className={styles.hoverable}>{item.title}</span>
									</Tooltip>
								) : (
									item.title
								)}
							</div>
							<div className={styles.cellValue}>{item.returns}</div>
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
}

export const ScrollHint = ({ href, label }: ScrollHintProps) => (
	<a className={styles.hint} href={href}>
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
		<nav className={styles.dots} aria-label="頁面段落">
			{items.map((it) => (
				<a
					key={it.id}
					href={`#${it.id}`}
					className={it.id === active ? `${styles.dot} ${styles.dotActive}` : styles.dot}
					aria-label={it.label}
					aria-current={it.id === active ? "true" : undefined}
				>
					<span className={styles.dotLabel}>{it.label}</span>
				</a>
			))}
		</nav>
	);
};