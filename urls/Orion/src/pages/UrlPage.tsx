import { Section, SectionHead } from "../components/ui";
import { UrlAnalyzer } from "../components/UrlAnalyzer";

// 網址分析：獨立的一頁，不依賴首頁任何元件，日後要拆成獨立入口時整頁帶走即可
export const UrlPage = () => (
	<Section id="analyzer" align="start">
		<SectionHead
			title="這個網址，到底在說什麼？"
			lead="貼上任何網址，在不連線的情況下，把它拆開並說明每一段。"
		/>
		<UrlAnalyzer />
	</Section>
);