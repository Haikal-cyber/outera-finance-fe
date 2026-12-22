import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import { AntdProvider } from "@/components/antd";
import { Providers } from "./providers";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Outera — Akuntansi",
  description: "Aplikasi akuntansi untuk bisnis Indonesia",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={poppins.variable}>
      <body>
        <AntdProvider>
          <Providers>{children}</Providers>
        </AntdProvider>
      </body>
    </html>
  );
}
