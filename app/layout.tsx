import type { Metadata } from "next";
import { MaskingProvider } from "@/components/MaskingProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bytepay Radar Antifraude",
  description: "Panel de alertas, casos y deteccion antifraude sobre datos transaccionales crudos.",
  icons: {
    icon: "/favicon.png"
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <MaskingProvider>{children}</MaskingProvider>
      </body>
    </html>
  );
}
