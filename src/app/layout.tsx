import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/shared/ThemeProvider";
import { Navbar } from "@/components/shared/Navbar";
import { getSessionUser } from "@/lib/auth";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "CorkNest – 3D-Konfigurator für Korken-Vogelhäuser",
  description:
    "Konfiguriere dein individuelles Vogelhaus aus recycelten Weinkorken interaktiv in 3D und verwalte deine Korken-Sammlung.",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSessionUser();

  return (
    <html lang="de" suppressHydrationWarning className={inter.variable}>
      <body className="flex min-h-screen flex-col font-sans">
        <ThemeProvider>
          <Navbar initialUser={user} />
          <main className="flex-1">{children}</main>
        </ThemeProvider>
      </body>
    </html>
  );
}
