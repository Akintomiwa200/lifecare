import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/component/shared/theme-provider";
import { ScrollbarVisibility } from "@/component/shared/scrollbar-visibility";
import { DEFAULT_THEME, getThemeBootstrapScript } from "@/lib/theme/themes";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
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
      className={`${inter.variable} ${geistMono.variable} h-full bg-background font-sans text-foreground antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script
          id="lifecare-theme-init"
          dangerouslySetInnerHTML={{ __html: getThemeBootstrapScript() }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-background font-sans text-foreground" suppressHydrationWarning>
        <ThemeProvider>
          <ScrollbarVisibility />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
