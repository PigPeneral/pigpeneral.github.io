// 從「螢幕尺寸 + 畫素比」推測 iPhone 世代。
// 瀏覽器不會直接說出 iPhone 型號，但 iOS Safari 回報的是以「點（point）」計的螢幕尺寸，
// 而每一代機型的尺寸與畫素比組合是固定的，查表就能把範圍縮到幾個機型。
// 這只能縮小範圍、不能確定單一機型；開了「顯示器縮放」的 iPhone 也會對不上。
//
// 資料來源：Apple 規格與公開的裝置解析度整理（含 iPhone 16／17／Air）。

interface Entry {
	w: number; // 短邊（點）
	h: number; // 長邊（點）
	dpr: number;
	label: string;
}

const IPHONES: Entry[] = [
	{ w: 320, h: 568, dpr: 2, label: "iPhone 5s／SE（第一代）" },
	{ w: 375, h: 667, dpr: 2, label: "iPhone 6／7／8／SE" },
	{ w: 414, h: 736, dpr: 3, label: "iPhone 6／7／8 Plus" },
	{ w: 375, h: 812, dpr: 3, label: "iPhone X／XS／11 Pro／12 mini／13 mini" },
	{ w: 414, h: 896, dpr: 2, label: "iPhone XR／11" },
	{ w: 414, h: 896, dpr: 3, label: "iPhone XS Max／11 Pro Max" },
	{ w: 390, h: 844, dpr: 3, label: "iPhone 12／13／14／16e" },
	{ w: 428, h: 926, dpr: 3, label: "iPhone 12 Pro Max／13 Pro Max／14 Plus" },
	{ w: 393, h: 852, dpr: 3, label: "iPhone 14 Pro／15／15 Pro／16" },
	{ w: 430, h: 932, dpr: 3, label: "iPhone 14 Pro Max／15 Plus／15 Pro Max／16 Plus" },
	{ w: 402, h: 874, dpr: 3, label: "iPhone 16 Pro／17／17 Pro" },
	{ w: 420, h: 912, dpr: 3, label: "iPhone Air" },
	{ w: 440, h: 956, dpr: 3, label: "iPhone 16 Pro Max／17 Pro Max" },
];

export function guessIphone(screenW: number, screenH: number, dpr: number): string | null {
	// iOS 的 screen.width / height 不隨橫豎屏對調，但保險起見取短邊、長邊
	const w = Math.min(screenW, screenH);
	const h = Math.max(screenW, screenH);
	return IPHONES.find((e) => e.w === w && e.h === h && e.dpr === dpr)?.label ?? null;
}
