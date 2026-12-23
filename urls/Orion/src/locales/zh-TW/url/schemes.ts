import type { Entry } from "../../types";
import type { SchemeKey } from "../../../datas/url/schemes";

export const schemes: Record<SchemeKey, Entry> = {
	http: { title: "HTTP", note: "未加密的網頁傳輸協定，內容在途中可能被讀取或竄改。現在多數正規網站都已改用 HTTPS。" },
	https: { title: "HTTPS", note: "有加密的網頁傳輸協定，內容在途中不容易被偷看或改寫。加密不等於網站可信，只代表「你和對方之間」是加密的。" },
	ftp: { title: "FTP", note: "古老的檔案傳輸協定，帳號密碼與內容通常是明碼傳送。" },
	sftp: { title: "SFTP", note: "透過 SSH 加密的檔案傳輸。" },
	ssh: { title: "SSH", note: "遠端登入伺服器用的加密協定。" },
	ws: { title: "WebSocket", note: "網頁用來保持即時雙向連線的協定（未加密版本）。" },
	wss: { title: "WebSocket Secure", note: "有加密的 WebSocket，常見於聊天室、即時報價。" },
	file: { title: "本機檔案", note: "指向你自己電腦上的檔案，不會經過網路。" },
	mailto: { title: "寄信連結", note: "點下去會打開你的郵件程式並填好收件人。" },
	tel: { title: "撥號連結", note: "點下去會在手機上撥打這個號碼。" },
	sms: { title: "簡訊連結", note: "點下去會打開簡訊並填好號碼。" },
	data: { title: "Data URL", note: "把內容直接寫在網址裡，而不是指向某個伺服器。常被用來內嵌小圖片，也常被拿來夾帶惡意內容。" },
	javascript: { title: "JavaScript 偽協定", note: "網址本身就是一段程式碼，點下去會在你目前的網頁中執行。書籤小工具會這樣用，但出現在陌生連結裡就很危險。" },
	blob: { title: "Blob URL", note: "瀏覽器在本機暫時產生的物件網址，只在產生它的頁面有效。" },
	about: { title: "瀏覽器內部頁面", note: "例如 about:blank（空白頁）。" },
	"view-source": { title: "檢視原始碼", note: "瀏覽器用來顯示網頁原始碼的特殊協定。" },
};
