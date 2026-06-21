# Content Production Management System — Full Plan

## Overview

A system where n8n sends AI-generated shot video URLs to a backend server, and a mobile app lets users review shots, arrange their order, trigger server-side FFmpeg merging, and track upload status across social media platforms.

---

## Folder Structure

```
/
├── plan.md
├── server/               # Express + TypeScript backend
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── types/
│   │   │   └── index.ts
│   │   ├── middleware/
│   │   │   ├── auth.ts
│   │   │   └── errorHandler.ts
│   │   ├── routes/
│   │   │   ├── auth.routes.ts
│   │   │   ├── accounts.routes.ts
│   │   │   ├── platforms.routes.ts
│   │   │   ├── projects.routes.ts
│   │   │   ├── shots.routes.ts
│   │   │   ├── videos.routes.ts
│   │   │   └── webhook.routes.ts
│   │   ├── controllers/
│   │   │   ├── auth.controller.ts
│   │   │   ├── accounts.controller.ts
│   │   │   ├── platforms.controller.ts
│   │   │   ├── projects.controller.ts
│   │   │   ├── shots.controller.ts
│   │   │   ├── videos.controller.ts
│   │   │   └── webhook.controller.ts
│   │   ├── services/
│   │   │   ├── merge.service.ts
│   │   │   └── storage.service.ts
│   │   ├── utils/
│   │   │   └── jwt.ts
│   │   └── index.ts
│   ├── uploads/          # merged videos stored here
│   ├── package.json
│   └── tsconfig.json
│
└── app/                  # React Native Expo app
    ├── src/
    │   ├── types/
    │   │   └── index.ts
    │   ├── api/
    │   │   ├── client.ts
    │   │   └── endpoints/
    │   │       ├── auth.api.ts
    │   │       ├── accounts.api.ts
    │   │       ├── platforms.api.ts
    │   │       ├── projects.api.ts
    │   │       ├── shots.api.ts
    │   │       └── videos.api.ts
    │   ├── store/
    │   │   ├── auth.store.ts
    │   │   ├── accounts.store.ts
    │   │   ├── projects.store.ts
    │   │   └── videos.store.ts
    │   ├── navigation/
    │   │   └── AppNavigator.tsx
    │   ├── screens/
    │   │   ├── auth/
    │   │   │   └── LoginScreen.tsx
    │   │   ├── dashboard/
    │   │   │   └── DashboardScreen.tsx
    │   │   ├── accounts/
    │   │   │   ├── AccountsListScreen.tsx
    │   │   │   ├── AccountDetailScreen.tsx
    │   │   │   └── CreateAccountScreen.tsx
    │   │   ├── platforms/
    │   │   │   ├── PlatformsScreen.tsx
    │   │   │   └── AddPlatformScreen.tsx
    │   │   ├── projects/
    │   │   │   ├── PendingReviewsScreen.tsx
    │   │   │   ├── ProjectDetailScreen.tsx
    │   │   │   ├── ShotArrangementScreen.tsx
    │   │   │   └── MergeConfirmScreen.tsx
    │   │   └── videos/
    │   │       ├── VideoLibraryScreen.tsx
    │   │       └── VideoDetailScreen.tsx
    │   └── components/
    │       ├── common/
    │       │   ├── Button.tsx
    │       │   ├── Card.tsx
    │       │   ├── Badge.tsx
    │       │   ├── LoadingSpinner.tsx
    │       │   └── EmptyState.tsx
    │       ├── shots/
    │       │   ├── ShotCard.tsx
    │       │   └── DraggableShotList.tsx
    │       └── videos/
    │           └── VideoPlayer.tsx
    ├── app.json
    ├── tailwind.config.js
    ├── babel.config.js
    ├── package.json
    └── tsconfig.json
```

---

## Database Schema (SQLite via Prisma)

```
User
  id, username, passwordHash, createdAt

SocialMediaAccount
  id, userId, name, niche, description, webhookToken, createdAt

PlatformAccount
  id, socialMediaAccountId, platform (YOUTUBE|TIKTOK|INSTAGRAM|FACEBOOK|X|OTHER), username, credentialsJson (optional), createdAt

Project
  id, socialMediaAccountId, status (PENDING_REVIEW|SHOTS_ARRANGED|MERGE_REQUESTED|MERGED|UPLOADING|FULLY_UPLOADED), mergedVideoPath, mergedVideoUrl, createdAt, updatedAt

Shot
  id, projectId, videoUrl, position, duration, createdAt

UploadRecord
  id, projectId, platformAccountId, uploadedAt
```

---

## Video Lifecycle

```
N8N Webhook → PENDING_REVIEW
User arranges shots → SHOTS_ARRANGED
User confirms merge → MERGE_REQUESTED
FFmpeg merges → MERGED
User marks uploads → UPLOADING / FULLY_UPLOADED
```

---

## Server API Endpoints

### Auth
- POST /api/auth/register
- POST /api/auth/login

### Social Media Accounts
- GET    /api/accounts
- POST   /api/accounts
- GET    /api/accounts/:id
- PUT    /api/accounts/:id
- DELETE /api/accounts/:id

### Platform Accounts
- GET    /api/accounts/:accountId/platforms
- POST   /api/accounts/:accountId/platforms
- PUT    /api/accounts/:accountId/platforms/:platformId
- DELETE /api/accounts/:accountId/platforms/:platformId

### Projects
- GET    /api/projects (all, with filters)
- GET    /api/projects/pending
- GET    /api/accounts/:accountId/projects
- GET    /api/projects/:id
- DELETE /api/projects/:id

### Shots
- GET    /api/projects/:projectId/shots
- PUT    /api/projects/:projectId/shots/reorder (save arrangement)

### Merge
- POST   /api/projects/:projectId/merge (trigger FFmpeg merge)
- GET    /api/projects/:projectId/merge-status

### Videos (merged)
- GET    /api/videos (all merged)
- GET    /api/videos/:projectId
- POST   /api/videos/:projectId/upload-record (mark platform as uploaded)
- DELETE /api/videos/:projectId/upload-record/:platformId

### Webhook (N8N integration)
- POST   /api/webhook/:webhookToken

### Static
- GET    /uploads/:filename (serve merged videos)

### Dashboard
- GET    /api/dashboard/stats

---

## App Screens & Flow

```
LoginScreen
    │
    ▼
DashboardScreen (stats: accounts, pending, merged, uploaded)
    ├── → AccountsListScreen
    │       ├── → CreateAccountScreen
    │       └── → AccountDetailScreen
    │               ├── → PlatformsScreen
    │               │       └── → AddPlatformScreen
    │               └── → (projects list for this account)
    │
    ├── → PendingReviewsScreen (all pending projects)
    │       └── → ProjectDetailScreen (view shots)
    │               └── → ShotArrangementScreen (drag to reorder)
    │                       └── → MergeConfirmScreen → triggers merge
    │
    └── → VideoLibraryScreen (merged videos)
            └── → VideoDetailScreen (play, download to gallery, mark uploaded)
```

---

## Key Technical Details

### Server
- Express + TypeScript
- Prisma ORM + SQLite (portable, no DB setup needed)
- bcrypt for password hashing
- JWT for auth (access token, 7d expiry)
- FFmpeg via `fluent-ffmpeg` for merging
- `axios` for downloading videos to temp dir
- `uuid` for webhook tokens
- `multer` not needed (no file uploads from client)
- Merged videos stored in `/uploads` dir, served statically
- Temp merge dirs cleaned after merge completes
- CORS enabled for all origins (dev)

### App
- Expo SDK 52
- `expo-router` NOT used — plain React Navigation v6 (Stack)
- NativeWind v4 (Tailwind CSS for RN)
- Zustand stores: auth, accounts, projects, videos
- `axios` instance with JWT interceptor
- `expo-av` for video playback
- `expo-media-library` for saving to gallery
- `react-native-draggable-flatlist` for shot reordering
- `@react-native-async-storage/async-storage` for token persistence
- `expo-secure-store` for token (more secure option)
- Video is fetched from server URL; if locally saved, play local file first

---

## Build Order

1. [x] plan.md
2. [x] Server: setup (package.json, tsconfig, prisma schema)
3. [x] Server: types
4. [x] Server: middleware (auth, error handler)
5. [x] Server: controllers + routes (auth, accounts, platforms, webhook, projects, shots, merge, videos, dashboard)
6. [x] Server: merge service (FFmpeg pipeline)
7. [x] App: setup (package.json, app.json, tailwind, babel)
8. [x] App: types
9. [x] App: API client + endpoints
10. [x] App: Zustand stores
11. [x] App: Navigation
12. [x] App: Screens (Login, Dashboard, Accounts, Platforms, Projects, Arrangement, Videos)
13. [x] App: Components (Button, Card, Badge, ShotCard, DraggableList, VideoPlayer)

## ✅ BUILD COMPLETE
