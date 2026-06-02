import { NextRequest, NextResponse } from "next/server"
import { initializeApp, getApps, cert } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"
import { getFirestore } from "firebase-admin/firestore"

// Initialize Firebase Admin SDK
function getFirebaseAdmin() {
  if (getApps().length === 0) {
    // Use Firebase Admin environment variables
    const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n')

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error("Missing Firebase Admin SDK configuration. Please set FIREBASE_ADMIN_PROJECT_ID, FIREBASE_ADMIN_CLIENT_EMAIL, and FIREBASE_ADMIN_PRIVATE_KEY environment variables.")
    }

    initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey,
      }),
    })
  }
  return {
    auth: getAuth(),
    db: getFirestore(),
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password, role, firstName, lastName, phone, specialty, licenseNumber, assignedDoctors } = body

    if (!email || !password || !role || !firstName || !lastName) {
      return NextResponse.json(
        { error: "Champs obligatoires manquants" },
        { status: 400 }
      )
    }

    if (!["doctor", "assistant"].includes(role)) {
      return NextResponse.json(
        { error: "Role invalide. Utilisez 'doctor' ou 'assistant'" },
        { status: 400 }
      )
    }

    const { auth, db } = getFirebaseAdmin()

    // 1. Create user in Firebase Authentication (email verified by default)
    const userRecord = await auth.createUser({
      email,
      password,
      displayName: `${firstName} ${lastName}`,
      emailVerified: true, // No email verification required
    })

    const uid = userRecord.uid
    const now = new Date().toISOString()

    // 2. Create profile document (doctor or assistant)
    let profileId = ""

    if (role === "doctor") {
      profileId = `doctor-${Date.now()}`
      await db.collection("doctors").doc(profileId).set({
        id: profileId,
        userId: uid,
        firstName,
        lastName,
        email,
        phone: phone || "",
        specialty: specialty || "Medecine generale",
        licenseNumber: licenseNumber || "",
        address: "",
        city: "",
        postalCode: "",
        bio: "",
        languages: ["Francais"],
        consultationPrice: 25,
        teleconsultationPrice: 30,
        rating: 0,
        reviewCount: 0,
        acceptsNewPatients: true,
        consultationTypes: ["in-person", "teleconsultation"],
        workingHours: {
          monday: { morning: { start: "09:00", end: "12:00" }, afternoon: { start: "14:00", end: "18:00" } },
          tuesday: { morning: { start: "09:00", end: "12:00" }, afternoon: { start: "14:00", end: "18:00" } },
          wednesday: { morning: { start: "09:00", end: "12:00" }, afternoon: null },
          thursday: { morning: { start: "09:00", end: "12:00" }, afternoon: { start: "14:00", end: "18:00" } },
          friday: { morning: { start: "09:00", end: "12:00" }, afternoon: { start: "14:00", end: "16:00" } },
          saturday: null,
          sunday: null,
        },
        avatar: "",
        createdAt: now,
        updatedAt: now,
      })
    } else if (role === "assistant") {
      profileId = `assistant-${Date.now()}`
      await db.collection("assistants").doc(profileId).set({
        id: profileId,
        userId: uid,
        firstName,
        lastName,
        email,
        phone: phone || "",
        assignedDoctors: assignedDoctors || [],
        createdAt: now,
        updatedAt: now,
      })
    }

    // 3. Create user document in users collection
    await db.collection("users").doc(uid).set({
      uid,
      email,
      role,
      profileId,
      firstName,
      lastName,
      isActive: true,
      lastLogin: null,
      createdAt: now,
      updatedAt: now,
    })

    return NextResponse.json({
      success: true,
      uid,
      profileId,
      message: `${role === "doctor" ? "Medecin" : "Assistant"} "${firstName} ${lastName}" cree avec succes! L'utilisateur peut maintenant se connecter.`,
    })
  } catch (error: unknown) {
    console.error("Error creating user:", error)
    
    const errorMessage = error instanceof Error ? error.message : "Erreur lors de la creation"
    
    // Handle Firebase Auth errors
    if (errorMessage.includes("email-already-exists")) {
      return NextResponse.json(
        { error: "Cet email est deja utilise" },
        { status: 400 }
      )
    }
    
    if (errorMessage.includes("invalid-email")) {
      return NextResponse.json(
        { error: "Email invalide" },
        { status: 400 }
      )
    }
    
    if (errorMessage.includes("weak-password")) {
      return NextResponse.json(
        { error: "Le mot de passe doit contenir au moins 6 caracteres" },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}
