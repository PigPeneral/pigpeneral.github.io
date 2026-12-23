import { useTexts } from "../locales/LocaleContext";
import type { View } from "../utils/useHashView";
import styles from "./Header.module.css";

interface HeaderProps {
	view: View;
}

// 固定在最上方：logo 回首頁，旁邊的按鈕在「瀏覽器資訊」與「網址分析」之間切換
export const Header = ({ view }: HeaderProps) => {
	const { ui } = useTexts();
	const cls = (active: boolean) => (active ? `${styles.link} ${styles.linkActive}` : styles.link);

	return (
		<header className={styles.header}>
			<a className={styles.brand} href="#top" aria-label={ui.header.brandLabel}>
				<svg width="34" height="22" viewBox="0 0 34 22" aria-hidden="true">
					<circle cx="5" cy="18" r="2.2" fill="#5ad7e8" opacity="0.6" />
					<circle cx="17" cy="11" r="2.8" fill="#5ad7e8" />
					<circle cx="29" cy="4" r="2.2" fill="#5ad7e8" opacity="0.85" />
				</svg>
				Orion
			</a>
			<nav className={styles.nav} aria-label={ui.header.navLabel}>
				<a href="#top" className={cls(view === "home")} aria-current={view === "home" ? "page" : undefined}>
					{ui.header.home}
				</a>
				<a href="#url" className={cls(view === "url")} aria-current={view === "url" ? "page" : undefined}>
					{ui.header.url}
				</a>
			</nav>
		</header>
	);
};
