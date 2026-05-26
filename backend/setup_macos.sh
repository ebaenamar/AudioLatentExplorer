#!/bin/bash
# Setup script for macOS (Apple Silicon M3 Max)

echo "🍎 Setting up Audio Latent Backend for macOS..."

# Check Python version
python_version=$(python3 --version 2>&1 | awk '{print $2}')
echo "Python version: $python_version"

# Create virtual environment
echo "Creating virtual environment..."
python3 -m venv venv

# Activate virtual environment
echo "Activating virtual environment..."
source venv/bin/activate

# Upgrade pip
echo "Upgrading pip..."
pip install --upgrade pip

# Install PyTorch with MPS support (Apple Silicon)
echo "Installing PyTorch with MPS (Metal Performance Shaders) support..."
pip install torch torchvision torchaudio

# Install other dependencies
echo "Installing dependencies..."
pip install -r requirements.txt

# Test MPS availability
echo ""
echo "Testing Apple Silicon GPU (MPS) support..."
python3 -c "import torch; print(f'MPS available: {torch.backends.mps.is_available()}'); print(f'MPS built: {torch.backends.mps.is_built()}')"

echo ""
echo "✅ Setup complete!"
echo ""
echo "To start the server:"
echo "  source venv/bin/activate"
echo "  python server.py"
echo ""
echo "Expected performance on M3 Max:"
echo "  - Model loading: ~10-20 seconds (first time)"
echo "  - Interpolation: ~3-5 seconds per request"
echo "  - Memory usage: ~2-4 GB"
