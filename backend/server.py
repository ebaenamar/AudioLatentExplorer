"""
Backend server for TRUE latent space interpolation
Uses AudioCraft/MusicGen to encode audio → interpolate → decode
"""

from fastapi import FastAPI, File, UploadFile, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import torch
import torchaudio
from audiocraft.models import MusicGen
import numpy as np
import io
import os
from pathlib import Path

app = FastAPI(title="Audio Latent Interpolation API")

# Enable CORS for browser access
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify your domain
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Detect device (CUDA, MPS for Apple Silicon, or CPU)
if torch.cuda.is_available():
    device = "cuda"
    print("🚀 Using NVIDIA GPU (CUDA)")
elif torch.backends.mps.is_available():
    device = "mps"
    print("🍎 Using Apple Silicon GPU (MPS)")
else:
    device = "cpu"
    print("⚠️  Using CPU (slower)")

# Load MusicGen model
print("Loading MusicGen model...")
model = MusicGen.get_pretrained('facebook/musicgen-small')  # Use 'small' for faster inference
model = model.to(device)
print(f"✓ Model loaded on {device}!")

# Output directory
OUTPUT_DIR = Path("outputs")
OUTPUT_DIR.mkdir(exist_ok=True)


def load_audio_from_bytes(audio_bytes: bytes, sample_rate: int = 32000):
    """Load audio from bytes and resample to model's sample rate"""
    # Load audio
    audio_io = io.BytesIO(audio_bytes)
    waveform, sr = torchaudio.load(audio_io)
    
    # Resample if needed
    if sr != sample_rate:
        resampler = torchaudio.transforms.Resample(sr, sample_rate)
        waveform = resampler(waveform)
    
    # Convert to mono if stereo
    if waveform.shape[0] > 1:
        waveform = waveform.mean(dim=0, keepdim=True)
    
    return waveform


@app.post("/interpolate")
async def interpolate_audio(
    audio_a: UploadFile = File(...),
    audio_b: UploadFile = File(...),
    t: float = Form(0.5),
    duration: float = Form(10.0)
):
    """
    TRUE latent space interpolation
    
    Args:
        audio_a: First audio file (WAV)
        audio_b: Second audio file (WAV)
        t: Interpolation factor (0 = A, 1 = B)
        duration: Output duration in seconds
    
    Returns:
        Interpolated audio file
    """
    print(f"🎨 Interpolating: t={t}, duration={duration}s")
    
    # Load audio files
    audio_a_bytes = await audio_a.read()
    audio_b_bytes = await audio_b.read()
    
    wav_a = load_audio_from_bytes(audio_a_bytes, model.sample_rate)
    wav_b = load_audio_from_bytes(audio_b_bytes, model.sample_rate)
    
    # Ensure same length (take minimum)
    min_length = min(wav_a.shape[1], wav_b.shape[1])
    wav_a = wav_a[:, :min_length]
    wav_b = wav_b[:, :min_length]
    
    # Add batch dimension and move to device
    wav_a = wav_a.unsqueeze(0).to(device)  # [1, 1, samples]
    wav_b = wav_b.unsqueeze(0).to(device)
    
    with torch.no_grad():
        # 1. ENCODE: audio → latent space
        print("  1. Encoding audio A...")
        codes_a = model.compression_model.encode(wav_a)
        
        print("  2. Encoding audio B...")
        codes_b = model.compression_model.encode(wav_b)
        
        # 2. INTERPOLATE in latent space
        print(f"  3. Interpolating at t={t}...")
        codes_interp = (1 - t) * codes_a + t * codes_b
        
        # 3. DECODE: latent → audio
        print("  4. Decoding interpolated latent...")
        audio_interp = model.compression_model.decode(codes_interp)
    
    # Save output
    output_path = OUTPUT_DIR / f"interp_t{t:.2f}.wav"
    torchaudio.save(
        str(output_path),
        audio_interp.squeeze(0).cpu(),
        model.sample_rate
    )
    
    print(f"✓ Saved to {output_path}")
    
    return FileResponse(
        output_path,
        media_type="audio/wav",
        filename=f"interpolation_t{t:.2f}.wav"
    )


@app.post("/generate")
async def generate_from_prompt(
    prompt: str = Form(...),
    duration: float = Form(10.0)
):
    """
    Generate audio from text prompt
    
    Args:
        prompt: Text description
        duration: Output duration in seconds
    
    Returns:
        Generated audio file
    """
    print(f"🎵 Generating: '{prompt}' ({duration}s)")
    
    with torch.no_grad():
        # Generate
        wav = model.generate(
            descriptions=[prompt],
            progress=True
        )
    
    # Save output
    output_path = OUTPUT_DIR / f"generated_{hash(prompt)}.wav"
    torchaudio.save(
        str(output_path),
        wav.squeeze(0).cpu(),
        model.sample_rate
    )
    
    print(f"✓ Saved to {output_path}")
    
    return FileResponse(
        output_path,
        media_type="audio/wav",
        filename="generated.wav"
    )


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "model": "facebook/musicgen-small",
        "device": device,
        "mps_available": torch.backends.mps.is_available(),
        "cuda_available": torch.cuda.is_available()
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8080)
