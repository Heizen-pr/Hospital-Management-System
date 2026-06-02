import { NextRequest, NextResponse } from "next/server"
import { initializeApp, getApps, cert } from "firebase-admin/app"
import { getAuth } from "firebase-admin/auth"
import { getFirestore } from "firebase-admin/firestore"

function getFirebaseAdmin() {
  if (getApps().length === 0) {
    const projectId = process.env.FIREBASE_ADMIN_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID
    const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL
    const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, '\n')

    if (!projectId || !clientEmail || !privateKey) {
      throw new Error("Variables Firebase Admin manquantes dans .env.local")
    }

    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) })
  }
  return { auth: getAuth(), db: getFirestore() }
}

export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json()
    const { uid } = body

    if (!uid || !uid.trim()) {
      return NextResponse.json({ error: "uid requis" }, { status: 400 })
    }

    const cleanUid = uid.trim()
    const { auth, db } = getFirebaseAdmin()

    // Get user doc to find role + profileId
    const userSnap = await db.collection("users").doc(cleanUid).get()
    let role: string | null = null
    let profileId: string | null = null

    if (userSnap.exists) {
      role = userSnap.data()?.role ?? null
      profileId = userSnap.data()?.profileId ?? null
    }

    const batch = db.batch()

    // Delete users/ doc
    batch.delete(db.collection("users").doc(cleanUid))

    // Delete role-specific doc
    if (profileId && role) {
      const col = role === "doctor" ? "doctors" : role === "assistant" ? "assistants" : "patients"
      batch.delete(db.collection(col).doc(profileId))
    }

    // Delete linked appointments
    if (profileId) {
      const field = role === "doctor" ? "doctorId" : "patientId"
      const apts = await db.collection("appointments").where(field, "==", profileId).get()
      apts.docs.forEach(d => batch.delete(d.ref))
    }

    // Delete notifications
    const notifs = await db.collection("notifications").where("userId", "==", cleanUid).get()
    notifs.docs.forEach(d => batch.delete(d.ref))

    // Delete waitingRoom entries
    if (profileId) {
      const field = role === "doctor" ? "doctorId" : "patientId"
      const wr = await db.collection("waitingRoom").where(field, "==", profileId).get()
      wr.docs.forEach(d => batch.delete(d.ref))
    }

    await batch.commit()

    // Delete Firebase Auth account
    try {
      await auth.deleteUser(cleanUid)
    } catch (e: unknown) {
      if ((e as { code?: string })?.code !== "auth/user-not-found") {
        return NextResponse.json(
          { error: "Firestore nettoyé mais erreur suppression Auth" },
          { status: 500 }
        )
      }
    }

    return NextResponse.json({ success: true, message: "Utilisateur supprimé" })
  } catch (error) {
    console.error("delete-user error:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Erreur inconnue" },
      { status: 500 }
    )
  }
}
