// 網址字典共用型別。
// 結構：datas/url/*.ts 只放「語言無關」的比對鍵與嚴重程度；
//       文字（標題、註解）放在 locales/<語言>/url/*.ts，用同一組鍵對應。

export type Level = "known" | "guess" | "warn" | "plain";

export interface DataEntry {
	level?: Level; // 省略時視為 "known"（已辨識）
}

// 分析器使用的「合併後」字典：[標題, 說明, 層級?]
export type Dict = Record<string, [title: string, note: string, level?: Level]>;
