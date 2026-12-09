# DAC Vendataa Event Feedback

Official employee event feedback web application for **DAC Developers — Vendataa Senior Living Event (Harmony Site)**.

## 1. Add the Official DAC Developers Logo

Place the official DAC Developers logo inside the `public/` folder as:

- `public/dac-logo.png` (also supports `.svg`, `.webp`, or `.jpg`)

The header automatically displays the uploaded logo without substituting any placeholder artwork.

## 2. Configure Department Options

Add your official department names in `src/config/departments.ts`:

```ts
export const CONFIGURED_DEPARTMENTS: readonly string[] = [
  // Add official department names here
];
```

Or configure them via environment variable without editing code:

```env
VITE_DEPARTMENTS=Department A,Department B
```

## 3. Connect Google Sheets

1. Create a Google Sheet named: **`DAC – Vendataa Event Feedback Responses`**
2. In Google Cloud Console, enable the **Google Sheets API** and create a **Service Account** with a JSON key.
3. Share the Google Sheet with the Service Account email (`client_email`) as **Editor**.
4. Copy `.env.example` to `.env` and fill in:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY`
   - `GOOGLE_SHEET_ID` (from `https://docs.google.com/spreadsheets/d/<ID>/edit`)
   - `GOOGLE_SHEET_NAME` (optional, defaults to `Responses` or the first sheet tab)
5. Initialize and format the 11 column headers:

```bash
npm run sheet:setup
```

> **Note:** On the first submission, the backend also automatically creates the header row if row 1 is empty and always appends new responses (`INSERT_ROWS`) without overwriting existing rows.

## 4. Run Locally

```bash
npm install
npm run dev
```

## 5. Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket (or run `npx vercel`).
2. Import the project in Vercel (Framework Preset: **Vite**).
3. Add the server-side environment variables in **Vercel Project Settings → Environment Variables**:
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY`
   - `GOOGLE_SHEET_ID`
   - `GOOGLE_SHEET_NAME` (optional)
   - `VITE_DEPARTMENTS` (optional, if configuring departments via env)
4. Deploy. The frontend is served statically and `/api/submit-feedback` runs as a secure Vercel Serverless Function.
