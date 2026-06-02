# Firebase Setup Guide for SAHTI

Complete guide to set up Firebase backend for the SAHTI medical management platform.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Firebase CLI Commands](#firebase-cli-commands)
3. [Environment Variables](#environment-variables)
4. [Firestore Structure](#firestore-structure)
5. [Security Rules](#security-rules)
6. [Testing Steps](#testing-steps)
7. [Free Tier Optimization](#free-tier-optimization)

---

## Prerequisites

- Node.js 18+ installed
- Firebase account (free tier available)
- Firebase CLI installed globally

```bash
# Install Firebase CLI globally
npm install -g firebase-tools
```

---

## Firebase CLI Commands

### 1. Login to Firebase

```bash
firebase login
```

### 2. Initialize Firebase Project

```bash
# Initialize Firebase in project directory
firebase init

# Select the following options:
# - Firestore: Configure security rules and indexes
# - Authentication: Set up Firebase Authentication
# - Storage: Configure Cloud Storage security rules
# - Hosting (optional): If you want Firebase hosting

# Choose "Use an existing project" or "Create a new project"
# Select your Firebase project
```

### 3. Deploy Security Rules and Indexes

```bash
# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy Firestore indexes
firebase deploy --only firestore:indexes

# Deploy Storage rules
firebase deploy --only storage

# Deploy everything
firebase deploy
```

### 4. Enable Authentication Methods

In Firebase Console (console.firebase.google.com):

1. Go to **Authentication** > **Sign-in method**
2. Enable **Email/Password**
3. (Optional) Enable **Google** for social login

---

## Environment Variables

### 1. Get Firebase Config

1. Go to Firebase Console > Project Settings > General
2. Scroll to "Your apps" section
3. Click the Web app (or create one)
4. Copy the config values

### 2. Create .env.local

```bash
# Copy the example file
cp .env.example .env.local
```

### 3. Fill in Your Values

```env
# .env.local
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyB1234567890abcdefghijklmnopqrstuv
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:abcdef1234567890
```

### 4. Add to Vercel (Production)

```bash
# Using Vercel CLI
vercel env add NEXT_PUBLIC_FIREBASE_API_KEY
vercel env add NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
vercel env add NEXT_PUBLIC_FIREBASE_PROJECT_ID
vercel env add NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
vercel env add NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID
vercel env add NEXT_PUBLIC_FIREBASE_APP_ID
```

---

## Firestore Structure

### Collections Overview

```
firestore/
├── users/                    # User profiles (linked to Firebase Auth)
│   └── {uid}/
├── patients/                 # Patient medical profiles
│   └── {patientId}/
├── doctors/                  # Doctor profiles and availability
│   └── {doctorId}/
├── assistants/               # Medical assistant profiles
│   └── {assistantId}/
├── appointments/             # All appointments
│   └── {appointmentId}/
├── documents/                # Medical documents
│   └── {documentId}/
└── waitingRoom/              # Active waiting room entries
    └── {waitingId}/
```

### Document Schemas

#### users/{uid}
```typescript
{
  uid: string;           // Firebase Auth UID
  email: string;
  role: "patient" | "doctor" | "assistant";
  profileId: string;     // References patient/doctor/assistant doc
  firstName: string;
  lastName: string;
  isActive: boolean;
  lastLogin: string;     // ISO timestamp
  createdAt: string;
  updatedAt: string;
}
```

#### patients/{patientId}
```typescript
{
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: "male" | "female" | "other";
  address: string;
  city: string;
  postalCode: string;
  bloodType?: string;
  allergies: string[];
  chronicConditions: string[];
  emergencyContact: {
    name: string;
    phone: string;
    relationship: string;
  };
  familyMembers?: FamilyMember[];
  createdAt: string;
  updatedAt: string;
}
```

#### doctors/{doctorId}
```typescript
{
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  specialty: string;
  licenseNumber: string;
  address: string;
  city: string;
  postalCode: string;
  bio: string;
  languages: string[];
  consultationPrice: number;
  teleconsultationPrice: number;
  rating: number;
  reviewCount: number;
  acceptsNewPatients: boolean;
  consultationTypes: ("in-person" | "teleconsultation")[];
  workingHours: WorkingHours;
  avatar?: string;
  createdAt: string;
  updatedAt: string;
}
```

#### appointments/{appointmentId}
```typescript
{
  id: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  date: string;          // YYYY-MM-DD
  time: string;          // HH:MM
  duration: number;      // minutes
  type: "in-person" | "teleconsultation";
  status: "scheduled" | "confirmed" | "arrived" | 
          "in-progress" | "completed" | "cancelled" | "no-show";
  reason: string;
  notes?: string;
  bookedForFamilyMember?: {
    id: string;
    name: string;
    relationship: string;
  };
  createdAt: string;
  updatedAt: string;
}
```

#### documents/{documentId}
```typescript
{
  id: string;
  title: string;
  type: "prescription" | "certificate" | "report" | 
        "letter" | "lab-results" | "imaging" | "other";
  patientId: string;
  patientName: string;
  doctorId?: string;
  doctorName?: string;
  date: string;
  fileUrl?: string;
  content?: string;
  signed: boolean;
  createdAt: string;
  updatedAt: string;
}
```

#### waitingRoom/{waitingId}
```typescript
{
  id: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  appointmentTime: string;
  arrivedAt?: string;
  waitingMinutes: number;
  type: "in-person" | "teleconsultation";
  status: "waiting" | "arrived" | "ready" | "in-consultation";
  priority: "normal" | "urgent";
  reason: string;
  position: number;
}
```

---

## Security Rules

Security rules are defined in:
- `firestore.rules` - Firestore database rules
- `storage.rules` - Cloud Storage rules

### Key Security Principles

1. **User Isolation**: Users can only access their own data
2. **Role-Based Access**: Doctors/assistants have broader read access
3. **Field Protection**: Sensitive fields (role, uid) cannot be modified
4. **No Public Access**: All operations require authentication

### Deploy Rules

```bash
firebase deploy --only firestore:rules,storage
```

---

## Testing Steps

### 1. Verify Environment Setup

```bash
# Check if environment variables are loaded
node -e "console.log(process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID)"
```

### 2. Test Authentication

1. Start development server: `pnpm dev`
2. Go to `/register`
3. Create a new patient account
4. Verify redirect to `/patient` dashboard
5. Logout and login again
6. Try accessing `/doctor` - should redirect to `/patient`

### 3. Test Firestore Connection

1. Login as a patient
2. Check browser console for errors
3. Open Firebase Console > Firestore
4. Verify user document was created

### 4. Test Protected Routes

```bash
# Try accessing protected routes without login
# Should redirect to login page
curl -I http://localhost:3000/patient
curl -I http://localhost:3000/doctor
curl -I http://localhost:3000/assistant
```

### 5. Seed Test Data (Optional)

```bash
# Run the seed script to populate Firestore
npx ts-node scripts/seed-firebase.ts

# Default test credentials after seeding:
# Patient: jean.dupont@email.com / Demo123!
# Doctor: dr.martin@sahti.com / Demo123!
# Assistant: assistant@sahti.com / Demo123!
```

---

## Free Tier Optimization

### Firebase Free Tier Limits (Spark Plan)

| Resource | Daily Limit |
|----------|-------------|
| Firestore Reads | 50,000/day |
| Firestore Writes | 20,000/day |
| Firestore Deletes | 20,000/day |
| Storage | 5 GB |
| Storage Downloads | 1 GB/day |
| Auth Users | Unlimited |

### Optimization Strategies Implemented

#### 1. Client-Side Caching
```typescript
// 2-minute cache for frequently accessed data
const CACHE_TTL = 2 * 60 * 1000
const documentCache = new Map()
```

#### 2. Query Limits
```typescript
// All queries have default limits
const pageSize = 20 // Default page size
limit(pageSize) // Always limit results
```

#### 3. No Real-Time Listeners
```typescript
// Manual refresh instead of onSnapshot
const { data, refresh } = usePatients()
// Call refresh() when data needs updating
```

#### 4. Pagination
```typescript
// Use startAfter for pagination
const { data, lastDoc, hasMore } = await getDocuments(
  "appointments",
  [orderBy("date")],
  20,
  lastDoc // Cursor from previous page
)
```

#### 5. Compound Indexes
```json
// firestore.indexes.json defines indexes for common queries
// Reduces reads by avoiding collection scans
```

#### 6. File Size Limits
```typescript
// 5MB limit per file
const MAX_FILE_SIZE = 5 * 1024 * 1024
```

#### 7. Batch Operations
```typescript
// Use batch writes for multiple updates
await batchWrite([
  { type: "update", collection: "appointments", docId: "apt-1", data: {...} },
  { type: "update", collection: "appointments", docId: "apt-2", data: {...} },
])
```

### Monitoring Usage

1. Go to Firebase Console > Usage and billing
2. Set up budget alerts at 80% of limits
3. Monitor daily usage patterns

---

## Troubleshooting

### Common Issues

#### "Firebase app not initialized"
- Check environment variables are set correctly
- Ensure `.env.local` exists and has correct values
- Restart dev server after adding env vars

#### "Permission denied" errors
- Check Firestore rules syntax
- Verify user is authenticated
- Check user role matches required role

#### "Index required" errors
- Deploy indexes: `firebase deploy --only firestore:indexes`
- Wait 1-2 minutes for indexes to build

#### Auth errors
- Enable Email/Password in Firebase Console
- Check API key is correct
- Verify auth domain matches project

### Debug Mode

Add to browser console:
```javascript
localStorage.setItem('firebase:logging:enabled', true)
```

---

## Next Steps

1. **Production Deployment**: Deploy to Vercel with environment variables
2. **Custom Domain**: Configure auth domain for production URL
3. **Email Templates**: Customize Firebase Auth email templates
4. **Monitoring**: Set up Firebase Performance Monitoring
5. **Backups**: Configure Firestore automatic backups

---

## Support

For issues with this setup:
1. Check Firebase status: https://status.firebase.google.com
2. Firebase documentation: https://firebase.google.com/docs
3. Project issues: Create a GitHub issue
