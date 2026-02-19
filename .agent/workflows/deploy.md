---
description: Deploying to Render (Backend) and Vercel (Frontend)
---

### 1. Preparation
Ensure you have a GitHub repository with your code pushed. The repo should contain both the root (backend) and the `gui` folder (frontend).

### 2. Deploy Backend to Render
1.  Go to [Render.com](https://render.com) and create a new **Web Service**.
2.  Connect your GitHub repository.
3.  Set the following settings:
    *   **Environment**: Node
    *   **Build Command**: `npm install`
    *   **Start Command**: `npm start`
4.  Add **Environment Variables**:
    *   `OLLAMA_HOST`: (Wait until step 4 to get this from Pinggy/Ngrok)
5.  Copy your Render URL (e.g., `https://my-antigravity-proxy.onrender.com`).

### 3. Deploy Frontend to Vercel
1.  Go to [Vercel.com](https://vercel.com) and create a new **Project**.
2.  Connect the same GitHub repository.
3.  Set the following settings:
    *   **Framework Preset**: Vite
    *   **Root Directory**: `gui`
4.  Add **Environment Variables**:
    *   `VITE_API_URL`: Your Render URL (from step 2).
5.  Deploy.

### 4. Connect Local Ollama
Since Ollama is on your local machine, Render needs a way to find it. Use **Pinggy** (no install needed):
1.  Run this in your local terminal:
    `ssh -p 443 -R0:localhost:11434 a.pinggy.io`
2.  Copy the URL Pinggy gives you (e.g., `https://random-id.a.pinggy.link`).
3.  Go back to **Render** -> Dashboard -> Environment Variables.
4.  Update `OLLAMA_HOST` to your new Pinggy URL.

### 5. Access
Open your Vercel URL, and your cloud-hosted chat bot will now communicate with your local Ollama!
