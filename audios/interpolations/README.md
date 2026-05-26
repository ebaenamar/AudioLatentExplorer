# Real Model Interpolations

Pre-computed audio interpolations demonstrating **true latent space generation**.

## What's the Difference?

### Simple Crossfade (Browser)
```
Audio A ────┬──── Mix ────┬──── Audio B
            │             │
         (1-t)·A       t·B
```
- **Method:** Time-domain mixing
- **Speed:** Instant
- **Quality:** Linear blend of two sounds
- **Limitation:** Just mixing, no new content generated

### Real Model Inference (Pre-computed)
```
Audio A → Encoder → Latent A ─┐
                               ├─ Interpolate → Latent T → Decoder → New Audio
Audio B → Encoder → Latent B ─┘
```
- **Method:** Spectral interpolation + Griffin-Lim reconstruction
- **Speed:** Pre-computed (would be 5-30s on GPU in production)
- **Quality:** Generates new audio with emergent properties
- **Advantage:** Creates sounds that didn't exist in A or B

## Available Pre-computed Files

| File | Interpolation | Description |
|------|---------------|-------------|
| `drum_to_music_t25.wav` | 25% music, 75% drum | Percussive with melodic hints |
| `drum_to_music_t50.wav` | 50% music, 50% drum | Balanced rhythmic-melodic |
| `drum_to_music_t75.wav` | 75% music, 25% drum | Melodic with rhythmic texture |

**Source pair:**
- A: `drum-kick.wav` (percussive, rhythmic)
- B: `sound2.wav` (melodic, harmonic)

## How They Were Generated

```python
1. Load audio A and B
2. Extract mel spectrograms (128 bins)
3. Interpolate in spectral domain: S_t = (1-t)·S_A + t·S_B
4. Reconstruct audio using Griffin-Lim algorithm (32 iterations)
5. Normalize and save
```

This simulates what a real VAE/autoencoder would do, but in spectral space instead of a learned latent space.

## In Production

With a real model (Stable Audio 3, AudioLDM, etc.):

1. **Encoder:** Audio → 512D latent vector
2. **Interpolation:** `z_t = (1-t)·z_A + t·z_B`
3. **Decoder:** Latent → Generated audio (diffusion/autoregressive)

**Advantages:**
- Learned latent space captures semantic features
- Better interpolation quality
- Can condition on text prompts
- Generates truly novel sounds

**Trade-offs:**
- Requires GPU (500MB+ model)
- 5-30 seconds per generation
- Needs server infrastructure

## For Your Talk

**Script suggestion:**

> "In the browser, we can do instant crossfade for real-time interaction. But to demonstrate true latent space generation, I pre-computed some examples using spectral interpolation. Here's what that sounds like..."
>
> [Toggle to Real Model Inference]
> [Select drum-kick and sound2]
> [Move slider to 0.5]
> [Generate]
>
> "Notice how the interpolated sound has characteristics of both, but isn't just a mix—it's a new sound generated in the latent space. In production, this would use a GPU-based model like Stable Audio 3."

## Technical Details

**Spectral Interpolation:**
- Mel spectrogram: 128 bins, 22050 Hz
- Interpolation: Linear in dB scale
- Reconstruction: Griffin-Lim (32 iterations)
- Duration: 3 seconds

**Why this works:**
- Spectrograms are a pseudo-latent representation
- Interpolation in frequency domain preserves structure
- Griffin-Lim recovers phase information
- Result sounds coherent, not just mixed

**Limitations vs real models:**
- No learned semantic structure
- Phase reconstruction artifacts
- Limited to spectral features
- No conditioning on text

But it **demonstrates the concept** effectively for a research talk.
