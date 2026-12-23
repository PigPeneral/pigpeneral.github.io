import { useEffect, useState } from "react";

// 兩個「頁面」由網址 # 決定：#url 是網址分析，其餘（含 #top、#now…）都是首頁。
// 不需要 router；直接開 .../dist/#url 就能分享網址分析頁。
export type View = "home" | "url";

const read = (): View => (window.location.hash === "#url" ? "url" : "home");

export function useHashView(): View {
	const [view, setView] = useState<View>(read);

	useEffect(() => {
		const onChange = () => setView(read());
		window.addEventListener("hashchange", onChange);
		return () => window.removeEventListener("hashchange", onChange);
	}, []);

	return view;
}
