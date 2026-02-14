import { Geist, Geist_Mono } from "next/font/google";
import { GameProvider } from "@/context/GameContext";
import { TabBar } from "@/components/TabBar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "遊樂場",
  description: "轉盤、刮刮樂、抽籤、轉蛋抽獎遊樂場",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-TW">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-gradient-to-b from-amber-100 to-orange-100 font-sans text-amber-950 antialiased dark:from-amber-950 dark:to-orange-950 dark:text-amber-50`}
      >
        <GameProvider>
          {children}
          <TabBar />
        </GameProvider>
      </body>
    </html>
  );
}
