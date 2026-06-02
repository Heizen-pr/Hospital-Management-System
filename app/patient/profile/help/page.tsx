"use client"

import { ArrowLeft, HelpCircle, MessageCircle, Phone, Mail, ChevronRight, ChevronDown, ChevronUp } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { cn } from "@/lib/utils"

const faqs = [
  {
    id: "1",
    question: "Comment prendre un rendez-vous ?",
    answer: "Pour prendre un rendez-vous, allez dans l'onglet 'Rendez-vous' et cliquez sur le bouton '+'. Selectionnez ensuite le medecin, la date et l'heure qui vous conviennent.",
  },
  {
    id: "2",
    question: "Comment fonctionne la teleconsultation ?",
    answer: "La teleconsultation vous permet de consulter un medecin a distance par video. A l'heure du rendez-vous, cliquez sur 'Rejoindre' pour acceder a la salle d'attente virtuelle, puis a la consultation.",
  },
  {
    id: "3",
    question: "Comment acceder a mes documents medicaux ?",
    answer: "Tous vos documents medicaux (ordonnances, resultats d'analyses, etc.) sont disponibles dans l'onglet 'Documents'. Vous pouvez les visualiser et les telecharger a tout moment.",
  },
  {
    id: "4",
    question: "Comment modifier mes informations personnelles ?",
    answer: "Allez dans 'Profil' puis 'Informations personnelles'. Cliquez sur 'Modifier' pour mettre a jour vos coordonnees.",
  },
  {
    id: "5",
    question: "Comment annuler un rendez-vous ?",
    answer: "Dans l'onglet 'Rendez-vous', selectionnez le rendez-vous que vous souhaitez annuler et cliquez sur 'Details' puis 'Annuler'. Veuillez annuler au moins 24h a l'avance.",
  },
]

const contactOptions = [
  {
    id: "chat",
    icon: MessageCircle,
    title: "Chat en direct",
    description: "Disponible 24/7",
    color: "bg-primary/10 text-primary",
  },
  {
    id: "phone",
    icon: Phone,
    title: "Telephone",
    description: "01 23 45 67 89",
    color: "bg-accent/10 text-accent",
  },
  {
    id: "email",
    icon: Mail,
    title: "Email",
    description: "support@medapp.fr",
    color: "bg-warning/10 text-warning",
  },
]

export default function HelpPage() {
  const [openFaq, setOpenFaq] = useState<string | null>(null)

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card border-b border-border">
        <div className="flex items-center gap-3 h-14 px-4">
          <Link href="/patient/profile" className="p-2 -ml-2 rounded-lg hover:bg-muted transition-colors">
            <ArrowLeft className="h-5 w-5 text-foreground" />
          </Link>
          <h1 className="font-semibold text-lg text-foreground">Aide et support</h1>
        </div>
      </header>

      <main className="p-4 space-y-6">
        {/* Help Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-full bg-primary/20">
              <HelpCircle className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h2 className="font-semibold text-lg text-foreground">Comment pouvons-nous vous aider ?</h2>
              <p className="text-muted-foreground mt-1">
                Consultez notre FAQ ou contactez notre equipe de support
              </p>
            </div>
          </div>
        </div>

        {/* Contact Options */}
        <section className="space-y-3">
          <h3 className="font-semibold text-foreground">Nous contacter</h3>
          <div className="grid grid-cols-3 gap-3">
            {contactOptions.map((option) => (
              <button
                key={option.id}
                className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-colors"
              >
                <div className={cn("p-3 rounded-full", option.color)}>
                  <option.icon className="h-5 w-5" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">{option.title}</p>
                  <p className="text-xs text-muted-foreground">{option.description}</p>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="space-y-3">
          <h3 className="font-semibold text-foreground">Questions frequentes</h3>
          <div className="space-y-2">
            {faqs.map((faq) => (
              <div
                key={faq.id}
                className="rounded-xl bg-card border border-border overflow-hidden"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)}
                  className="flex items-center justify-between w-full p-4 text-left"
                >
                  <span className="font-medium text-foreground pr-4">{faq.question}</span>
                  {openFaq === faq.id ? (
                    <ChevronUp className="h-5 w-5 text-muted-foreground shrink-0" />
                  ) : (
                    <ChevronDown className="h-5 w-5 text-muted-foreground shrink-0" />
                  )}
                </button>
                {openFaq === faq.id && (
                  <div className="px-4 pb-4">
                    <p className="text-muted-foreground">{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* App Info */}
        <section className="p-4 rounded-xl bg-muted/50 space-y-2">
          <h3 className="font-semibold text-foreground">A propos de l&apos;application</h3>
          <div className="space-y-1 text-sm text-muted-foreground">
            <p>Version: 1.0.0</p>
            <p>Derniere mise a jour: 30 Avril 2026</p>
          </div>
          <div className="flex gap-4 pt-2">
            <button className="text-sm text-primary hover:underline">
              Conditions d&apos;utilisation
            </button>
            <button className="text-sm text-primary hover:underline">
              Politique de confidentialite
            </button>
          </div>
        </section>
      </main>
    </div>
  )
}
