import type { InfoDef } from "./types";

// Canvas 指紋：在看不見的畫布上畫一段文字，把像素資料壓成一個 hash。
// 不同裝置的顯示卡、字型、作業系統畫出的像素有極細微差異。
function canvasFingerprint(): string | null {
	const canvas = document.createElement("canvas");
	const ctx = canvas.getContext("2d");
	if (!ctx) return null;
	canvas.width = 200;
	canvas.height = 50;
	ctx.textBaseline = "top";
	ctx.font = "14px Arial";
	ctx.fillStyle = "#f60";
	ctx.fillRect(0, 0, 200, 50);
	ctx.fillStyle = "#069";
	ctx.fillText("Browser Fingerprint 指紋測試", 2, 15);

	const dataUrl = canvas.toDataURL();
	let hash = 0;
	for (let i = 0; i < dataUrl.length; i++) {
		hash = (hash << 5) - hash + dataUrl.charCodeAt(i);
		hash |= 0;
	}
	return hash.toString(16);
}

type PerfWithMemory = Performance & { memory?: { usedJSHeapSize: number } };

export const FINGERPRINTS = [
	{ id: "history.length", category: "browser", read: () => String(history.length) },
	{ id: "document.hasFocus()", category: "browser", read: () => String(document.hasFocus()) },
	{ id: "document.visibilityState", category: "browser", read: () => document.visibilityState },
	{ id: 'matchMedia("(pointer: fine)")', category: "device", read: () => String(window.matchMedia("(pointer: fine)").matches) },
	{ id: "screen.orientation.type", category: "screen", read: () => screen.orientation.type },
	{ id: "performance.now()", category: "device", read: () => performance.now().toFixed(2) },
	{
		id: "performance.memory.usedJSHeapSize",
		category: "device",
		read: () => {
			const mem = (performance as PerfWithMemory).memory;
			return mem ? (mem.usedJSHeapSize / 1048576).toFixed(2) + " MB" : null;
		},
	},
	{ id: "canvas.toDataURL() → hash", category: "device", read: canvasFingerprint },
] as const satisfies readonly InfoDef[];
