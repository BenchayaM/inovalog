"use client"

import { useEffect } from "react"
import { useCompanySettings } from "@/hooks/use-company-settings"

export function DynamicTitle() {
  const { settings } = useCompanySettings()

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = settings.systemName || "Inova-Log"
    }
  }, [settings.systemName])

  return null
}
