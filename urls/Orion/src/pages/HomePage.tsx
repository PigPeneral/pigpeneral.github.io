import { useState } from "react";
import { NAVS_DATAS } from "../datas/navs";
import { FINGERPRINT_DATAS } from "../datas/fingerprint";
import type { NavCategory } from "../datas/navs";
import { Table, FilterBar, Section, SectionHead, SectionNav } from "../components/ui";
import { Hero } from "../components/Hero";

const ALL_CATEGORIES: { value: NavCategory; label: string }[] = [
	{ value: "device", label: "裝置" },
	{ value: "language", label: "語言" },
	{ value: "screen", label: "螢幕" },
	{ value: "browser", label: "瀏覽器狀態" },
	{ value: "timezone", label: "時區" },
	{ value: "connection", label: "連線" },
	{ value: "url", label: "網址" },
];

// id 同時是網址 # 的錨點，也是側邊導覽的目標
const SECTIONS = [
	{ id: "top", label: "開始" },
	{ id: "now", label: "此刻的資訊" },
	{ id: "fingerprint", label: "指紋" },
];

export const HomePage = () => {
	const [activeCategories, setActiveCategories] = useState<NavCategory[]>(
		ALL_CATEGORIES.map((c) => c.value)
	);

	const toggleCategory = (category: NavCategory) => {
		setActiveCategories((prev) =>
			prev.includes(category) ? prev.filter((c) => c !== category) : [...prev, category]
		);
	};

	const filteredNavs = NAVS_DATAS.filter((item) => activeCategories.includes(item.category));

	return (
		<>
			<SectionNav items={SECTIONS} />

			<Hero />

			<Section id="now">
				<SectionHead
					title="你沒有按任何東西，這些已經被讀到了"
					lead="下面每一項都來自瀏覽器內建的 JavaScript API，不需要權限，也不需要你同意。把滑鼠移到有底線的項目上（手機請點一下），可以看到它是什麼。"
				/>
				<FilterBar categories={ALL_CATEGORIES} active={activeCategories} onToggle={toggleCategory} />
				<Table title="瀏覽器基本資訊" subtitle="由 Navigator 與相關 API 提供" items={filteredNavs} />
			</Section>

			<Section id="fingerprint">
				<SectionHead
					title="更少人注意到的那一層"
					lead="單看每一項都不起眼，組合起來卻足以把你的裝置從人群中認出來。這就是瀏覽器指紋。"
				/>
				<Table
					title="進階與指紋辨識資訊"
					subtitle="一般使用者較少意識到瀏覽器能提供這些內容"
					items={FINGERPRINT_DATAS}
				/>
			</Section>
		</>
	);
};