import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/component/shared/theme-provider";
import { DEFAULT_THEME, getThemeBootstrapScript } from "@/lib/theme/themes";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "lifecare · Ksatria HIS & Healthcare-as-a-Service",
  description:
    "Unified hospital information system and healthcare-as-a-service platform: patient administration, clinical EMR, IT core, and commercial operations in real time.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      className={`${geistSans.variable} ${geistMono.variable} h-full bg-background font-sans text-foreground antialiased [&::-webkit-scrollbar]:h-[8px] [&::-webkit-scrollbar]:w-[8px] [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-track]:bg-transparent [&_*::-webkit-scrollbar]:h-[8px] [&_*::-webkit-scrollbar]:w-[8px] [&_*::-webkit-scrollbar-thumb]:rounded-full [&_*::-webkit-scrollbar-thumb]:bg-slate-300 [&_*::-webkit-scrollbar-track]:bg-transparent`}
      suppressHydrationWarning
    >
      <head>
        <script
          id="lifecare-theme-init"
          dangerouslySetInnerHTML={{ __html: getThemeBootstrapScript() }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground" suppressHydrationWarning>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
