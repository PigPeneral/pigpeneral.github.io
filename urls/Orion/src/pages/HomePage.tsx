import { useState } from "react";
import { NAV_ITEMS, FINGERPRINT_ITEMS } from "../datas/browser";
import type { NavCategory } from "../datas/browser";
import { Table, FilterBar, Section, SectionHead, SectionNav, Note } from "../components/ui";
import { Hero } from "../components/Hero";
import { useTexts } from "../locales/LocaleContext";

const CATEGORY_ORDER: NavCategory[] = ["device", "language", "screen", "browser", "timezone", "connection", "url"];

export const HomePage = () => {
	const { ui } = useTexts();
	const [activeCategories, setActiveCategories] = useState<NavCategory[]>(CATEGORY_ORDER);

	const toggleCategory = (category: NavCategory) => {
		setActiveCategories((prev) =>
			prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
		);
	};

	const categories = CATEGORY_ORDER.map((value) => ({ value, label: ui.categories[value] }));
	const filteredNavs = NAV_ITEMS.filter((item) => activeCategories.includes(item.category));

	// id 同時是網址 # 的錨點，也是側邊導覽的目標
	const sections = [
		{ id: "top", label: ui.sections.top },
		{ id: "now", label: ui.sections.now },
		{ id: "fingerprint", label: ui.sections.fingerprint },
	];

	return (
		<>
			<SectionNav items={sections} />

			<Hero />

			<Section id="now">
				<SectionHead title={ui.home.nowTitle} lead={ui.home.nowLead} />
				<FilterBar categories={categories} active={activeCategories} onToggle={toggleCategory} />
				<Table title={ui.home.basicTitle} subtitle={ui.home.basicSubtitle} items={filteredNavs} />
			</Section>

			<Section id="fingerprint">
				<SectionHead title={ui.home.fingerprintTitle} lead={ui.home.fingerprintLead} />
				<Table title={ui.home.advancedTitle} subtitle={ui.home.advancedSubtitle} items={FINGERPRINT_ITEMS} />
				<Note>{ui.home.scopeNote}</Note>
			</Section>
		</>
	);
};
