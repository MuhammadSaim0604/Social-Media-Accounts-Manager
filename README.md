# ContentPro — Content Production Management System

![ContentPro App](./assets/frame.png)

A system for reviewing, arranging, and merging AI-generated short-form video shots.

## Structure

```
/
├── server/     Express + TypeScript + Prisma (SQLite) + FFmpeg
└── new-app/    React Native Expo (SDK 52) + NativeWind + Zustand
```

## Quick Start

### 1. Start the Server

```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
```

Edit `server/.env` — set your machine's local IP in `BASE_URL`:
```
BASE_URL="http://192.168.1.5:3000"
```

```bash
npm run dev
```

### 2. Start the App

```bash
cd app
npm install
npm start
```

Open Expo Go → scan QR code → enter the same IP as Server URL on the login screen.

### 3. Set Up N8N

1. Open the app → create a Social Media Account  
2. Copy the **Webhook URL** shown in Account Detail  
3. In n8n, send a POST to that URL with:

```json
{
  "videos": [
    "https://your-video-url-1.mp4",
    "https://your-video-url-2.mp4"
  ]
}
```

4. The project appears in **Pending Reviews** in the app

## Video Lifecycle

```
N8N Webhook
    ↓
PENDING_REVIEW   — shows in Pending Reviews
    ↓
SHOTS_ARRANGED   — after drag-reorder saved
    ↓
MERGING          — FFmpeg running on server
    ↓
MERGED           — video ready, appears in library
    ↓
UPLOADING        — some platforms marked uploaded
    ↓
FULLY_UPLOADED   — all platforms marked uploaded
```

## Full documentation

- [Server README](server/README.md)
- [App README](app/README.md)
