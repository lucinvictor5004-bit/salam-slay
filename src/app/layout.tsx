import type { Metadata } from "next";
import "@fontsource/philosopher/400.css";
import "@fontsource/philosopher/700.css";
import "@fontsource/roboto/400.css";
import "@fontsource/roboto/500.css";
import "@fontsource/roboto/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "SALAM — Ежегодная премия",
  description: "Официальный сайт премии SALAM. Номинации и народное голосование.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="bg-black text-white antialiased selection:bg-[#ff6a13] selection:text-black">
        {children}
      </body>
    </html>
  );
}
