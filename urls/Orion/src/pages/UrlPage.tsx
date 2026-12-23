import { Section, SectionHead } from "../components/ui";
import { UrlAnalyzer } from "../components/UrlAnalyzer";
import { useTexts } from "../locales/LocaleContext";

// 網址分析：獨立的一頁，不依賴首頁任何元件，日後要拆成獨立入口時整頁帶走即可
export const UrlPage = () => {
	const { ui } = useTexts();
	return (
		<Section id="analyzer" align="start">
			<SectionHead title={ui.urlPage.title} lead={ui.urlPage.lead} />
			<UrlAnalyzer />
		</Section>
	);
};
