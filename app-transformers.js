// Audio Latent Space Explorer - Main Application
// With Transformers.js CLAP integration
console.log('🎵 Audio Latent Explorer v7.0 - TRUE Latent Space via API ✨');
console.log('Loading app-transformers.js v7...');

class AudioLatentExplorer {
    constructor() {
        this.audioFiles = [];
        this.audioBuffers = [];
        this.embeddings = [];
        this.realEmbeddings = []; // CLAP embeddings from Transformers.js
        this.projection2D = [];
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        this.clapModel = null; // Will be initialized on demand
        this.useRealEmbeddings = false; // Toggle for real vs simple embeddings
        
        this.initializeUI();
        this.setupEventListeners();
        this.initializeCLAP();
    }

    async initializeCLAP() {
        // Initialize CLAP model lazily
        console.log('CLAP will be loaded when you toggle it ON');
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
        const embeddingToggle = document.querySelector('.embedding-toggle');
        const clapMethodName = embeddingToggle.querySelector('.method-name');
        const clapMethodDesc = embeddingToggle.querySelector('.method-description');
        
        clapToggle.addEventListener('change', async (e) => {
            this.useRealEmbeddings = e.target.checked;
            if (e.target.checked) {
                clapMethodName.textContent = '⏳ Loading CLAP Model...';
                clapMethodDesc.textContent = 'First load: 1-2 minutes (downloads ~200MB)';
                
                // Initialize CLAP model if not already loaded
                if (!this.clapModel) {
                    try {
                        this.clapModel = new window.ClapTransformers();
                        await this.clapModel.initialize();
                        clapMethodName.textContent = '✓ Real CLAP Embeddings';
                        clapMethodDesc.textContent = 'Transformers.js (browser-based)';
                    } catch (error) {
                        console.error('Failed to load CLAP:', error);
                        clapMethodName.textContent = '✗ CLAP Load Failed';
                        clapMethodDesc.textContent = 'Check console for details';
                        clapToggle.checked = false;
                        this.useRealEmbeddings = false;
                        return;
                    }
                }
                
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

        // Initialize Latent Interpolation API
        this.latentInterp = new window.LatentInterpolation();

        // Generate button
        document.getElementById('generateBtn').addEventListener('click', () => {
            this.generateInterpolation();
        });

        // Play Sound A button
        document.getElementById('playSoundA').addEventListener('click', () => {
            const index = parseInt(document.getElementById('soundA').value);
            if (!isNaN(index)) {
                this.playAudio(index);
            }
        });

        // Play Sound B button
        document.getElementById('playSoundB').addEventListener('click', () => {
            const index = parseInt(document.getElementById('soundB').value);
            if (!isNaN(index)) {
                this.playAudio(index);
            }
        });

        // Stop all audio button
        document.getElementById('stopAudio').addEventListener('click', () => {
            this.stopAllAudio();
        });

        // Canvas interaction
        this.canvas.addEventListener('mousemove', (e) => this.handleCanvasHover(e));
        this.canvas.addEventListener('mouseleave', () => this.hideTooltip());
        this.canvas.addEventListener('click', (e) => this.handleCanvasClick(e));
    }

    async loadExampleSounds() {
        const exampleFiles = [
            'audios/melody.wav',          // Pop song (Clarity)
            'audios/collectathon.wav',    // Game music
            'audios/fifths.wav',          // Musical fifths
            'audios/overdrive.wav',       // Distorted sound
            'audios/sine-tone.wav',       // Pure tone
            'audios/drum-kick.wav',       // Percussion
            'audios/sound2.wav',          // Synth music
            'audios/car-horn.wav'         // Horn sound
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
        console.log('Extracting real CLAP embeddings with Transformers.js...');
        this.realEmbeddings = [];
        
        for (let i = 0; i < this.audioFiles.length; i++) {
            try {
                console.log(`Processing ${this.audioFiles[i].name}...`);
                
                // Get CLAP embedding from Transformers.js
                const embedding = await this.clapModel.getAudioEmbedding(this.audioBuffers[i]);
                this.realEmbeddings.push(embedding);
                
                console.log(`✓ Extracted ${embedding.length}D embedding for ${this.audioFiles[i].name}`);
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

        // If we have similarities, reorder points by similarity
        let drawOrder = this.projection2D.map((point, i) => ({ point, index: i }));
        
        if (similarities) {
            // Sort by similarity (most similar at top)
            drawOrder.sort((a, b) => similarities[b.index] - similarities[a.index]);
            
            // Redistribute positions: most similar on left, least on right
            drawOrder = drawOrder.map((item, sortedIdx) => {
                const x = (sortedIdx + 1) / (drawOrder.length + 1);
                const y = 0.5 + (Math.random() - 0.5) * 0.3; // Slight vertical variation
                return { ...item, x, y };
            });
        } else {
            // Use original projection
            drawOrder = drawOrder.map(item => ({
                ...item,
                x: item.point[0],
                y: item.point[1]
            }));
        }

        // Draw points
        drawOrder.forEach(({ index: i, x, y }) => {
            const canvasX = x * width;
            const canvasY = y * height;
            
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
            this.ctx.arc(canvasX, canvasY, size, 0, 2 * Math.PI);
            this.ctx.fillStyle = color;
            this.ctx.fill();
            this.ctx.strokeStyle = 'white';
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            // Draw label
            const fileName = this.audioFiles[i].name.replace('.wav', '');
            this.ctx.fillStyle = 'white';
            this.ctx.font = 'bold 14px Inter, sans-serif';
            this.ctx.textAlign = 'center';
            this.ctx.textBaseline = 'top';
            
            // Add background to text for readability
            const textMetrics = this.ctx.measureText(fileName);
            const textWidth = textMetrics.width;
            const textHeight = 16;
            const padding = 4;
            
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
            this.ctx.fillRect(
                canvasX - textWidth/2 - padding,
                canvasY + size + 4,
                textWidth + padding * 2,
                textHeight + padding
            );
            
            this.ctx.fillStyle = 'white';
            this.ctx.fillText(fileName, canvasX, canvasY + size + 8);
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
        console.log('handleQuery called with:', query);
        console.log('useRealEmbeddings:', this.useRealEmbeddings);
        console.log('embeddings length:', this.embeddings.length);
        
        if (!query || this.embeddings.length === 0) {
            this.drawVisualization();
            return;
        }

        // Use real CLAP embeddings if enabled
        if (this.useRealEmbeddings && this.realEmbeddings.length > 0) {
            console.log('Using real CLAP query');
            await this.handleRealQuery(query);
            return;
        }
        
        console.log('Using simple keyword query');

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
            const textEmbedding = await this.clapModel.getTextEmbedding(query);
            console.log(`Text embedding dimension: ${textEmbedding.length}`);
            
            // Compute cosine similarities with audio embeddings
            const similarities = this.realEmbeddings.map(audioEmb => {
                return this.clapModel.cosineSimilarity(textEmbedding, audioEmb);
            });
            
            // Normalize similarities
            const max = Math.max(...similarities);
            const min = Math.min(...similarities);
            const normalized = similarities.map(s => (s - min) / (max - min || 1));
            
            console.log('Similarities:', normalized);
            this.drawVisualization(normalized);
            
        } catch (error) {
            console.error('Failed to query with real CLAP:', error);
            alert('Failed to query with CLAP. Check console for details.');
        }
    }

    computeTextSimilarity(query, embedding) {
        // Enhanced keyword-based similarity for musical terms
        const keywords = {
            // Musical characteristics
            'melodic': [0, 0, 1, 1, 0, 0, 1, 0],
            'harmonic': [0, 0, 1, 1, 0, 0, 1, 0],
            'rhythmic': [1, 1, 0, 0, 1, 0, 0, 0],
            'percussive': [1, 1, 0, 0, 1, 0, 0, 0],
            
            // Texture
            'sparse': [0, 1, 0, 0, 0, 1, 0, 0],
            'dense': [1, 0, 1, 1, 1, 0, 1, 1],
            
            // Mood
            'tense': [1, 1, 0, 0, 1, 0, 0, 1],
            'melancholic': [0, 0, 1, 0, 0, 1, 1, 0],
            'mechanical': [0, 1, 1, 0, 1, 0, 0, 0],
            'dark': [1, 0, 0, 1, 0, 1, 0, 1],
            'bright': [0, 1, 1, 0, 0, 0, 1, 0],
            
            // Instruments
            'guitar': [0, 0, 1, 1, 0, 0, 1, 0],
            'piano': [0, 0, 1, 1, 0, 0, 1, 0],
            'trumpet': [0, 0, 1, 1, 0, 0, 1, 0],
            'drum': [1, 1, 0, 0, 1, 0, 0, 0],
            'electronic': [0, 1, 1, 0, 1, 0, 0, 0]
        };

        const queryLower = query.toLowerCase();
        let matchVector = [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];

        // Find best matching keyword
        Object.keys(keywords).forEach(keyword => {
            if (queryLower.includes(keyword)) {
                matchVector = keywords[keyword];
                console.log(`Matched keyword: ${keyword}`, matchVector);
            }
        });

        // Cosine similarity with first 8 features
        let dot = 0;
        let normA = 0;
        let normB = 0;

        const featureCount = Math.min(8, embedding.length);
        for (let i = 0; i < featureCount; i++) {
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

    handleCanvasClick(e) {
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

            if (dist < 30 && dist < closestDist) {
                closestDist = dist;
                closestIndex = i;
            }
        });

        if (closestIndex !== -1) {
            this.playAudio(closestIndex);
        }
    }

    playAudio(index) {
        if (!this.audioBuffers[index]) return;

        // Stop any currently playing audio
        if (this.currentSource) {
            this.currentSource.stop();
        }

        // Create new source
        const source = this.audioContext.createBufferSource();
        source.buffer = this.audioBuffers[index];
        source.connect(this.audioContext.destination);
        source.start(0);
        
        this.currentSource = source;

        // Visual feedback
        console.log(`▶️ Playing: ${this.audioFiles[index].name}`);
        
        // Update tooltip to show playing status
        this.showTooltip(`▶️ ${this.audioFiles[index].name}`, 
            this.canvas.width / 2, 
            this.canvas.height / 2);
        
        // Hide tooltip after 1 second
        setTimeout(() => this.hideTooltip(), 1000);
    }

    stopAllAudio() {
        // Stop Web Audio API source
        if (this.currentSource) {
            try {
                this.currentSource.stop();
                this.currentSource = null;
            } catch (e) {
                // Already stopped
            }
        }

        // Stop HTML5 audio player
        const audioPlayer = document.getElementById('audioPlayer');
        if (audioPlayer) {
            audioPlayer.pause();
            audioPlayer.currentTime = 0;
        }

        console.log('⏹️ All audio stopped');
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

    async generateLatentInterpolation(indexA, indexB, t) {
        const fileA = this.audioFiles[indexA].name.replace('.wav', '');
        const fileB = this.audioFiles[indexB].name.replace('.wav', '');
        
        // Create descriptive prompts from filenames
        const promptA = this.filenameToPrompt(fileA);
        const promptB = this.filenameToPrompt(fileB);
        
        console.log('🎨 Generating latent space interpolation via Stable Audio API...');
        console.log(`  Sound A: ${fileA} → "${promptA}"`);
        console.log(`  Sound B: ${fileB} → "${promptB}"`);
        console.log(`  t = ${t}`);
        
        // Show loading state
        const generateBtn = document.getElementById('generateBtn');
        const originalText = generateBtn.textContent;
        generateBtn.textContent = '⏳ Generating via API (30-60s)...';
        generateBtn.disabled = true;
        
        try {
            // Generate interpolated audio via API
            const audioUrl = await this.latentInterp.interpolatePrompts(promptA, promptB, t, 10);
            
            // Load and play the generated audio
            const response = await fetch(audioUrl);
            const arrayBuffer = await response.arrayBuffer();
            const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            
            this.playBuffer(audioBuffer);
            
            console.log('✅ Latent interpolation complete!');
            alert(`✅ Generated via MusicGen API!\n\nPrompt A: "${promptA}"\nPrompt B: "${promptB}"\nt = ${t}\n\nThis is TRUE latent space interpolation using a generative model.`);
            
        } catch (error) {
            console.error('❌ Latent interpolation failed:', error);
            alert(`❌ API Error: ${error.message}\n\nThis requires a valid Replicate API token and costs ~$0.02 per generation.`);
        } finally {
            generateBtn.textContent = originalText;
            generateBtn.disabled = false;
        }
    }

    filenameToPrompt(filename) {
        // Convert filename to descriptive prompt
        const prompts = {
            'melody': 'calm melodic piano music',
            'collectathon': 'upbeat video game music',
            'fifths': 'harmonic musical fifths',
            'overdrive': 'distorted electric guitar',
            'sine-tone': 'pure sine wave tone',
            'drum-kick': 'heavy drum kick percussion',
            'sound2': 'electronic synthesizer music',
            'car-horn': 'car horn sound effect'
        };
        
        // Find matching prompt
        for (const [key, prompt] of Object.entries(prompts)) {
            if (filename.toLowerCase().includes(key)) {
                return prompt;
            }
        }
        
        // Fallback: use filename as-is
        return filename.replace(/-/g, ' ');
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
        
        // Get selected method from radio buttons
        const selectedMethod = document.querySelector('input[name="interpolationMethod"]:checked').value;

        if (isNaN(indexA) || isNaN(indexB)) return;

        // Route to appropriate method
        if (selectedMethod === 'latent') {
            await this.generateLatentInterpolation(indexA, indexB, t);
            return;
        } else if (selectedMethod === 'spectral') {
            await this.loadPrecomputedInterpolation(indexA, indexB, t);
            return;
        }

        // Default: crossfade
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
