// 招呼語的強調標記：用 {{ }} 包住的字是「關鍵字」，其餘是一般文字。
// 例：「你正在用 {{iOS}}，應該是 {{iPhone 15}} 對吧？」

export interface Piece {
	text: string;
	em: boolean;
}

export function parseEmphasis(s: string): Piece[] {
	return s
		.split(/(\{\{.*?\}\})/g)
		.filter(Boolean)
		.map((p) => (p.startsWith("{{") && p.endsWith("}}") ? { text: p.slice(2, -2), em: true } : { text: p, em: false }));
}

// 關鍵字標記：包起來的字在畫面上會被強調（用在各語言的招呼語文字檔）
export const k = (v: string | number) => `{{${v}}}`;
