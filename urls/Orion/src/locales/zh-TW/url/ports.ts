import type { Entry } from "../../types";
import type { PortKey } from "../../../datas/url/ports";

export const ports: Record<PortKey, Entry> = {
	21: { title: "FTP 預設埠", note: "檔案傳輸服務常用。" },
	22: { title: "SSH 預設埠", note: "遠端登入服務常用，放在網頁網址裡很少見。" },
	25: { title: "SMTP 埠", note: "寄信伺服器之間傳信用的埠。" },
	80: { title: "HTTP 預設埠", note: "未加密網頁的標準埠。" },
	443: { title: "HTTPS 預設埠", note: "加密網頁的標準埠。" },
	3000: { title: "開發伺服器常用埠", note: "Node / React 等開發環境常見，出現在對外網址上代表可能是測試中的服務。" },
	3306: { title: "MySQL 資料庫埠", note: "資料庫通常不該直接對外開放。" },
	3389: { title: "遠端桌面（RDP）埠", note: "Windows 遠端桌面使用，常是攻擊者掃描的目標。" },
	4173: { title: "Vite 預覽埠", note: "Vite 的 preview 預設埠，通常是本機測試。" },
	5173: { title: "Vite 開發埠", note: "Vite 的開發伺服器預設埠，通常是本機測試。" },
	5432: { title: "PostgreSQL 資料庫埠", note: "資料庫通常不該直接對外開放。" },
	6379: { title: "Redis 埠", note: "快取資料庫，通常不該直接對外開放。" },
	8000: { title: "開發伺服器常用埠", note: "Python、PHP 等開發環境常見。" },
	8080: { title: "替代 HTTP 埠", note: "常用於代理伺服器、測試環境或管理介面。" },
	8443: { title: "替代 HTTPS 埠", note: "常用於管理介面或測試環境。" },
	8888: { title: "替代 HTTP 埠", note: "常見於 Jupyter 等工具。" },
	27017: { title: "MongoDB 資料庫埠", note: "資料庫通常不該直接對外開放。" },
};
