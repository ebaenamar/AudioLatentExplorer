# Deploy to Render (or other cloud platforms)

## Option 1: Render (Recommended)

### Steps:

1. **Push to GitHub:**
```bash
cd /Users/e.baena/CascadeProjects/audio-latent-explorer-web
git init
git add .
git commit -m "Initial commit: Audio Latent Explorer with Transformers.js"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/audio-latent-explorer.git
git push -u origin main
```

2. **Deploy on Render:**
   - Go to https://render.com
   - Click "New +" → "Static Site"
   - Connect your GitHub repo
   - Settings:
     - **Build Command:** `npm install`
     - **Publish Directory:** `.`
   - Click "Create Static Site"

3. **Done!** Your site will be live at `https://audio-latent-explorer.onrender.com`

---

## Option 2: Netlify

### Steps:

1. **Install Netlify CLI:**
```bash
npm install -g netlify-cli
```

2. **Deploy:**
```bash
cd /Users/e.baena/CascadeProjects/audio-latent-explorer-web
netlify deploy --prod
```

3. **Follow prompts:**
   - Create & configure site
   - Publish directory: `.`

---

## Option 3: Vercel

### Steps:

1. **Install Vercel CLI:**
```bash
npm install -g vercel
```

2. **Deploy:**
```bash
cd /Users/e.baena/CascadeProjects/audio-latent-explorer-web
vercel --prod
```

---

## Important Notes

### CORS Headers for Transformers.js

The app needs these headers for SharedArrayBuffer (required by ONNX Runtime):

```
Cross-Origin-Embedder-Policy: require-corp
Cross-Origin-Opener-Policy: same-origin
```

**Render:** Already configured in `render.yaml`  
**Netlify:** Add to `netlify.toml` (already included)  
**Vercel:** Add to `vercel.json` (create if needed)

### Model Download

- First load downloads ~200MB CLAP model
- Cached in browser after first load
- Users need good internet connection

### Performance

- Model inference runs in browser (WebAssembly)
- No server costs for inference
- Works offline after first load

---

## Testing Locally

```bash
# Start server
python3 -m http.server 8000

# Or with Node
npx http-server -p 8000

# Open browser
open http://localhost:8000
```

---

## Troubleshooting

### "SharedArrayBuffer is not defined"

**Solution:** Ensure CORS headers are set correctly.

For local testing, use:
```bash
npx http-server -p 8000 --cors
```

### Model fails to load

**Solution:** Check browser console for errors. Ensure:
- Good internet connection
- Browser supports WebAssembly
- ~200MB free disk space for cache

### Audio files don't load

**Solution:** Ensure all audio files are in `audios/` directory and committed to git.

---

## Cost Estimate

**Render Free Tier:**
- ✅ Static sites are FREE
- ✅ 100GB bandwidth/month
- ✅ Global CDN
- ✅ Automatic HTTPS

**Netlify Free Tier:**
- ✅ 100GB bandwidth/month
- ✅ 300 build minutes/month
- ✅ Automatic HTTPS

**Vercel Free Tier:**
- ✅ 100GB bandwidth/month
- ✅ Unlimited sites
- ✅ Automatic HTTPS

**All options are FREE for this project!** 🎉

---

## After Deploy

Share your link:
- `https://audio-latent-explorer.onrender.com`
- `https://audio-latent-explorer.netlify.app`
- `https://audio-latent-explorer.vercel.app`

The app will work globally with real CLAP embeddings running in the browser!
