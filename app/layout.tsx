import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { TranslationProvider } from "@/lib/TranslationProvider"
import ClientToaster from "./components/ClientToaster";
import { TooltipProvider } from "@/components/ui/tooltip";

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "Inova-Log",
  description: "Sistema de Gestão de Comércio Exterior",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>
        <TooltipProvider>
          <TranslationProvider>{children}</TranslationProvider>
        </TooltipProvider>
        {/* <ClientToaster /> */}
      </body>
    </html>
  )
}
