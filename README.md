<div align="center">

# 🛡️ SENTINEL

### AI-Powered Real-Time Surveillance & Threat Detection

**Sentinel** is an intelligent video surveillance dashboard that uses **Google Gemini Vision AI** to analyze live camera feeds in real time, detect threats and suspicious activities, log incidents with captured evidence, and instantly notify security personnel via email.

Built with **Next.js 14** · **Gemini 2.5 Flash** · **Supabase** · **Nodemailer**

<br/>

![Sentinel Dashboard](docs/dashboard-preview.png)

</div>

---

## 📋 Table of Contents

- [Overview](#overview)
- [How It Works](#how-it-works)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Setup & Installation](#setup--installation)
- [Configuration](#configuration)
- [Database Setup](#database-setup)
- [Running the App](#running-the-app)
- [Usage Guide](#usage-guide)
- [API Reference](#api-reference)
- [Threat Detection](#threat-detection)
- [Email Alerts](#email-alerts)
- [Troubleshooting](#troubleshooting)
- [License](#license)

---

## Overview

Sentinel turns any device with a webcam into a smart security camera. It captures frames from a live video feed, sends them to Google's Gemini Vision AI for analysis, and automatically detects threats like violence, fire, intrusions, weapons, theft, and more. When a threat is detected, the system:

1. **Captures** the video frame as evidence
2. **Stores** the frame in Supabase Storage
3. **Logs** the incident in the database with full AI analysis details
4. **Notifies** assigned security contacts via richly formatted email alerts

All of this happens in real time with a configurable analysis interval (default: every 4 seconds).

---

## How It Works

```
┌──────────────┐     ┌──────────────────┐     ┌─────────────────────┐
│              │     │                  │     │                     │
│   Webcam /   │────▶│   Next.js App    │────▶│   Gemini Vision AI  │
│   Camera     │     │   (Browser)      │     │   (Frame Analysis)  │
│              │     │                  │     │                     │
└──────────────┘     └────────┬─────────┘     └──────────┬──────────┘
                              │                          │
                              │  base64 frame            │  JSON response
                              │                          │  (threat data)
                              ▼                          ▼
                     ┌──────────────────┐     ┌─────────────────────┐
                     │                  │     │                     │
                     │   /api/analyze   │◀────│   Structured Output │
                     │   (API Route)    │     │   (is_threat, type, │
                     │                  │     │    severity, etc.)  │
                     └────────┬─────────┘     └─────────────────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
           ┌───────────────┐   ┌───────────────┐
           │   Supabase    │   │   Nodemailer   │
           │   (Storage +  │   │   (SMTP Email  │
           │    Database)  │   │    Alerts)     │
           └───────────────┘   └───────────────┘
```

### Step-by-Step Flow

1. **User opens the Monitor page** and clicks "Start Camera" to activate their webcam
2. **User clicks "Start AI Analysis"** to begin the real-time analysis loop
3. **Every N seconds** (configurable), a frame is captured from the video feed
4. **The frame is sent** as a base64-encoded JPEG to the `/api/analyze` endpoint
5. **The API route passes the frame** to Gemini 2.5 Flash with a detailed surveillance prompt
6. **Gemini returns structured JSON** with: `is_threat`, `threat_type`, `severity`, `description`, `confidence`
7. **If no threat**: the result is displayed in the analysis log panel — no further action
8. **If a threat is detected**:
   - The frame is uploaded to Supabase Storage (`incident-frames` bucket)
   - An incident record is created in the `incidents` table
   - The system looks up contacts assigned to that camera
   - Each contact receives a formatted HTML email with the captured frame attached
   - The incident is marked as `notified: true`
9. **The dashboard updates** with live stats, recent incidents, and camera statuses

---

## Features

### 🎥 Live Video Monitoring
- Browser-based webcam streaming (no plugins required)
- Real-time video feed with live indicator
- Threat detection overlay on the video when threats are found
- Frame analysis counter and threat counter

### 🧠 AI Threat Detection
- Powered by **Google Gemini 2.5 Flash** Vision AI
- Detects 8 threat categories (violence, fire, intrusion, theft, weapons, accidents, suspicious behavior, vandalism)
- Structured JSON output with confidence scoring
- 4-tier severity classification (low → medium → high → critical)
- Configurable analysis interval and confidence threshold

### 📊 Dashboard
- Real-time overview of active cameras, incidents, alerts, and contacts
- Recent incidents table with severity badges
- Camera status grid
- Quick actions to navigate to monitoring or management pages

### 🚨 Incident Management
- Full incident log with filtering by severity
- Paginated incident table
- Detailed incident modal with captured frame, AI analysis, confidence score, and notification status
- Severity-coded badges and confidence bars

### 👥 Contact Management
- Create, edit, and delete notification contacts
- Role-based access: Admin, Security, Observer
- Assign contacts to specific cameras
- Contacts without camera assignments receive alerts for all cameras

### ⚙️ Settings & Configuration
- Camera CRUD management (add, edit, delete, status toggle)
- AI analysis interval (seconds between frame captures)
- Minimum confidence threshold (filter out low-confidence detections)
- Auto-analyze toggle
- Email and sound alert toggles
- System info panel

### ✉️ Email Alerts
- Rich HTML email templates with dark theme styling
- Captured incident frame embedded as inline attachment
- Severity-coded color scheme
- Includes: threat type, severity badge, camera name, detection time, confidence score, AI description

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | Next.js 14 (App Router) | React-based UI with server-side API routes |
| **Styling** | Vanilla CSS (custom design system) | Premium dark-mode UI with animations |
| **AI** | Google Gemini 2.5 Flash | Vision AI for frame analysis |
| **Database** | Supabase (PostgreSQL) | Structured data storage (cameras, contacts, incidents) |
| **Storage** | Supabase Storage | Incident frame image storage |
| **Email** | Nodemailer (SMTP) | Automated email alert delivery |
| **Icons** | React Icons (Font Awesome) | UI iconography |
| **Fonts** | Geist Sans / Geist Mono | Typography |

---

## Project Structure

```
sentinel/
├── database/
│   └── schema.sql              # PostgreSQL schema (run in Supabase SQL Editor)
├── docs/
│   └── dashboard-preview.png   # Screenshot for README
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── analyze/
│   │   │   │   └── route.ts    # Core: frame analysis + incident creation + email alerts
│   │   │   ├── cameras/
│   │   │   │   └── route.ts    # CRUD for cameras
│   │   │   ├── contacts/
│   │   │   │   └── route.ts    # CRUD for contacts + camera assignments
│   │   │   └── incidents/
│   │   │       └── route.ts    # Paginated incident queries with filters
│   │   ├── contacts/
│   │   │   └── page.tsx        # Contacts management page
│   │   ├── incidents/
│   │   │   └── page.tsx        # Incident log with filters and detail modal
│   │   ├── monitor/
│   │   │   └── page.tsx        # Live video feed + AI analysis panel
│   │   ├── settings/
│   │   │   └── page.tsx        # Camera management + config settings
│   │   ├── globals.css         # Complete design system (tokens, components, animations)
│   │   ├── layout.tsx          # Root layout with sidebar
│   │   └── page.tsx            # Dashboard (home page)
│   ├── components/
│   │   └── Sidebar.tsx         # Navigation sidebar
│   └── lib/
│       ├── email.ts            # SMTP email service with HTML templates
│       ├── gemini.ts           # Gemini Vision AI integration
│       └── supabase.ts         # Supabase clients + TypeScript interfaces
├── .env.local.example          # Environment variable template
├── next.config.mjs             # Next.js configuration
├── package.json                # Dependencies and scripts
└── tsconfig.json               # TypeScript configuration
```

---

## Prerequisites

Before setting up Sentinel, you'll need:

1. **Node.js** — v18 or later ([download](https://nodejs.org))
2. **Supabase Account** — Free tier works ([supabase.com](https://supabase.com))
3. **Google AI Studio API Key** — For Gemini Vision AI ([aistudio.google.com](https://aistudio.google.com))
4. **Gmail Account** *(or any SMTP provider)* — For sending email alerts
5. **A device with a webcam** — Built-in or USB camera

---

## Setup & Installation

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/sentinel.git
cd sentinel
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create Environment File

```bash
cp .env.local.example .env.local
```

### 4. Fill in Your Credentials

Open `.env.local` and configure each section (see [Configuration](#configuration) below).

---

## Configuration

Edit `.env.local` with your actual credentials:

### Supabase

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbG...your-anon-key
SUPABASE_SERVICE_ROLE_KEY=eyJhbG...your-service-role-key
```

**Where to find these:**
1. Go to [supabase.com](https://supabase.com) → Create a new project (or use existing)
2. Navigate to **Project Settings → API**
3. Copy the **Project URL**, **anon/public key**, and **service_role key**

### Google Gemini AI

```env
GEMINI_API_KEY=AIza...your-api-key
```

**Where to get this:**
1. Go to [aistudio.google.com](https://aistudio.google.com)
2. Click **"Get API Key"** → Create a key
3. Copy and paste it

### SMTP Email (Gmail Example)

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Sentinel Alerts" <your-email@gmail.com>
```

**Gmail App Password setup:**
1. Go to [myaccount.google.com/security](https://myaccount.google.com/security)
2. Enable **2-Step Verification** if not already enabled
3. Go to **App Passwords** → Generate a new one for "Mail"
4. Use the 16-character password as `SMTP_PASS`

> **Note:** Regular Gmail passwords won't work. You must use an App Password.

### App Settings

```env
NEXT_PUBLIC_APP_URL=http://localhost:3000
ANALYSIS_INTERVAL_MS=4000
MIN_CONFIDENCE_THRESHOLD=0.6
```

---

## Database Setup

### 1. Open Supabase SQL Editor

Go to your Supabase project → **SQL Editor**

### 2. Run the Schema

Copy the entire contents of `database/schema.sql` and execute it. This creates:

| Table | Purpose |
|-------|---------|
| `cameras` | Registered camera devices with name, location, and status |
| `contacts` | Alert notification recipients with role-based access |
| `camera_contacts` | Many-to-many junction: which contacts get alerts for which cameras |
| `incidents` | Detected threat events with AI analysis, severity, frames, and notification status |

### 3. Create Storage Bucket

1. Go to Supabase → **Storage**
2. Click **"New Bucket"**
3. Name: `incident-frames`
4. Set to **Public** (so frames can be displayed in the dashboard)

### 4. Enable Realtime (Optional)

For live dashboard updates:
1. Go to Supabase → **Database → Replication**
2. Enable replication for the `incidents` table

### 5. Seed Data (Optional)

The schema file includes optional seed data that creates:
- 3 sample cameras (Main Entrance, Parking Lot, Server Room)
- 2 sample contacts (Security Admin, Guard Station)
- Camera-contact assignments

---

## Running the App

### Development Mode

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

### Lint Check

```bash
npm run lint
```

---

## Usage Guide

### Step 1: Register Cameras

1. Go to **Settings** (`/settings`)
2. Click **"Add Camera"**
3. Enter a name (e.g., "Main Entrance") and location (e.g., "Building A - Front Door")
4. The camera is created with `inactive` status by default

### Step 2: Add Alert Contacts

1. Go to **Contacts** (`/contacts`)
2. Click **"Add Contact"**
3. Enter name, email, phone (optional), and role:
   - **Admin** — Receives all alerts, full access
   - **Security** — Receives assigned camera alerts
   - **Observer** — Receives assigned camera alerts (read-only role)
4. Optionally assign specific cameras to this contact
   - If no cameras assigned, the contact receives alerts for **all** cameras

### Step 3: Start Monitoring

1. Go to **Monitor** (`/monitor`)
2. Select a camera from the dropdown (if you have multiple)
3. Click **"Start Camera"** — your browser will request webcam permission
4. Once the video feed is active, click **"Start AI Analysis"**
5. Every 4 seconds (configurable), a frame is captured and analyzed by Gemini AI
6. Results appear in the **AI Analysis Log** panel on the right:
   - 🟢 **Clear** — No threat detected
   - 🟡/🟠/🔴/⚫ **Threat** — Severity badge with description
7. If a threat is detected, the video feed gets a colored border overlay showing the threat type

### Step 4: Review Incidents

1. Go to **Incidents** (`/incidents`)
2. Filter by severity: Critical, High, Medium, Low
3. Click any incident row to view the detail modal with:
   - Captured frame image
   - AI analysis description
   - Confidence score
   - Camera info
   - Notification status

### Step 5: Check Dashboard

The **Dashboard** (`/`) shows a real-time overview:
- Active camera count
- Total incidents
- Critical alerts count
- Alert contacts count
- Recent incidents table
- Camera status grid

---

## API Reference

### `POST /api/analyze`

The core analysis endpoint. Receives a video frame and returns AI analysis.

**Request:**
```json
{
  "frame": "<base64-encoded-jpeg>",
  "cameraId": "uuid-of-camera" 
}
```

**Response (no threat):**
```json
{
  "is_threat": false,
  "analysis": {
    "is_threat": false,
    "threat_type": "none",
    "severity": "low",
    "description": "Normal office environment with people working at desks.",
    "confidence": 0.95
  }
}
```

**Response (threat detected):**
```json
{
  "is_threat": true,
  "analysis": {
    "is_threat": true,
    "threat_type": "fire",
    "severity": "critical",
    "description": "Smoke and flames visible near the server rack.",
    "confidence": 0.92,
    "details": "Evacuate immediately and contact fire department."
  },
  "incident_id": "uuid-of-incident",
  "notified_contacts": 2
}
```

### `GET /api/cameras`
Returns all registered cameras.

### `POST /api/cameras`
Create a new camera. Body: `{ "name": "...", "location": "..." }`

### `PUT /api/cameras`
Update a camera. Body: `{ "id": "...", "name": "...", "location": "...", "status": "..." }`

### `DELETE /api/cameras?id=<uuid>`
Delete a camera by ID.

### `GET /api/contacts`
Returns all contacts with their camera assignments.

### `POST /api/contacts`
Create a contact. Body: `{ "name": "...", "email": "...", "phone": "...", "role": "admin|security|observer", "camera_ids": ["..."] }`

### `PUT /api/contacts`
Update a contact. Body: `{ "id": "...", "name": "...", "email": "...", ... }`

### `DELETE /api/contacts?id=<uuid>`
Delete a contact by ID.

### `GET /api/incidents`
Returns paginated incidents. Query params: `page`, `limit`, `severity`, `camera_id`

---

## Threat Detection

Sentinel's AI can detect the following threat categories:

| Threat Type | Description | Example Scenarios |
|-------------|-------------|-------------------|
| `violence` | Physical altercation, assault, fighting | Two people in a physical fight |
| `fire` | Fire, smoke, sparks, combustion | Smoke coming from equipment |
| `intrusion` | Unauthorized entry, breaking in | Someone forcing open a door |
| `theft` | Stealing, pickpocketing, shoplifting | Person grabbing items and running |
| `weapon` | Visible weapons | Gun or knife visible in frame |
| `accident` | Vehicle collision, falling, injury | Person falling down stairs |
| `suspicious_behavior` | Loitering, hiding face, casing | Person repeatedly checking windows |
| `vandalism` | Property damage, graffiti | Someone spray-painting a wall |

### Severity Levels

| Level | Color | Meaning | Action |
|-------|-------|---------|--------|
| `low` | 🟡 Yellow | Minor concern | Monitor situation |
| `medium` | 🟠 Orange | Needs attention | Investigate promptly |
| `high` | 🔴 Red | Immediate concern | Respond immediately |
| `critical` | ⚫ Dark Red | Emergency | Evacuate / Call authorities |

### Confidence Score

Each analysis includes a confidence score from `0.0` to `1.0`:
- **0.9–1.0** — Very high confidence
- **0.7–0.9** — High confidence
- **0.5–0.7** — Moderate confidence
- **Below 0.5** — Low confidence (consider adjusting threshold)

---

## Email Alerts

When a threat is detected, Sentinel sends a formatted HTML email to all assigned contacts. The email includes:

- **Subject line** with severity emoji, threat type, and camera name
- **Header** with severity-colored gradient
- **Captured frame** embedded as an inline image
- **Details section**: severity badge, camera name, detection time, confidence score
- **AI Analysis**: the full description from Gemini

The email uses a dark theme that matches the Sentinel dashboard style.

### Email Example Subject
```
🔴 [SENTINEL] HIGH — suspicious behavior detected at Main Entrance
```

---

## Troubleshooting

### "Camera access denied"
- Make sure your browser has permission to access the webcam
- Check `chrome://settings/content/camera` (Chrome) or equivalent
- Must be served over HTTPS in production (localhost is exempt)

### "supabaseUrl is required"
- Your `.env.local` is missing or has empty Supabase values
- Make sure you copied `.env.local.example` to `.env.local`
- Restart the dev server after changing env variables

### API routes return 500
- Usually means Supabase credentials are invalid or tables don't exist
- Run `database/schema.sql` in your Supabase SQL Editor
- Check that the `incident-frames` storage bucket exists

### Emails not sending
- Make sure you're using a Gmail **App Password**, not your regular password
- Check that 2-Step Verification is enabled on your Google account
- Verify `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` are correct
- Check server console for detailed error messages

### Gemini API errors
- Verify your `GEMINI_API_KEY` is valid
- Check that you have Gemini API access enabled in your Google Cloud project
- The model `gemini-2.5-flash-preview-04-17` requires API access — check availability in your region

### Build fails with type errors
- Run `npm run lint` to see all issues
- Make sure all dependencies are installed: `npm install`

---

## License

This project is private. All rights reserved.

---

<div align="center">
  <br/>
  <strong>Built with 🛡️ by Jackson</strong>
  <br/>
  <sub>Powered by Google Gemini AI · Supabase · Next.js</sub>
</div>
