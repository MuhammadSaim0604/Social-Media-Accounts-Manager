# ContentPro — Backend Server

Express + TypeScript + Prisma (SQLite) + FFmpeg

## Prerequisites

- Node.js 18+
- FFmpeg installed and in PATH (`brew install ffmpeg` / `apt install ffmpeg`)

## Setup

```bash
cd server
npm install
npx prisma generate
npx prisma migrate dev --name init
```

## Run

```bash
npm run dev        # development (ts-node-dev)
npm run build      # compile TypeScript
npm start          # run compiled JS
```

## Environment Variables

Edit `.env`:

```
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-long-random-secret"
PORT=3000
BASE_URL="http://YOUR_LOCAL_IP:3000"
```

> **Important:** Set `BASE_URL` to your machine's local IP (e.g. `http://192.168.1.5:3000`) so the app and n8n can reach the server.

## API Overview

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | No | Register user |
| POST | /api/auth/login | No | Login |
| GET | /api/accounts | Yes | List accounts |
| POST | /api/accounts | Yes | Create account |
| GET | /api/accounts/:id | Yes | Account detail |
| PUT | /api/accounts/:id | Yes | Update account |
| DELETE | /api/accounts/:id | Yes | Delete account |
| GET | /api/accounts/:id/platforms | Yes | List platforms |
| POST | /api/accounts/:id/platforms | Yes | Add platform |
| PUT | /api/accounts/:id/platforms/:pid | Yes | Update platform |
| DELETE | /api/accounts/:id/platforms/:pid | Yes | Delete platform |
| GET | /api/projects | Yes | All projects |
| GET | /api/projects/pending | Yes | Pending projects |
| GET | /api/projects/:id | Yes | Project detail |
| PUT | /api/projects/:id/shots/reorder | Yes | Save shot order |
| DELETE | /api/projects/:id | Yes | Delete project |
| GET | /api/videos | Yes | Merged videos |
| GET | /api/videos/:id | Yes | Video detail |
| POST | /api/videos/:id/merge | Yes | Start FFmpeg merge |
| GET | /api/videos/:id/merge-status | Yes | Poll merge status |
| POST | /api/videos/:id/upload-record | Yes | Mark platform uploaded |
| DELETE | /api/videos/:id/upload-record/:pid | Yes | Unmark upload |
| GET | /api/dashboard/stats | Yes | Dashboard counts |
| POST | /api/webhook/:token | No | n8n webhook |
| GET | /uploads/:filename | No | Serve merged video |

## N8N Webhook Payload

```json
{
  "account_id": "not used — token identifies the account",
  "videos": [
    "https://example.com/shot1.mp4",
    "https://example.com/shot2.mp4"
  ]
}
```

Or with objects:

```json
{
  "videos": [
    { "video_url": "https://example.com/shot1.mp4" },
    { "video_url": "https://example.com/shot2.mp4" }
  ]
}
```

The webhook URL per account is shown in the app under Account Detail.
