import { useEffect } from "react";
import { Header } from "./components/Header";
import { HomePage } from "./pages/HomePage";
import { UrlPage } from "./pages/UrlPage";
import { useHashView } from "./utils/useHashView";
import { useTexts } from "./locales/LocaleContext";

function App() {
	const view = useHashView();
	const { ui } = useTexts();

	// 切換頁面時：回到首頁的某個錨點就捲到該段，否則回到頂端。
	// 用 "instant" 是因為此時是整頁內容替換，不需要平滑動畫。
	useEffect(() => {
		document.title = view === "url" ? ui.documentTitle.url : ui.documentTitle.home;
		const id = window.location.hash.slice(1);
		const target = view === "home" && id ? document.getElementById(id) : null;
		if (target) target.scrollIntoView({ behavior: "instant" });
		else window.scrollTo({ top: 0, behavior: "instant" });
	}, [view, ui]);

	return (
		<>
			<Header view={view} />
			<main>{view === "url" ? <UrlPage /> : <HomePage />}</main>
		</>
	);
}

export default App;
