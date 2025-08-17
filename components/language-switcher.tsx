"use client"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Globe } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

export function LanguageSwitcher() {
  const { currentLanguage, changeLanguage } = useTranslation()

  const languages = [
    { code: "pt-BR", name: "Português" },
    { code: "en-US", name: "English" },
  ]

  const handleLanguageChange = (languageCode: string) => {
    changeLanguage(languageCode)
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="flex items-center gap-1">
          <Globe className="h-5 w-5" />
          <span className="text-sm font-medium">
            {currentLanguage === "en-US" ? "EN" : "PT"}
          </span>
          <span className="sr-only">Mudar idioma</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {languages.map((language) => (
          <DropdownMenuItem
            key={language.code}
            onClick={() => handleLanguageChange(language.code)}
            className="cursor-pointer"
          >
            <span className={currentLanguage === language.code ? "font-medium" : ""}>{language.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
