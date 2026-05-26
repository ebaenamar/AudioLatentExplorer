# Backend Server - TRUE Latent Space Interpolation

Este backend implementa **verdadera interpolación en espacio latente** usando AudioCraft/MusicGen.

## 🎯 Qué hace

```python
audio_A.wav → encoder → z_A (latent vector)
audio_B.wav → encoder → z_B (latent vector)
z_interp = (1-t) * z_A + t * z_B
z_interp → decoder → audio_interpolado.wav
```

## 🚀 Setup en tu Servidor

### 1. Requisitos

- Python 3.9+
- GPU con CUDA (recomendado) o CPU (más lento)
- 8GB+ RAM
- 10GB+ espacio en disco

### 2. Instalación

```bash
cd backend

# Crear entorno virtual
python3 -m venv venv
source venv/bin/activate  # Linux/Mac
# o
venv\Scripts\activate  # Windows

# Instalar dependencias
pip install -r requirements.txt
```

### 3. Ejecutar

```bash
# Con GPU
python server.py

# Solo CPU (más lento)
CUDA_VISIBLE_DEVICES="" python server.py
```

El servidor corre en `http://0.0.0.0:8080`

## 📡 API Endpoints

### POST /interpolate

Interpola entre dos archivos de audio.

**Request:**
```bash
curl -X POST http://localhost:8080/interpolate \
  -F "audio_a=@melody.wav" \
  -F "audio_b=@drums.wav" \
  -F "t=0.5" \
  -F "duration=10.0" \
  --output interpolated.wav
```

**Response:** Archivo WAV interpolado

### POST /generate

Genera audio desde texto.

**Request:**
```bash
curl -X POST http://localhost:8080/generate \
  -F "prompt=calm piano melody" \
  -F "duration=10.0" \
  --output generated.wav
```

**Response:** Archivo WAV generado

### GET /health

Health check.

**Response:**
```json
{
  "status": "healthy",
  "model": "facebook/musicgen-small",
  "device": "cuda"
}
```

## 🔧 Integración con Frontend

Actualiza `app-transformers.js`:

```javascript
async generateLatentInterpolation(indexA, indexB, t) {
    const formData = new FormData();
    
    // Convert audio buffers to WAV blobs
    const blobA = this.bufferToWaveBlob(this.audioBuffers[indexA]);
    const blobB = this.bufferToWaveBlob(this.audioBuffers[indexB]);
    
    formData.append('audio_a', blobA, 'audio_a.wav');
    formData.append('audio_b', blobB, 'audio_b.wav');
    formData.append('t', t);
    formData.append('duration', 10);
    
    // Call backend
    const response = await fetch('http://YOUR_SERVER:8080/interpolate', {
        method: 'POST',
        body: formData
    });
    
    const audioBlob = await response.blob();
    const arrayBuffer = await audioBlob.arrayBuffer();
    const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
    
    this.playBuffer(audioBuffer);
}
```

## 🐳 Deploy con Docker

```dockerfile
FROM python:3.9-slim

WORKDIR /app

# Install dependencies
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy code
COPY server.py .

# Expose port
EXPOSE 8080

# Run
CMD ["python", "server.py"]
```

```bash
docker build -t audio-latent-backend .
docker run -p 8080:8080 --gpus all audio-latent-backend
```

## ⚡ Optimizaciones

### Usar modelo más pequeño (más rápido):
```python
model = MusicGen.get_pretrained('facebook/musicgen-small')  # ~300MB
```

### Usar modelo más grande (mejor calidad):
```python
model = MusicGen.get_pretrained('facebook/musicgen-large')  # ~3.3GB
```

### Cachear modelo:
```python
model = MusicGen.get_pretrained('facebook/musicgen-small', cache_dir='/path/to/cache')
```

## 📊 Performance

| Modelo | Tamaño | GPU (RTX 3090) | CPU |
|--------|--------|----------------|-----|
| small  | 300MB  | ~2-3s          | ~30s |
| medium | 1.5GB  | ~5-7s          | ~60s |
| large  | 3.3GB  | ~10-15s        | ~120s |

## 🔒 Seguridad

Para producción, agrega:

```python
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://tu-dominio.com"],  # Especifica tu dominio
    allow_credentials=True,
    allow_methods=["POST"],
    allow_headers=["*"],
)
```

## 🐛 Troubleshooting

### Error: CUDA out of memory
```python
# Usa modelo más pequeño
model = MusicGen.get_pretrained('facebook/musicgen-small')

# O reduce batch size
torch.cuda.empty_cache()
```

### Error: Module not found
```bash
pip install --upgrade audiocraft
```

### Servidor muy lento
- Usa GPU en lugar de CPU
- Reduce `duration` parameter
- Usa modelo `small` en lugar de `large`

## ✅ Verificar que funciona

```bash
# 1. Start server
python server.py

# 2. Test health
curl http://localhost:8080/health

# 3. Test interpolation
curl -X POST http://localhost:8080/interpolate \
  -F "audio_a=@../audios/melody.wav" \
  -F "audio_b=@../audios/drum-kick.wav" \
  -F "t=0.5" \
  --output test_interp.wav

# 4. Play result
# Mac: afplay test_interp.wav
# Linux: aplay test_interp.wav
# Windows: start test_interp.wav
```

## 📝 Notas

- Primera ejecución descarga el modelo (~300MB-3.3GB)
- GPU recomendada para producción
- CPU funciona pero es ~10x más lento
- Modelo se carga en RAM/VRAM al iniciar
