/**
 * Script pour peupler Firebase avec des données initiales
 * 
 * INSTRUCTIONS:
 * 1. Assurez-vous que .env.local existe avec vos credentials Firebase
 * 2. Créez d'abord les utilisateurs manuellement dans Firebase Auth:
 *    - doctor@test.com (mot de passe: Test123!)
 *    - assistant@test.com (mot de passe: Test123!)
 * 3. Copiez les User UIDs générés et mettez-les ci-dessous
 * 4. Exécutez: node scripts/seed-data.js
 */

// REMPLACEZ CES VALEURS avec les vrais UIDs de Firebase Auth
const DOCTOR_UID = "J3Uona3iXQagaYGEcjNoyzduarP2";
const ASSISTANT_UID = "GuxeZfmE1OeMxOzWYNYqAEwDyLw2";

// Configuration Firebase (copiez de votre .env.local)
const firebaseConfig = {
  apiKey: "VOTRE_API_KEY",
  authDomain: "bookio-36a83.firebaseapp.com",
  projectId: "bookio-36a83",
  storageBucket: "bookio-36a83.appspot.com",
  messagingSenderId: "VOTRE_SENDER_ID",
  appId: "VOTRE_APP_ID"
};

// ============================================
// NE MODIFIEZ PAS EN DESSOUS DE CETTE LIGNE
// ============================================

import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, collection, addDoc, Timestamp } from 'firebase/firestore';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const now = Timestamp.now();

async function seedDatabase() {
  console.log("Début du seeding...\n");

  try {
    // 1. Créer les utilisateurs dans la collection 'users'
    console.log("1. Création des utilisateurs...");
    
    await setDoc(doc(db, "users", DOCTOR_UID), {
      email: "doctor@test.com",
      role: "doctor",
      createdAt: now,
      updatedAt: now
    });
    console.log("   ✓ Utilisateur doctor créé");

    await setDoc(doc(db, "users", ASSISTANT_UID), {
      email: "assistant@test.com",
      role: "assistant",
      createdAt: now,
      updatedAt: now
    });
    console.log("   ✓ Utilisateur assistant créé");

    // 2. Créer le médecin
    console.log("\n2. Création du médecin...");
    
    const doctorRef = await addDoc(collection(db, "doctors"), {
      userId: DOCTOR_UID,
      firstName: "Sophie",
      lastName: "Martin",
      email: "doctor@test.com",
      phone: "0623456789",
      specialty: "Médecine générale",
      rating: 4.8,
      reviewCount: 50,
      acceptsNewPatients: true,
      consultationFee: 25,
      address: "Cabinet Médical, 45 Avenue de la Santé, 75014 Paris",
      availableSlots: ["09:00", "09:30", "10:00", "10:30", "11:00", "14:00", "14:30", "15:00", "15:30", "16:00"],
      createdAt: now,
      updatedAt: now
    });
    console.log("   ✓ Médecin créé avec ID:", doctorRef.id);

    // 3. Créer un deuxième médecin
    const doctor2Ref = await addDoc(collection(db, "doctors"), {
      userId: "doctor-002",
      firstName: "Pierre",
      lastName: "Dubois",
      email: "dr.dubois@example.com",
      phone: "0634567890",
      specialty: "Cardiologie",
      rating: 4.9,
      reviewCount: 120,
      acceptsNewPatients: true,
      consultationFee: 50,
      address: "Clinique du Coeur, 12 Rue Cardio, 75008 Paris",
      availableSlots: ["08:00", "08:30", "09:00", "09:30", "10:00", "14:00", "14:30", "15:00"],
      createdAt: now,
      updatedAt: now
    });
    console.log("   ✓ Deuxième médecin créé avec ID:", doctor2Ref.id);

    // 4. Créer un troisième médecin
    const doctor3Ref = await addDoc(collection(db, "doctors"), {
      userId: "doctor-003",
      firstName: "Marie",
      lastName: "Laurent",
      email: "dr.laurent@example.com",
      phone: "0645678901",
      specialty: "Dermatologie",
      rating: 4.7,
      reviewCount: 85,
      acceptsNewPatients: false,
      consultationFee: 45,
      address: "Centre Dermatologique, 78 Boulevard Peau, 75016 Paris",
      availableSlots: ["10:00", "10:30", "11:00", "11:30", "15:00", "15:30", "16:00", "16:30"],
      createdAt: now,
      updatedAt: now
    });
    console.log("   ✓ Troisième médecin créé avec ID:", doctor3Ref.id);

    // 5. Créer l'assistant
    console.log("\n3. Création de l'assistant...");
    
    await addDoc(collection(db, "assistants"), {
      userId: ASSISTANT_UID,
      firstName: "Claire",
      lastName: "Bernard",
      email: "assistant@test.com",
      phone: "0656789012",
      doctorIds: [doctorRef.id],
      createdAt: now,
      updatedAt: now
    });
    console.log("   ✓ Assistant créé");

    console.log("\n========================================");
    console.log("SEEDING TERMINÉ AVEC SUCCÈS!");
    console.log("========================================");
    console.log("\nComptes de test:");
    console.log("  Médecin:   doctor@test.com / Test123!");
    console.log("  Assistant: assistant@test.com / Test123!");
    console.log("  Patient:   Créez-en un via /register");
    console.log("\n");

  } catch (error) {
    console.error("ERREUR:", error);
    process.exit(1);
  }

  process.exit(0);
}

seedDatabase();
