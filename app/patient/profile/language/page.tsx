"use client"

import { ArrowLeft, Check, Globe } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { cn } from "@/lib/utils"

const languages = [
  { code: "fr", name: "Francais", flag: "FR" },
  { code: "en", name: "English", flag: "EN" },
  { code: "es", name: "Espanol", flag: "ES" },
  { code: "de", name: "Deutsch", flag: "DE" },
  { code: "it", name: "Italiano", flag: "IT" },
  { code: "pt", name: "Portugues", flag: "PT" },
  { code: "ar", name: "العربية", flag: "AR" },
  { code: "zh", name: "中文", flag: "ZH" },
]

export default function LanguagePage() {
  const [selectedLanguage, setSelectedLanguage] = useState("fr")

  const handleLanguageChange = (code: string) => {
    setSelectedLanguage(code)
    // In a real app, this would trigger i18n change
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border">
        <div className="flex items-center gap-3 h-14 px-4">
          <Link href="/patient/profile" className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </Link>
          <h1 className="font-semibold text-lg text-foreground">Langue</h1>
        </div>
      </header>

      <main className="p-4 space-y-4">
        <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
          <div className="flex items-center gap-3">
            <Globe className="h-5 w-5 text-primary" />
            <p className="text-sm text-foreground">
              Selectionnez votre langue preferee pour l&apos;application
            </p>
          </div>
        </div>

        <div className="space-y-2">
          {languages.map((lang) => (
            <button
              key={lang.code}
              onClick={() => handleLanguageChange(lang.code)}
              className={cn(
                "flex items-center gap-4 w-full p-4 rounded-xl border transition-colors",
                selectedLanguage === lang.code
                  ? "bg-primary/10 border-primary"
                  : "bg-card border-border hover:border-primary/20"
              )}
            >
              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-semibold text-foreground">
                {lang.flag}
              </div>
              <span className="flex-1 text-left font-medium text-foreground">{lang.name}</span>
              {selectedLanguage === lang.code && (
                <div className="h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                  <Check className="h-4 w-4 text-primary-foreground" />
                </div>
              )}
            </button>
          ))}
        </div>
      </main>
    </div>
  )
}
