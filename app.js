// Audio Latent Space Explorer - Main Application
// Pure JavaScript implementation with Web Audio API

class AudioLatentExplorer {
    constructor() {
        this.audioFiles = [];
        this.audioBuffers = [];
        this.embeddings = [];
        this.realEmbeddings = []; // CLAP embeddings from API
        this.projection2D = [];
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.apiBackend = new AudioModelAPI(); // Initialize API backend
        this.useRealEmbeddings = false; // Toggle for real vs simple embeddings
        
        this.initializeUI();
        this.setupEventListeners();
    }

    initializeUI() {
        // Canvas setup
        this.canvas = document.getElementById('mapCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        // Tooltip
        this.tooltip = document.getElementById('tooltip');
    }

    resizeCanvas() {
        const container = this.canvas.parentElement;
        this.canvas.width = container.clientWidth - 80;
        this.canvas.height = 600;
        this.drawVisualization();
    }

    setupEventListeners() {
        // File upload
        const uploadArea = document.getElementById('uploadArea');
        const fileInput = document.getElementById('fileInput');

        uploadArea.addEventListener('click', () => fileInput.click());
        
        uploadArea.addEventListener('dragover', (e) => {
            e.preventDefault();
            uploadArea.classList.add('drag-over');
        });

        uploadArea.addEventListener('dragleave', () => {
            uploadArea.classList.remove('drag-over');
        });

        uploadArea.addEventListener('drop', (e) => {
            e.preventDefault();
            uploadArea.classList.remove('drag-over');
            this.handleFiles(e.dataTransfer.files);
        });

        fileInput.addEventListener('change', (e) => {
            this.handleFiles(e.target.files);
        });

        // Load examples button
        document.getElementById('loadExamplesBtn').addEventListener('click', () => {
            this.loadExampleSounds();
        });

        // Tabs
        document.querySelectorAll('.tab').forEach(tab => {
            tab.addEventListener('click', () => this.switchTab(tab.dataset.tab));
        });

        // Real CLAP toggle
        const clapToggle = document.getElementById('useRealCLAP');
        const clapMethodName = document.querySelectorAll('.method-name')[0];
        const clapMethodDesc = document.querySelectorAll('.method-description')[0];
        
        clapToggle.addEventListener('change', async (e) => {
            this.useRealEmbeddings = e.target.checked;
            if (e.target.checked) {
                clapMethodName.textContent = '✓ Real CLAP Embeddings';
                clapMethodDesc.textContent = 'HuggingFace API (2-5s per query)';
                
                // Extract real embeddings for loaded audio
                if (this.audioFiles.length > 0) {
                    await this.extractRealEmbeddings();
                }
            } else {
                clapMethodName.textContent = 'Simple Features';
                clapMethodDesc.textContent = 'Browser-based (instant)';
            }
        });

        // Query input
        const queryInput = document.getElementById('queryInput');
        queryInput.addEventListener('input', (e) => this.handleQuery(e.target.value));
        queryInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleQuery(e.target.value);
        });

        // Preset buttons
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                queryInput.value = btn.dataset.query;
                this.handleQuery(btn.dataset.query);
            });
        });

        // Interpolation slider
        const slider = document.getElementById('interpolationSlider');
        const sliderValue = document.getElementById('sliderValue');
        slider.addEventListener('input', (e) => {
            const value = (e.target.value / 100).toFixed(2);
            sliderValue.textContent = value;
        });

        // Method toggle
        const toggle = document.getElementById('useRealModel');
        const methodName = document.querySelector('.method-name');
        const methodDesc = document.querySelector('.method-description');
        
        toggle.addEventListener('change', (e) => {
            if (e.target.checked) {
                methodName.textContent = '✓ Real Model Inference';
                methodDesc.textContent = 'Spectral interpolation + Griffin-Lim (pre-computed)';
            } else {
                methodName.textContent = 'Simple Crossfade';
                methodDesc.textContent = 'Time-domain mixing (instant)';
            }
        });

        // Generate button
        document.getElementById('generateBtn').addEventListener('click', () => {
            this.generateInterpolation();
        });

        // Canvas interaction
        this.canvas.addEventListener('mousemove', (e) => this.handleCanvasHover(e));
        this.canvas.addEventListener('mouseleave', () => this.hideTooltip());
    }

    async loadExampleSounds() {
        const exampleFiles = [
            'audios/car-horn.wav',
            'audios/drum-kick.wav',
            'audios/rain.wav',
            'audios/sound2.wav',
            'audios/sprite.wav'
        ];

        const fileList = document.getElementById('fileList');
        fileList.innerHTML = '';
        this.audioFiles = [];
        this.audioBuffers = [];

        for (const url of exampleFiles) {
            try {
                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
                
                // Create a fake File object for consistency
                const fileName = url.split('/').pop();
                const file = new File([arrayBuffer], fileName, { type: 'audio/wav' });
                
                this.audioFiles.push(file);
                this.audioBuffers.push(audioBuffer);
                
                // Add to UI
                const fileItem = document.createElement('div');
                fileItem.className = 'file-item';
                fileItem.textContent = fileName;
                fileList.appendChild(fileItem);
            } catch (error) {
                console.error(`Failed to load ${url}:`, error);
            }
        }

        // Update sound selectors
        this.updateSoundSelectors();

        // Extract embeddings and create visualization
        await this.processAudioFiles();
    }

    async handleFiles(files) {
        const fileList = document.getElementById('fileList');
        fileList.innerHTML = '';

        for (const file of files) {
            if (!file.type.startsWith('audio/')) continue;

            this.audioFiles.push(file);
            
            // Add to UI
            const fileItem = document.createElement('div');
            fileItem.className = 'file-item';
            fileItem.textContent = file.name;
            fileList.appendChild(fileItem);

            // Load audio buffer
            const arrayBuffer = await file.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            this.audioBuffers.push(audioBuffer);
        }

        // Update sound selectors
        this.updateSoundSelectors();

        // Extract embeddings and create visualization
        await this.processAudioFiles();
    }

    async processAudioFiles() {
        // Extract simple audio features as embeddings
        this.embeddings = this.audioBuffers.map(buffer => this.extractFeatures(buffer));
        
        // Create 2D projection using simple dimensionality reduction
        this.projection2D = this.simpleProjection(this.embeddings);
        
        // Draw visualization
        this.drawVisualization();
    }

    async extractRealEmbeddings() {
        console.log('Extracting real CLAP embeddings...');
        this.realEmbeddings = [];
        
        for (let i = 0; i < this.audioFiles.length; i++) {
            try {
                // Convert audio buffer to blob
                const blob = await this.bufferToBlob(this.audioBuffers[i]);
                
                // Get CLAP embedding from API
                const embedding = await this.apiBackend.getAudioEmbedding(blob);
                this.realEmbeddings.push(embedding);
                
                console.log(`✓ Extracted embedding for ${this.audioFiles[i].name}`);
            } catch (error) {
                console.error(`Failed to extract embedding for ${this.audioFiles[i].name}:`, error);
                // Fallback to simple features
                this.realEmbeddings.push(this.embeddings[i]);
            }
        }
        
        // Update projection with real embeddings
        this.projection2D = this.simpleProjection(this.realEmbeddings);
        this.drawVisualization();
        
        console.log('✓ All real embeddings extracted');
    }

    async bufferToBlob(buffer) {
        const wav = this.bufferToWave(buffer);
        return wav;
    }

    extractFeatures(audioBuffer) {
        // Extract simple audio features (spectral centroid, RMS, zero-crossing rate, etc.)
        const channelData = audioBuffer.getChannelData(0);
        const features = [];

        // RMS Energy
        let rms = 0;
        for (let i = 0; i < channelData.length; i++) {
            rms += channelData[i] * channelData[i];
        }
        rms = Math.sqrt(rms / channelData.length);
        features.push(rms);

        // Zero Crossing Rate
        let zeroCrossings = 0;
        for (let i = 1; i < channelData.length; i++) {
            if ((channelData[i] >= 0 && channelData[i-1] < 0) || 
                (channelData[i] < 0 && channelData[i-1] >= 0)) {
                zeroCrossings++;
            }
        }
        features.push(zeroCrossings / channelData.length);

        // Spectral features (simplified)
        const fftSize = 2048;
        const numBins = 10;
        for (let bin = 0; bin < numBins; bin++) {
            const start = Math.floor((bin / numBins) * channelData.length);
            const end = Math.floor(((bin + 1) / numBins) * channelData.length);
            let binEnergy = 0;
            for (let i = start; i < end; i++) {
                binEnergy += Math.abs(channelData[i]);
            }
            features.push(binEnergy / (end - start));
        }

        return features;
    }

    simpleProjection(embeddings) {
        // Simple PCA-like projection to 2D
        if (embeddings.length === 0) return [];

        // Center the data
        const dim = embeddings[0].length;
        const means = new Array(dim).fill(0);
        
        embeddings.forEach(emb => {
            emb.forEach((val, i) => means[i] += val);
        });
        means.forEach((_, i) => means[i] /= embeddings.length);

        const centered = embeddings.map(emb => 
            emb.map((val, i) => val - means[i])
        );

        // Simple 2D projection (take first two principal components approximation)
        const projected = centered.map(emb => {
            return [
                emb[0] * 10 + emb[1] * 5,  // First component
                emb[2] * 8 + emb[3] * 4    // Second component
            ];
        });

        // Normalize to canvas space
        const xValues = projected.map(p => p[0]);
        const yValues = projected.map(p => p[1]);
        const xMin = Math.min(...xValues);
        const xMax = Math.max(...xValues);
        const yMin = Math.min(...yValues);
        const yMax = Math.max(...yValues);

        return projected.map(([x, y]) => [
            ((x - xMin) / (xMax - xMin)) * 0.8 + 0.1,
            ((y - yMin) / (yMax - yMin)) * 0.8 + 0.1
        ]);
    }

    drawVisualization(similarities = null) {
        if (!this.ctx || this.projection2D.length === 0) return;

        const { width, height } = this.canvas;
        
        // Clear canvas
        this.ctx.clearRect(0, 0, width, height);

        // Draw points
        this.projection2D.forEach((point, i) => {
            const x = point[0] * width;
            const y = point[1] * height;
            
            // Size based on similarity if available
            const baseSize = 8;
            const size = similarities ? 
                baseSize + (similarities[i] * 20) : 
                baseSize;

            // Color based on similarity
            const color = similarities ?
                this.getColorForSimilarity(similarities[i]) :
                '#6366f1';

            // Draw circle
            this.ctx.beginPath();
            this.ctx.arc(x, y, size, 0, 2 * Math.PI);
            this.ctx.fillStyle = color;
            this.ctx.fill();
            this.ctx.strokeStyle = 'white';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();
        });
    }

    getColorForSimilarity(similarity) {
        // Viridis-like color scale
        const t = similarity;
        const r = Math.floor(68 + (253 - 68) * t);
        const g = Math.floor(1 + (231 - 1) * t);
        const b = Math.floor(84 + (37 - 84) * t);
        return `rgb(${r}, ${g}, ${b})`;
    }

    async handleQuery(query) {
        if (!query || this.embeddings.length === 0) {
            this.drawVisualization();
            return;
        }

        // Use real CLAP embeddings if enabled
        if (this.useRealEmbeddings && this.realEmbeddings.length > 0) {
            await this.handleRealQuery(query);
            return;
        }

        // Simple text-to-feature matching (keyword-based)
        const similarities = this.embeddings.map(emb => {
            return this.computeTextSimilarity(query, emb);
        });

        // Normalize similarities
        const max = Math.max(...similarities);
        const min = Math.min(...similarities);
        const normalized = similarities.map(s => (s - min) / (max - min || 1));

        this.drawVisualization(normalized);
    }

    async handleRealQuery(query) {
        try {
            console.log(`Querying with real CLAP: "${query}"`);
            
            // Get text embedding from CLAP
            const textEmbedding = await this.apiBackend.getTextEmbedding(query);
            
            // Compute cosine similarities with audio embeddings
            const similarities = this.realEmbeddings.map(audioEmb => {
                return this.apiBackend.cosineSimilarity(textEmbedding, audioEmb);
            });
            
            // Normalize similarities
            const max = Math.max(...similarities);
            const min = Math.min(...similarities);
            const normalized = similarities.map(s => (s - min) / (max - min || 1));
            
            console.log('Similarities:', normalized);
            this.drawVisualization(normalized);
            
        } catch (error) {
            console.error('Failed to query with real CLAP:', error);
            alert('Failed to query with CLAP API. Check console for details.');
        }
    }

    computeTextSimilarity(query, embedding) {
        // Simple keyword-based similarity
        const keywords = {
            'sparse': [0, 1, 0, 0],
            'dense': [1, 0, 1, 1],
            'tense': [1, 1, 0, 0],
            'melancholic': [0, 0, 1, 0],
            'mechanical': [0, 1, 1, 0],
            'dark': [1, 0, 0, 1],
            'bright': [0, 1, 1, 0]
        };

        const queryLower = query.toLowerCase();
        let matchVector = [0.5, 0.5, 0.5, 0.5];

        Object.keys(keywords).forEach(keyword => {
            if (queryLower.includes(keyword)) {
                matchVector = keywords[keyword];
            }
        });

        // Cosine similarity with first 4 features
        let dot = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < 4; i++) {
            dot += matchVector[i] * embedding[i];
            normA += matchVector[i] * matchVector[i];
            normB += embedding[i] * embedding[i];
        }

        return dot / (Math.sqrt(normA) * Math.sqrt(normB) || 1);
    }

    handleCanvasHover(e) {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        // Find closest point
        let closestIndex = -1;
        let closestDist = Infinity;

        this.projection2D.forEach((point, i) => {
            const px = point[0] * this.canvas.width;
            const py = point[1] * this.canvas.height;
            const dist = Math.sqrt((x - px) ** 2 + (y - py) ** 2);

            if (dist < 20 && dist < closestDist) {
                closestDist = dist;
                closestIndex = i;
            }
        });

        if (closestIndex !== -1) {
            this.showTooltip(this.audioFiles[closestIndex].name, e.clientX, e.clientY);
        } else {
            this.hideTooltip();
        }
    }

    showTooltip(text, x, y) {
        this.tooltip.textContent = text;
        this.tooltip.style.left = x + 10 + 'px';
        this.tooltip.style.top = y + 10 + 'px';
        this.tooltip.classList.add('visible');
    }

    hideTooltip() {
        this.tooltip.classList.remove('visible');
    }

    updateSoundSelectors() {
        const soundA = document.getElementById('soundA');
        const soundB = document.getElementById('soundB');

        soundA.innerHTML = '';
        soundB.innerHTML = '';

        this.audioFiles.forEach((file, i) => {
            const optionA = document.createElement('option');
            optionA.value = i;
            optionA.textContent = file.name;
            soundA.appendChild(optionA);

            const optionB = document.createElement('option');
            optionB.value = i;
            optionB.textContent = file.name;
            soundB.appendChild(optionB);
        });

        if (this.audioFiles.length > 1) {
            soundB.selectedIndex = 1;
        }
    }

    async loadPrecomputedInterpolation(indexA, indexB, t) {
        // Map to available pre-computed files
        // We only have drum_to_music at t=0.25, 0.5, 0.75
        const fileA = this.audioFiles[indexA].name;
        const fileB = this.audioFiles[indexB].name;
        
        // Check if this is the drum-kick to sound2 pair
        if ((fileA.includes('drum') && fileB.includes('sound2')) ||
            (fileA.includes('sound2') && fileB.includes('drum'))) {
            
            // Find closest t value
            let tValue = 50;
            if (t < 0.375) tValue = 25;
            else if (t > 0.625) tValue = 75;
            
            const url = `audios/interpolations/drum_to_music_t${tValue}.wav`;
            
            try {
                const response = await fetch(url);
                const arrayBuffer = await response.arrayBuffer();
                const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
                
                this.playBuffer(audioBuffer);
            } catch (error) {
                console.error('Failed to load pre-computed interpolation:', error);
                alert('Pre-computed interpolation not available for this pair. Only drum-kick ↔ sound2 is available.');
            }
        } else {
            alert('Pre-computed interpolations only available for: drum-kick ↔ sound2\n\nTry selecting those sounds, or use Simple Crossfade mode.');
        }
    }

    async generateInterpolation() {
        const indexA = parseInt(document.getElementById('soundA').value);
        const indexB = parseInt(document.getElementById('soundB').value);
        const t = parseFloat(document.getElementById('interpolationSlider').value) / 100;
        const useRealModel = document.getElementById('useRealModel').checked;

        if (isNaN(indexA) || isNaN(indexB)) return;

        // Check if we should use pre-computed real model interpolations
        if (useRealModel) {
            await this.loadPrecomputedInterpolation(indexA, indexB, t);
            return;
        }

        const bufferA = this.audioBuffers[indexA];
        const bufferB = this.audioBuffers[indexB];

        // Simple crossfade interpolation
        const length = Math.min(bufferA.length, bufferB.length);
        const interpolatedBuffer = this.audioContext.createBuffer(
            2,
            length,
            this.audioContext.sampleRate
        );

        for (let channel = 0; channel < 2; channel++) {
            const outputData = interpolatedBuffer.getChannelData(channel);
            const inputA = bufferA.getChannelData(Math.min(channel, bufferA.numberOfChannels - 1));
            const inputB = bufferB.getChannelData(Math.min(channel, bufferB.numberOfChannels - 1));

            for (let i = 0; i < length; i++) {
                outputData[i] = inputA[i] * (1 - t) + inputB[i] * t;
            }
        }

        // Play the interpolated audio
        this.playBuffer(interpolatedBuffer);
    }

    playBuffer(buffer) {
        const source = this.audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(this.audioContext.destination);
        source.start();

        // Update audio player
        const audioPlayer = document.getElementById('audioPlayer');
        const blob = this.bufferToWave(buffer);
        const url = URL.createObjectURL(blob);
        audioPlayer.src = url;
    }

    bufferToWave(buffer) {
        const length = buffer.length * buffer.numberOfChannels * 2;
        const arrayBuffer = new ArrayBuffer(44 + length);
        const view = new DataView(arrayBuffer);

        // WAV header
        const writeString = (offset, string) => {
            for (let i = 0; i < string.length; i++) {
                view.setUint8(offset + i, string.charCodeAt(i));
            }
        };

        writeString(0, 'RIFF');
        view.setUint32(4, 36 + length, true);
        writeString(8, 'WAVE');
        writeString(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, buffer.numberOfChannels, true);
        view.setUint32(24, buffer.sampleRate, true);
        view.setUint32(28, buffer.sampleRate * buffer.numberOfChannels * 2, true);
        view.setUint16(32, buffer.numberOfChannels * 2, true);
        view.setUint16(34, 16, true);
        writeString(36, 'data');
        view.setUint32(40, length, true);

        // Write audio data
        const offset = 44;
        for (let i = 0; i < buffer.length; i++) {
            for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
                const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[i]));
                view.setInt16(offset + (i * buffer.numberOfChannels + channel) * 2, sample * 0x7FFF, true);
            }
        }

        return new Blob([arrayBuffer], { type: 'audio/wav' });
    }

    switchTab(tabName) {
        document.querySelectorAll('.tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.tab === tabName);
        });

        document.querySelectorAll('.tab-content').forEach(content => {
            content.classList.toggle('active', content.id === tabName);
        });
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new AudioLatentExplorer();
});
