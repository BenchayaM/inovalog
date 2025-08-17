"use client"

import { Users, Database, DollarSign } from "lucide-react"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"

export default function SettingsPage() {
  const { t } = useTranslation()

  return (
    <div className="container mx-auto p-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">{t("settings")}</h1>
        <p className="text-muted-foreground mt-2">{t("configureGeneralSystemSettings")}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-lg bg-purple-500 text-white">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="24"
                  height="24"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="lucide lucide-building-2"
                >
                  <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
                  <path d="M9 22v-4h6v4" />
                  <path d="M8 6h8" />
                  <path d="M8 10h8" />
                  <path d="M8 14h8" />
                </svg>
              </div>
              <Badge variant="outline" className="text-xs">
                {t("configured")}
              </Badge>
            </div>
            <CardTitle className="text-lg">{t("companyInformation")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">{t("manageCompanyDetails")}</p>
            <div className="flex items-center justify-between">
              <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                {t("active")}
              </Badge>
              <Link href="/admin/settings/company">
                <Button size="sm" variant="outline">
                  {t("manage")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-lg bg-purple-500 text-white">
                <Users className="h-6 w-6" />
              </div>
              <Badge variant="outline" className="text-xs">
                3 {t("users").toLowerCase()}
              </Badge>
            </div>
            <CardTitle className="text-lg">{t("systemUsers")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">{t("manageSystemUsersDescription")}</p>
            <div className="flex items-center justify-between">
              <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                {t("active")}
              </Badge>
              <Link href="/admin/settings/users">
                <Button size="sm" variant="outline">
                  {t("manage")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-lg bg-green-500 text-white">
                <DollarSign className="h-6 w-6" />
              </div>
              <Badge variant="outline" className="text-xs">
                USD {t("active").toLowerCase()}
              </Badge>
            </div>
            <CardTitle className="text-lg">{t("currencySettings")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">{t("configureSystemCurrency")}</p>
            <div className="flex items-center justify-between">
              <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                {t("active")}
              </Badge>
              <Link href="/admin/settings/currency">
                <Button size="sm" variant="outline">
                  {t("manage")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-lg transition-shadow cursor-pointer">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-lg bg-blue-500 text-white">
                <Database className="h-6 w-6" />
              </div>
              <Badge variant="outline" className="text-xs">
                {t("autoBackup")}
              </Badge>
            </div>
            <CardTitle className="text-lg">{t("systemBackup")}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">{t("manageSystemBackups")}</p>
            <div className="flex items-center justify-between">
              <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                {t("active")}
              </Badge>
              <Link href="/admin/settings/backup">
                <Button size="sm" variant="outline">
                  {t("manage")}
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

                  <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-lg bg-orange-500 text-white">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="lucide lucide-bar-chart-3"
                  >
                    <path d="M3 3v18h18" />
                    <path d="M18 17V9" />
                    <path d="M13 17V5" />
                    <path d="M8 17v-3" />
                  </svg>
                </div>
                <Badge variant="outline" className="text-xs">
                  {t("configured")}
                </Badge>
              </div>
              <CardTitle className="text-lg">{t("dreSettings")}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">{t("manageDreReports")}</p>
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                  {t("active")}
                </Badge>
                <Link href="/admin/settings/dre">
                  <Button size="sm" variant="outline">
                    {t("manage")}
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow cursor-pointer">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-lg bg-green-500 text-white">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="lucide lucide-credit-card"
                  >
                    <rect width="20" height="14" x="2" y="5" rx="2" />
                    <line x1="2" x2="22" y1="10" y2="10" />
                  </svg>
                </div>
                <Badge variant="outline" className="text-xs">
                  {t("configured")}
                </Badge>
              </div>
              <CardTitle className="text-lg">{t("paymentsAndExpenses")}</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">{t("managePaymentsAndExpenses")}</p>
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="text-xs bg-green-100 text-green-800">
                  {t("active")}
                </Badge>
                <Link href="/admin/settings/payments">
                  <Button size="sm" variant="outline">
                    {t("manage")}
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
      </div>
    </div>
  )
}
