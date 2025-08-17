import type React from "react"
import { AppLayout } from "@/components/layout/app-layout"

export const metadata = {
  title: "Inova-Log Admin",
  description: "Painel administrativo do sistema Inova-Log",
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AppLayout userType="admin">{children}</AppLayout>
}
