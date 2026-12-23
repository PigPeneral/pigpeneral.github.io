import type { Entry } from "../../types";
import type { HostingKey } from "../../../datas/url/hosting";

export const hosting: Record<HostingKey, Entry> = {
	"github.io": { title: "GitHub Pages", note: "GitHub 提供的免費靜態網站託管。子網域通常就是使用者或組織的帳號名稱。" },
	"gitlab.io": { title: "GitLab Pages", note: "GitLab 提供的免費靜態網站託管。" },
	"netlify.app": { title: "Netlify", note: "Netlify 的託管網域，子網域由使用者自取。" },
	"vercel.app": { title: "Vercel", note: "Vercel 的託管網域，子網域由使用者自取。" },
	"pages.dev": { title: "Cloudflare Pages", note: "Cloudflare 的靜態網站託管。" },
	"workers.dev": { title: "Cloudflare Workers", note: "Cloudflare 的無伺服器程式託管。" },
	"web.app": { title: "Firebase Hosting", note: "Google Firebase 的託管網域。" },
	"firebaseapp.com": { title: "Firebase Hosting", note: "Google Firebase 的託管網域。" },
	"herokuapp.com": { title: "Heroku", note: "Heroku 的應用程式託管網域。" },
	"onrender.com": { title: "Render", note: "Render 的應用程式託管網域。" },
	"blogspot.com": { title: "Blogger", note: "Google 的部落格平台。" },
	"wordpress.com": { title: "WordPress.com", note: "WordPress 的託管部落格平台。" },
	"ngrok.io": { title: "ngrok 通道", note: "把本機服務暫時開放到網際網路的工具，常見於開發測試，也被用來散布惡意頁面。" },
	"ngrok-free.app": { title: "ngrok 通道", note: "把本機服務暫時開放到網際網路的工具，常見於開發測試，也被用來散布惡意頁面。" },
	"trycloudflare.com": { title: "Cloudflare 臨時通道", note: "把本機服務暫時開放的臨時網址，通常不是長期營運的網站。" },
};
