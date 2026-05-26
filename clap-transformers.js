/**
 * CLAP Embeddings using Transformers.js (Browser-based)
 * Runs ONNX model directly in browser with WebAssembly
 * Note: Transformers.js loaded via CDN in HTML
 */

class ClapTransformers {
    constructor() {
        this.textModel = null;
        this.audioModel = null;
        this.tokenizer = null;
        this.processor = null;
        this.isLoaded = false;
        this.modelName = 'Xenova/clap-htsat-unfused';
    }

    async initialize() {
        if (this.isLoaded) return;

        console.log('Loading CLAP models (this may take 1-2 minutes on first load)...');
        
        try {
            // Load tokenizer and text model
            this.tokenizer = await AutoTokenizer.from_pretrained(this.modelName);
            this.textModel = await ClapTextModelWithProjection.from_pretrained(this.modelName);
            
            // Load audio processor and model
            this.processor = await AutoProcessor.from_pretrained(this.modelName);
            this.audioModel = await ClapModel.from_pretrained(this.modelName);
            
            this.isLoaded = true;
            console.log('✓ CLAP models loaded successfully!');
        } catch (error) {
            console.error('Failed to load CLAP models:', error);
            throw error;
        }
    }

    async getTextEmbedding(text) {
        if (!this.isLoaded) {
            await this.initialize();
        }

        try {
            // Tokenize text
            const inputs = await this.tokenizer(text, { padding: true, truncation: true });
            
            // Get embeddings
            const output = await this.textModel(inputs);
            const embedding = output.text_embeds.data;
            
            // Convert to array
            return Array.from(embedding);
        } catch (error) {
            console.error('Failed to get text embedding:', error);
            throw error;
        }
    }

    async getAudioEmbedding(audioBuffer) {
        if (!this.isLoaded) {
            await this.initialize();
        }

        try {
            // Convert audio buffer to the format expected by processor
            const audioData = this.audioBufferToArray(audioBuffer);
            
            // Process audio
            const inputs = await this.processor(audioData, { sampling_rate: audioBuffer.sampleRate });
            
            // Get embeddings
            const output = await this.audioModel(inputs);
            const embedding = output.audio_embeds.data;
            
            // Convert to array
            return Array.from(embedding);
        } catch (error) {
            console.error('Failed to get audio embedding:', error);
            throw error;
        }
    }

    audioBufferToArray(audioBuffer) {
        // Get mono channel
        const channelData = audioBuffer.getChannelData(0);
        return Array.from(channelData);
    }

    cosineSimilarity(embA, embB) {
        let dotProduct = 0;
        let normA = 0;
        let normB = 0;

        for (let i = 0; i < embA.length; i++) {
            dotProduct += embA[i] * embB[i];
            normA += embA[i] * embA[i];
            normB += embB[i] * embB[i];
        }

        return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
    }
}

// Export as global for use in main app
window.ClapTransformers = ClapTransformers;
