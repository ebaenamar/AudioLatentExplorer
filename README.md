# Audio Latent Space Explorer (Web)

**Pure JavaScript implementation — no Python, no dependencies hell**

---

## Overview

Interactive web application for exploring audio in latent space. Built with vanilla JavaScript, Web Audio API, and D3.js.

### Features

- **Drag & drop audio upload** — WAV, MP3, OGG supported
- **Real-time visualization** — Canvas-based 2D projection
- **Semantic queries** — Text-based sound filtering
- **Audio interpolation** — Crossfade between sounds
- **Zero installation** — Runs directly in browser

---

## Quick Start

### Local Development

```bash
cd audio-latent-explorer-web

# Option 1: Python simple server
python3 -m http.server 8000

# Option 2: Node.js http-server
npx http-server -p 8000

# Option 3: VS Code Live Server
# Right-click index.html → Open with Live Server
```

Open `http://localhost:8000` in your browser.

---

## Usage

### 1. Upload Audio Files

**Option A: Use Example Sounds**
- Click "Load Example Sounds" button
- 5 diverse samples load automatically
- Ready to explore immediately

**Option B: Upload Your Own**
- Drag & drop audio files onto the upload area
- Or click to browse and select files
- Supports WAV, MP3, OGG formats

### 2. Moment A — Semantic Navigation

- Type queries like "dark and tense" or "sparse"
- Click preset buttons for quick exploration
- Watch the map reorganize based on similarity

### 3. Moment B — Generative Interpolation

- Select two sounds from the dropdowns
- Move the slider to interpolate between them
- Click "Generate" to hear the result

---

## Architecture

### Technologies

- **HTML5** — Semantic structure
- **CSS3** — Academic aesthetic (Inter font, minimal design)
- **Vanilla JavaScript** — No frameworks, pure ES6+
- **Web Audio API** — Audio processing and playback
- **Canvas API** — 2D visualization
- **D3.js** — (Optional) Enhanced visualizations

### How It Works

**Audio Feature Extraction:**
```javascript
- RMS Energy (loudness)
- Zero-Crossing Rate (brightness)
- Spectral bins (frequency distribution)
→ 12-dimensional feature vector per sound
```

**Dimensionality Reduction:**
```javascript
- Simple PCA-like projection
- Maps 12D → 2D for visualization
- Preserves relative distances
```

**Text Similarity:**
```javascript
- Keyword matching (sparse, dense, tense, etc.)
- Cosine similarity with feature vectors
- Real-time map reorganization
```

**Interpolation:**
```javascript
- Linear crossfade in time domain
- Weighted sum: (1-t)·A + t·B
- Generates intermediate audio
```

---

## Deployment

### Deploy to Netlify

```bash
# Install Netlify CLI
npm install -g netlify-cli

# Deploy
cd audio-latent-explorer-web
netlify deploy --prod
```

### Deploy to Vercel

```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
cd audio-latent-explorer-web
vercel --prod
```

### Deploy to GitHub Pages

```bash
# Push to GitHub
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/audio-latent-explorer.git
git push -u origin main

# Enable GitHub Pages
# Settings → Pages → Source: main branch
```

---

## Browser Compatibility

| Browser | Version | Status |
|---------|---------|--------|
| Chrome | 90+ | ✅ Full support |
| Firefox | 88+ | ✅ Full support |
| Safari | 14+ | ✅ Full support |
| Edge | 90+ | ✅ Full support |

**Requirements:**
- Web Audio API support
- Canvas API support
- ES6+ JavaScript support
- File API support

---

## Limitations

### Current Implementation

- **Feature extraction:** Simplified (no deep learning embeddings)
- **Projection:** Basic PCA approximation (not UMAP/t-SNE)
- **Text matching:** Keyword-based (not semantic embeddings)
- **Interpolation:** Time-domain crossfade (not latent space)

### Future Enhancements

- **ONNX Runtime Web** — Run actual ML models in browser
- **TensorFlow.js** — Deep audio embeddings
- **Web Workers** — Offload processing to background threads
- **WebGL** — 3D visualization with Three.js
- **Web MIDI** — Interactive sound generation

---

## File Structure

```
audio-latent-explorer-web/
├── index.html          # Main HTML structure
├── styles.css          # Academic aesthetic styling
├── app.js              # Core application logic
├── README.md           # This file
└── netlify.toml        # Deployment configuration (optional)
```

---

## Advantages Over Python Version

✅ **No installation** — Works immediately in browser  
✅ **No dependencies** — Pure JavaScript, no pip/conda  
✅ **No version conflicts** — Browser handles compatibility  
✅ **Instant deployment** — Netlify/Vercel in 30 seconds  
✅ **Shareable** — Send link, anyone can use it  
✅ **Cross-platform** — Windows, Mac, Linux, mobile  
✅ **Offline capable** — Can be made into PWA  

---

## License

MIT License — See LICENSE file for details
