export type NavCategory = "device" | "language" | "screen" | "browser" | "timezone" | "connection" | "url";

// 一個「瀏覽器能讀到的資訊」的定義（語言無關）。
// id 同時是畫面上顯示的 API 名稱，也是 locales 裡標題與說明文字的鍵。
export interface InfoDef<Id extends string = string> {
	id: Id;
	category: NavCategory;
	// 讀取當下的值。讀不到（丟例外、undefined、null）會顯示「此瀏覽器不支援」。
	// 每次顯示時才呼叫，所以不會是載入時的舊值。
	read: () => string | null | undefined;
	// 值為空字串時要顯示的特殊說明（例如沒有來源頁面）
	empty?: "directVisit";
}
