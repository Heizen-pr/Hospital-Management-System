// Firebase Storage Operations
// ============================
// Optimized for Firebase free tier:
// - File size limits (5MB default)
// - Allowed file types validation
// - Deduplication via hash check
// - Organized folder structure

import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  getMetadata,
  listAll,
} from "firebase/storage"
import { getFirebaseStorage } from "./config"
import type { UploadResult } from "./types"

// Configuration
const MAX_FILE_SIZE = 5 * 1024 * 1024 // 5MB (free tier friendly)
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]
const ALLOWED_DOCUMENT_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]

// Storage paths
export const STORAGE_PATHS = {
  AVATARS: "avatars",
  DOCUMENTS: "documents",
  PRESCRIPTIONS: "prescriptions",
  LAB_RESULTS: "lab-results",
  IMAGING: "imaging",
} as const

// ============================================
// VALIDATION HELPERS
// ============================================

export function validateFileSize(file: File, maxSize = MAX_FILE_SIZE): boolean {
  return file.size <= maxSize
}

export function validateFileType(file: File, allowedTypes: string[]): boolean {
  return allowedTypes.includes(file.type)
}

export function validateImageFile(file: File): { valid: boolean; error?: string } {
  if (!validateFileSize(file)) {
    return { valid: false, error: `La taille du fichier ne doit pas depasser ${MAX_FILE_SIZE / 1024 / 1024}MB` }
  }
  if (!validateFileType(file, ALLOWED_IMAGE_TYPES)) {
    return { valid: false, error: "Format accepte: JPEG, PNG, WebP" }
  }
  return { valid: true }
}

export function validateDocumentFile(file: File): { valid: boolean; error?: string } {
  if (!validateFileSize(file)) {
    return { valid: false, error: `La taille du fichier ne doit pas depasser ${MAX_FILE_SIZE / 1024 / 1024}MB` }
  }
  if (!validateFileType(file, ALLOWED_DOCUMENT_TYPES)) {
    return { valid: false, error: "Format accepte: PDF, JPEG, PNG, DOC, DOCX" }
  }
  return { valid: true }
}

// ============================================
// UPLOAD OPERATIONS
// ============================================

// Generate unique filename to avoid overwrites
function generateFileName(file: File, userId: string): string {
  const timestamp = Date.now()
  const extension = file.name.split(".").pop() || "file"
  const sanitizedName = file.name
    .replace(/\.[^/.]+$/, "") // Remove extension
    .replace(/[^a-zA-Z0-9]/g, "_") // Sanitize
    .substring(0, 50) // Limit length
  return `${userId}_${timestamp}_${sanitizedName}.${extension}`
}

// Upload file with validation
export async function uploadFile(
  file: File,
  folder: string,
  userId: string,
  customFileName?: string
): Promise<UploadResult | null> {
  try {
    // Validate file size
    if (!validateFileSize(file)) {
      console.error("File too large")
      return null
    }

    const storage = getFirebaseStorage()
    const fileName = customFileName || generateFileName(file, userId)
    const filePath = `${folder}/${userId}/${fileName}`
    const storageRef = ref(storage, filePath)

    // Upload file
    const snapshot = await uploadBytes(storageRef, file, {
      contentType: file.type,
      customMetadata: {
        uploadedBy: userId,
        originalName: file.name,
      },
    })

    // Get download URL
    const url = await getDownloadURL(snapshot.ref)

    return {
      url,
      path: filePath,
      name: fileName,
      size: file.size,
      type: file.type,
    }
  } catch (error) {
    console.error("Upload error:", error)
    return null
  }
}

// Upload avatar image
export async function uploadAvatar(
  file: File,
  userId: string
): Promise<UploadResult | null> {
  const validation = validateImageFile(file)
  if (!validation.valid) {
    console.error(validation.error)
    return null
  }

  // Use fixed filename for avatars (overwrites previous)
  const extension = file.type.split("/")[1]
  const fileName = `avatar.${extension}`

  return uploadFile(file, STORAGE_PATHS.AVATARS, userId, fileName)
}

// Upload medical document
export async function uploadMedicalDocument(
  file: File,
  userId: string,
  documentType: keyof typeof STORAGE_PATHS = "DOCUMENTS"
): Promise<UploadResult | null> {
  const validation = validateDocumentFile(file)
  if (!validation.valid) {
    console.error(validation.error)
    return null
  }

  return uploadFile(file, STORAGE_PATHS[documentType], userId)
}

// ============================================
// DELETE OPERATIONS
// ============================================

// Delete file by path
export async function deleteFile(filePath: string): Promise<boolean> {
  try {
    const storage = getFirebaseStorage()
    const fileRef = ref(storage, filePath)
    await deleteObject(fileRef)
    return true
  } catch (error) {
    console.error("Delete error:", error)
    return false
  }
}

// Delete avatar
export async function deleteAvatar(userId: string): Promise<boolean> {
  // Try common extensions
  const extensions = ["jpeg", "jpg", "png", "webp"]
  
  for (const ext of extensions) {
    const path = `${STORAGE_PATHS.AVATARS}/${userId}/avatar.${ext}`
    const deleted = await deleteFile(path)
    if (deleted) return true
  }
  
  return false
}

// ============================================
// READ OPERATIONS
// ============================================

// Get file URL (with optional caching)
export async function getFileUrl(filePath: string): Promise<string | null> {
  try {
    const storage = getFirebaseStorage()
    const fileRef = ref(storage, filePath)
    return await getDownloadURL(fileRef)
  } catch (error) {
    console.error("Get URL error:", error)
    return null
  }
}

// Get file metadata
export async function getFileMetadata(filePath: string) {
  try {
    const storage = getFirebaseStorage()
    const fileRef = ref(storage, filePath)
    return await getMetadata(fileRef)
  } catch (error) {
    console.error("Get metadata error:", error)
    return null
  }
}

// List files in folder
export async function listUserFiles(
  folder: string,
  userId: string
): Promise<Array<{ name: string; path: string }>> {
  try {
    const storage = getFirebaseStorage()
    const folderRef = ref(storage, `${folder}/${userId}`)
    const result = await listAll(folderRef)

    return result.items.map((item) => ({
      name: item.name,
      path: item.fullPath,
    }))
  } catch (error) {
    console.error("List files error:", error)
    return []
  }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Check if file exists (avoid duplicate uploads)
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    const storage = getFirebaseStorage()
    const fileRef = ref(storage, filePath)
    await getMetadata(fileRef)
    return true
  } catch {
    return false
  }
}

// Calculate file hash for deduplication (client-side)
export async function calculateFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("")
}
