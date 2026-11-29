# 🚄 MAHSR Connect — Production Deployment Guide (Render & Vercel)

This project is fully configured and ready for production deployment:
* **Backend (FastAPI + Uvicorn + SSE):** Deployed on **[Render](https://render.com/)**
* **Frontend (React 18 + Vite + Tailwind):** Deployed on **[Vercel](https://vercel.com/)**

---

## ⚡ Option 1: GitHub 1-Click Auto Deployment (Recommended)

### Step 1: Push this local Git repository to GitHub
1. Open [GitHub](https://github.com/new) and create a new repository named `mahsr-connect`.
2. Run these commands in your PowerShell/Terminal:
```powershell
git remote add origin https://github.com/<YOUR-GITHUB-USERNAME>/mahsr-connect.git
git branch -M main
git push -u origin main
```

---

### Step 2: Deploy Backend on Render (Free Tier)
1. Log in to [Render Dashboard](https://dashboard.render.com/).
2. Click **New +** > **Web Service**.
3. Connect your `mahsr-connect` GitHub repository.
4. Fill in the service settings (or Render will auto-read `render.yaml`):
   * **Name:** `mahsr-connect-api`
   * **Region:** Any (e.g., Singapore or Oregon)
   * **Runtime:** `Python 3`
   * **Build Command:** `pip install -r requirements.txt`
   * **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT --workers 1`
   * **Plan:** Free
5. Under **Environment Variables**, add:
   * `PYTHON_VERSION` = `3.11.8`
   * `DEMO_MODE` = `true`
6. Click **Create Web Service**.
7. Once deployed, copy your Render backend URL (e.g., `https://mahsr-connect-api.onrender.com`).
   * Verify it by opening `https://mahsr-connect-api.onrender.com/health` in your browser.

---

### Step 3: Deploy Frontend on Vercel
1. Log in to [Vercel](https://vercel.com/new).
2. Click **Add New...** > **Project**.
3. Import your `mahsr-connect` repository.
4. Vercel will automatically detect **Vite**:
   * **Framework Preset:** Vite
   * **Build Command:** `npm run build`
   * **Output Directory:** `dist`
5. Expand the **Environment Variables** section and add:
   * **Key:** `VITE_API_BASE_URL`
   * **Value:** `https://mahsr-connect-api.onrender.com` *(Replace with your actual Render URL from Step 2)*
6. Click **Deploy**.
7. In ~30 seconds, your site is live worldwide with an HTTPS `.vercel.app` domain!

---

## 💻 Option 2: Direct CLI Deployment

### Deploy Frontend directly using Vercel CLI:
```powershell
# Login to Vercel
npx vercel login

# Deploy production build
npx vercel --prod
```
During CLI prompt:
* Link to existing project? `No`
* Project name: `mahsr-connect`
* Directory: `./`
* Overwrite settings? `No`

---

## 🔒 Pre-Configured Files Included in this Repo

| File | Purpose |
|---|---|
| `vercel.json` | Vercel SPA routing rewrites, cache headers, and proxy rules |
| `.vercelignore` | Excludes Python/backend files from frontend Vercel builds |
| `render.yaml` | Render Infrastructure-as-Code Blueprint |
| `Procfile` | Standard Process definition (`web: uvicorn main:app...`) |
| `runtime.txt` | Locks Python version to `3.11.8` on Render |
| `requirements.txt` | Complete production dependencies including `gunicorn` and `uvicorn[standard]` |
| `.gitignore` | Ignores `node_modules`, `dist`, `.env`, and cache |
| `main.py` | Production CORS enabled for `*.vercel.app` & custom domains |
| `src/api/client.js` | Dynamically switches between Render API URL & local development |
