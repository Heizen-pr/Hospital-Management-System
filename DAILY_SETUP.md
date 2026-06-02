# Daily.co Setup Guide

## 1. Créer un compte Daily.co
Rendez-vous sur https://dashboard.daily.co et créez un compte gratuit.

## 2. Obtenir votre API Key
- Allez dans **Settings → Developers**
- Copiez votre **API Key**

## 3. Configurer votre .env.local
```env
DAILY_API_KEY=your_daily_api_key_here
```

## 4. Installer les dépendances
```bash
pnpm install
# ou
npm install
```

## 5. Lancer le projet
```bash
pnpm dev
```

## Comment ça fonctionne

### API Route: `/api/daily-room`
- Reçoit un `roomName` (= l'appointmentId Firebase)
- Crée la room Daily si elle n'existe pas encore
- Génère un **meeting token** sécurisé pour le participant
- Le médecin reçoit un token `is_owner: true` (peut terminer la réunion)
- Le patient reçoit un token `is_owner: false`

### Hook: `lib/daily/useDailyCall.ts`
- Même interface que l'ancien `useAgoraCall`
- Charge le SDK Daily dynamiquement (browser-only)
- Expose: `join()`, `leave()`, `toggleMute()`, `toggleVideo()`

### Composant: `components/daily/DailyVideoGrid.tsx`
- Remplace `AgoraVideoGrid`
- Affiche la vidéo locale (PiP) + vidéo distante (plein écran)

## Plan gratuit Daily.co
- 10 000 minutes participant/mois gratuites
- Suffisant pour les tests et une utilisation modérée
