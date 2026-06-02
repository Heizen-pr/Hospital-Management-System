"use client"

import { useState } from "react"
import { SearchBar } from "@/components/shared/search-bar"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Spinner } from "@/components/ui/spinner"
import { 
  Star, 
  MapPin, 
  Clock, 
  Phone, 
  Calendar,
  Video,
  ChevronRight
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useDoctors } from "@/lib/firebase/hooks"
import type { Doctor } from "@/lib/data/doctors"

const specialties = [
  "Tous",
  "Generaliste",
  "Cardiologue",
  "Dermatologue",
  "Pediatre",
  "Ophtalmologue",
  "ORL",
  "Gynecologue",
]

export default function DoctorsPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedSpecialty, setSelectedSpecialty] = useState("Tous")
  const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null)
  
  const { data: doctors, loading, error } = useDoctors()

  const filteredDoctors = doctors.filter((doctor) => {
    const matchesSearch = `${doctor.firstName} ${doctor.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         doctor.specialty.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesSpecialty = selectedSpecialty === "Tous" || 
                            doctor.specialty.toLowerCase().includes(selectedSpecialty.toLowerCase())
    return matchesSearch && matchesSpecialty
  })

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase()
  }

  const getNextAvailable = () => {
    // In production, this would come from actual availability data
    const options = ["Aujourd'hui 14:30", "Demain 09:00", "Mercredi 11:00", "Jeudi 16:00"]
    return options[Math.floor(Math.random() * options.length)]
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-40 bg-background border-b border-border">
        <div className="p-4">
          <h1 className="text-xl font-bold text-foreground mb-4">Trouver un medecin</h1>
          <SearchBar 
            placeholder="Rechercher un medecin ou specialite..."
            value={searchQuery}
            onChange={setSearchQuery}
          />
        </div>
        
        <div className="px-4 pb-3 overflow-x-auto">
          <div className="flex gap-2">
            {specialties.map((specialty) => (
              <Button
                key={specialty}
                variant={selectedSpecialty === specialty ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedSpecialty(specialty)}
                className="whitespace-nowrap"
              >
                {specialty}
              </Button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 space-y-3">
        {loading ? (
          <div className="flex justify-center py-12">
            <Spinner className="h-8 w-8" />
          </div>
        ) : error ? (
          <div className="text-center py-12 text-destructive">
            {error}
          </div>
        ) : filteredDoctors.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Aucun medecin trouve</p>
          </div>
        ) : (
          filteredDoctors.map((doctor) => (
            <Card 
              key={doctor.id} 
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => setSelectedDoctor(doctor)}
            >
              <CardContent className="p-4">
                <div className="flex gap-4">
                  <Avatar className="h-16 w-16">
                    <AvatarImage src={doctor.avatar} />
                    <AvatarFallback className="bg-primary/10 text-primary text-lg">
                      {getInitials(doctor.firstName, doctor.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-foreground">Dr. {doctor.firstName} {doctor.lastName}</h3>
                        <p className="text-sm text-muted-foreground">{doctor.specialty}</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground" />
                    </div>
                    
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="h-4 w-4 fill-warning text-warning" />
                      <span className="text-sm font-medium">{doctor.rating}</span>
                      <span className="text-sm text-muted-foreground">({doctor.reviewCount} avis)</span>
                    </div>
                    
                    <div className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      <span className="truncate">{doctor.city}</span>
                    </div>
                    
                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex items-center gap-1 text-sm text-success">
                        <Clock className="h-3.5 w-3.5" />
                        <span>{getNextAvailable()}</span>
                      </div>
                      <div className="flex gap-1">
                        {doctor.consultationTypes?.includes("teleconsultation") && (
                          <Badge variant="secondary" className="text-xs">
                            <Video className="h-3 w-3 mr-1" />
                            Video
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Dialog open={!!selectedDoctor} onOpenChange={() => setSelectedDoctor(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          {selectedDoctor && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={selectedDoctor.avatar} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xl">
                      {getInitials(selectedDoctor.firstName, selectedDoctor.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <DialogTitle className="text-left">Dr. {selectedDoctor.firstName} {selectedDoctor.lastName}</DialogTitle>
                    <p className="text-sm text-muted-foreground">{selectedDoctor.specialty}</p>
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="h-4 w-4 fill-warning text-warning" />
                      <span className="text-sm font-medium">{selectedDoctor.rating}</span>
                      <span className="text-sm text-muted-foreground">({selectedDoctor.reviewCount} avis)</span>
                    </div>
                  </div>
                </div>
              </DialogHeader>
              
              <div className="space-y-4 mt-4">
                <div>
                  <h4 className="font-medium text-foreground mb-1">A propos</h4>
                  <p className="text-sm text-muted-foreground">{selectedDoctor.bio}</p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground mb-1">Adresse</h4>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    {selectedDoctor.address}, {selectedDoctor.postalCode} {selectedDoctor.city}
                  </p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground mb-1">Langues parlees</h4>
                  <div className="flex gap-2">
                    {selectedDoctor.languages?.map((lang) => (
                      <Badge key={lang} variant="secondary">{lang}</Badge>
                    ))}
                  </div>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground mb-1">Tarif consultation</h4>
                  <p className="text-lg font-semibold text-primary">{selectedDoctor.consultationPrice}&#8364;</p>
                </div>
                
                <div>
                  <h4 className="font-medium text-foreground mb-2">Prochaine disponibilite</h4>
                  <div className="flex items-center gap-2 text-success">
                    <Clock className="h-4 w-4" />
                    <span>{getNextAvailable()}</span>
                  </div>
                </div>
                
                <div className="flex gap-2 pt-2">
                  <Button variant="outline" className="flex-1" asChild>
                    <a href={`tel:${selectedDoctor.phone}`}>
                      <Phone className="h-4 w-4 mr-2" />
                      Appeler
                    </a>
                  </Button>
                  <Button className="flex-1" asChild>
                    <a href={`/patient/appointments/new?doctor=${selectedDoctor.id}`}>
                      <Calendar className="h-4 w-4 mr-2" />
                      Prendre RDV
                    </a>
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
