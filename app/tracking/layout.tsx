import type React from "react"
import { AppLayout } from "@/components/layout/app-layout"

export default function TrackingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AppLayout userType="client">{children}</AppLayout>
}
