import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, shouldShowAdminNavLink } from "@/lib/admin-auth";
import ThemeToggle from "@/components/ThemeToggle";
import AdminSessionExit from "@/components/AdminSessionExit";
import "./globals.css";

export const metadata: Metadata = {
  title: "Web3 Incident Lab",
  description:
    "Web3 해킹 사고를 AI가 한국어로 번역·요약하여 제공",
  icons: {
    icon: "/favicon.svg",
  },
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('web3sec-theme');if(t==='web3sec-dark'||t==='web3sec')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const showAdminNav = await shouldShowAdminNavLink(
    cookieStore.get(ADMIN_COOKIE_NAME)?.value
  );

  return (
    <html lang="ko" data-theme="web3sec" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh flex flex-col">
        <header className="border-b border-base-300 bg-base-100 sticky top-0 z-50">
          <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
            <a href="/" className="flex items-center gap-3 min-w-0 shrink">
              <span className="w-2 h-2 bg-red-600 shrink-0 dark:bg-red-400" />
              <span className="text-sm font-semibold tracking-tight text-base-content uppercase truncate">
                Web3 Incident Lab
              </span>
            </a>
            <div className="flex items-center gap-6 shrink-0">
              <nav className="flex items-center gap-6">
                <a
                  href="/"
                  className="text-xs font-medium text-base-content/55 hover:text-base-content uppercase tracking-wider transition-colors"
                >
                  Incidents
                </a>
                {showAdminNav && (
                  <a
                    href="/ai-translate"
                    className="text-xs font-medium text-base-content/55 hover:text-base-content uppercase tracking-wider transition-colors"
                  >
                    AI translate &amp; summary
                  </a>
                )}
              </nav>
              <div className="flex items-center gap-2 shrink-0">
                {showAdminNav && <AdminSessionExit />}
                <ThemeToggle />
              </div>
            </div>
          </div>
        </header>

        <main className="max-w-5xl mx-auto px-6 py-10 w-full flex-1">{children}</main>

        <footer className="border-t border-base-300 mt-auto">
          <div className="max-w-5xl mx-auto px-6 py-6 flex items-center justify-between gap-4">
            <span className="text-xs text-base-content/45">
              © {new Date().getFullYear()} Web3 Incident Lab
            </span>
            <span className="text-xs text-base-content/45 text-right">
              AI-powered incident translation and summary
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
