# MYDIARY — deployment-ready starter

## Architecture
- Frontend: Vercel (`client/`)
- Backend: Render (`server/`)
- Database: MongoDB Atlas

## 1. MongoDB Atlas
Create a free cluster, a database user, and add your deployment network access rule. Copy the Atlas connection string and replace the password placeholder. Use database name `mydiary`.

## 2. GitHub
Extract this ZIP. Create a GitHub repository and upload/push the **contents** of this folder (so `client`, `server`, `vercel.json`, and `render.yaml` are at repository root). Never commit `.env` files.

## 3. Render backend
Create a new **Web Service** from the GitHub repository:
- Root Directory: `server`
- Build Command: `npm install`
- Start Command: `npm start`

Set environment variables in Render:
- `NODE_ENV=production`
- `PORT=10000`
- `MONGODB_URI` = Atlas connection string
- `JWT_SECRET` = long random secret (32+ characters)
- `CLIENT_URL` = deployed Vercel URL, e.g. `https://your-app.vercel.app`

Render provides `RENDER_EXTERNAL_URL`; backend listens on `PORT`.

## 4. Vercel frontend
Import the same GitHub repository in Vercel:
- Root Directory: `client`
- Framework: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

Set:
- `VITE_API_URL` = your Render service URL, e.g. `https://your-api.onrender.com/api`

Redeploy after setting environment variables.

## 5. Local development
Terminal 1:
```bash
cd server
cp .env.example .env
npm install
npm run dev
```
Terminal 2:
```bash
cd client
cp .env.example .env
npm install
npm run dev
```

This is a compact deployment-ready foundation: register/login, JWT-protected diary entry create/list/delete, and health check. Configure a real SMTP provider and email verification/password reset before production use. Do not use demo credentials or commit secrets.
