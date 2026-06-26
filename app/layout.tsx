import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "決算分析ツール",
  description: "日本企業の決算書を分析するWebアプリ",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ja" className="h-full">
      <body className="min-h-full flex flex-col bg-slate-900 text-slate-100">
        <nav className="border-b border-slate-700 bg-slate-800/80 backdrop-blur sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
            <a href="/" className="font-bold text-lg text-blue-400 hover:text-blue-300">
              📊 決算分析ツール
            </a>
            <div className="flex gap-4 text-sm">
              <a href="/" className="text-slate-300 hover:text-white transition-colors">銘柄一覧</a>
              <a href="/input" className="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded-md transition-colors">
                + 決算データ入力
              </a>
            </div>
          </div>
        </nav>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
