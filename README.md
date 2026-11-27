# LinkWazzAndVenn

Personal Link-in-Bio platform for **Wazz & Venn** — *Your Links, Your World.*

Built with React, TypeScript, Tailwind CSS, Vite, React Router, Lucide Icons, and Firebase (Authentication, Cloud Firestore, and Firebase Storage).

---

## Features

- **Public Link-in-Bio Page (`/`, `/:slug`)**:
  - Shared profile with customizable photo, display name, username, bio, status, and SEO metadata.
  - Highlighted Featured Link card, Social Media links grid, and Custom Links list with live search and category filters.
  - Responsive Photo Gallery with lightbox viewer and lazy loading.
  - Video Gallery supporting Firebase Storage MP4/WebM uploads and validated YouTube embeds (`youtube-nocookie.com`).
  - Light & Dark mode toggle, Web Share API / Clipboard Share modal, and QR Code generator with PNG & SVG downloads.
- **Protected Admin Dashboard (`/admin`)**:
  - Firebase Authentication login (`/admin/login`) with Email/Password and Google Sign-In.
  - Overview & detailed Analytics (`/admin`, `/admin/analytics`) with daily views/clicks SVG charts, timeframe filters, top clicked links, device categories, and referrer breakdown.
  - Profile & Custom Slug editor (`/admin/profile`).
  - Drag-and-drop Link Manager (`/admin/links`) with platform presets, icon picker, scheduling dates, featured toggle, and live preview.
  - Media Library (`/admin/media`) with upload progress bar, MIME/size validation, caption editing, and visibility controls.
  - Theme Customizer (`/admin/theme`) with live preview, colors, backgrounds, fonts, button styles, layout width, and light/dark/system modes.
  - Website Settings, Maintenance Mode, and JSON Backup Export (`/admin/settings`).

---

## Setup & Deployment Guide

### 1. Create a Firebase Project
1. Open the [Firebase Console](https://console.firebase.google.com/) and create a new project (or select your existing project).
2. Register a **Web App** inside Project Settings to obtain your Firebase SDK config (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`).

### 2. Enable Firebase Authentication
1. Go to **Build → Authentication → Sign-in method**.
2. Enable **Email/Password** (if you want to sign in with email & password at `/admin/login`) and/or **Google**.
3. Under **Users**, create your admin account (and verify its email), or add the admin UID to the Firestore `admins/{uid}` collection.

### 3. Create Cloud Firestore Database
1. Go to **Build → Firestore Database** and click **Create database**.
2. Choose your preferred region and start in **Production mode** (do NOT leave test mode enabled in production).

### 4. Enable Firebase Storage
1. Go to **Build → Storage** and click **Get started** to activate your default storage bucket.

### 5. Deploy Security Rules
1. Deploy the included `firestore.rules` and `storage.rules` using the Firebase CLI or Firebase Console:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```
2. Update `isBootstrappedAdmin()` in `firestore.rules` and `storage.rules` if you change the primary owner email.

### 6. Configure Environment Variables
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in your Firebase project values:
   ```env
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=...
   VITE_FIREBASE_PROJECT_ID=...
   VITE_FIREBASE_STORAGE_BUCKET=...
   VITE_FIREBASE_MESSAGING_SENDER_ID=...
   VITE_FIREBASE_APP_ID=...
   VITE_FIREBASE_DATABASE_ID=
   ```
   *(Leave `VITE_FIREBASE_DATABASE_ID` empty if using the default `(default)` Firestore database.)*

### 7. Run Locally
```bash
npm install
npm run dev
```
Open `http://localhost:3000`.

### 8. Deploy to Vercel
1. Push your repository to GitHub/GitLab/Bitbucket (ensure `.env.local` and `firebase-applet-config.json` with personal credentials are not exposed if using a public repo, or configure `VITE_FIREBASE_*` in Vercel).
2. Import the project in [Vercel](https://vercel.com/).
3. Framework preset: **Vite**, Build command: `npm run build`, Output directory: `dist`.
4. Add the `VITE_FIREBASE_*` environment variables in Vercel Project Settings → Environment Variables.
5. Add a `vercel.json` SPA rewrite (included in this project) so routes like `/admin` and `/venn` resolve cleanly on page reload.
6. Add your Vercel domain (`linkwazzandvenn.vercel.app`) to **Firebase Console → Authentication → Settings → Authorized domains**.

### 9. Connect a Custom Domain (Optional)
1. Add your custom domain in **Vercel → Project Settings → Domains** and update your DNS records as instructed.
2. Add the same custom domain to **Firebase Authentication → Authorized domains**.
3. Set the custom domain URL in **Admin → Settings & Backup** so Share links and QR codes point to it automatically.
