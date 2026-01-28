
import { GoogleGenAI, Type } from "@google/genai";

export class GeminiService {
  private static async getClient() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  }

  /**
   * Enhanced exponential backoff with jitter and specific handling for Quota limits.
   */
  private static async withRetry<T>(fn: () => Promise<T>, retries = 5, baseDelay = 5000): Promise<T> {
    try {
      return await fn();
    } catch (error: any) {
      const errorStr = JSON.stringify(error).toLowerCase() + (error.message || "").toLowerCase();
      
      const isRateLimit = 
        errorStr.includes('429') || 
        errorStr.includes('resource_exhausted') || 
        errorStr.includes('quota') ||
        errorStr.includes('rate_limit') ||
        error.status === 429;
      
      if (retries > 0 && isRateLimit) {
        // We use a larger multiplier for quota exhaustion to avoid immediate re-triggering
        const jitter = Math.random() * 2000;
        const delay = baseDelay + jitter;
        console.warn(`[VIBEX QUOTA] API Limit reached. Cooling down for ${Math.round(delay)}ms... (${retries} retries left)`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.withRetry(fn, retries - 1, baseDelay * 2);
      }
      throw error;
    }
  }

  static async generateCaptions(imageBase64: string): Promise<string[]> {
    return this.withRetry(async () => {
      const ai = await this.getClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { text: "Analyze this image and suggest 5 funny, short, viral-style meme captions that would work well for it. Keep them punchy and relevant." },
            { inlineData: { mimeType: 'image/jpeg', data: imageBase64.split(',')[1] || imageBase64 } }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              captions: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING
                },
                description: "A list of 5 funny meme captions."
              }
            },
            required: ["captions"]
          }
        }
      });

      const data = JSON.parse(response.text || '{}');
      return data.captions || [];
    });
  }

  static async analyzeImage(imageBase64: string): Promise<string> {
    return this.withRetry(async () => {
      const ai = await this.getClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { text: "Provide a detailed analysis and description of this image. What is the main subject? What are the themes? Why would it make a good meme?" },
            { inlineData: { mimeType: 'image/jpeg', data: imageBase64.split(',')[1] || imageBase64 } }
          ]
        }
      });
      return response.text || "No analysis available.";
    });
  }

  static async detectShakiness(prompt: string): Promise<boolean> {
    return this.withRetry(async () => {
      const ai = await this.getClient();
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Prompt: "${prompt}". Does this prompt describe a high-motion scene that would likely benefit from post-generation stabilization? Answer ONLY 'YES' or 'NO'.`,
      });
      return response.text?.trim().toUpperCase().includes('YES') || false;
    });
  }

  static async stabilizeVideo(previousVideoRef: any, onStatusUpdate?: (msg: string) => void): Promise<{url: string, videoRef: any}> {
    return this.withRetry(async () => {
      const ai = await this.getClient();
      onStatusUpdate?.("Vibex Stabilization Engine: Smoothing frames...");

      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-generate-preview',
        prompt: 'Cinematic stabilization, smooth camera motion, remove jitter and handheld shake while maintaining quality.',
        video: previousVideoRef,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      while (!operation.done) {
        onStatusUpdate?.("Refining stability metrics... (Stage 2/2)");
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const videoData = operation.response?.generatedVideos?.[0]?.video;
      if (!videoData?.uri) throw new Error("Stabilization failed: No download link.");

      const response = await fetch(`${videoData.uri}&key=${process.env.API_KEY}`);
      const blob = await response.blob();
      return { url: URL.createObjectURL(blob), videoRef: videoData };
    });
  }

  static async reprocessVideo(videoRef: any, fxPrompt: string, onStatusUpdate?: (msg: string) => void): Promise<{url: string, videoRef: any}> {
    return this.withRetry(async () => {
      const ai = await this.getClient();
      onStatusUpdate?.("Neural Reprocessing: Applying permanent cinematic effects...");

      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-generate-preview',
        prompt: `Apply cinematic post-processing to this video: ${fxPrompt}`,
        video: videoRef,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      while (!operation.done) {
        onStatusUpdate?.("Rerendering frames with new grading... (60%)");
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const videoData = operation.response?.generatedVideos?.[0]?.video;
      if (!videoData?.uri) throw new Error("Reprocessing failed: No download link.");

      const response = await fetch(`${videoData.uri}&key=${process.env.API_KEY}`);
      const blob = await response.blob();
      return { url: URL.createObjectURL(blob), videoRef: videoData };
    });
  }

  static async generateVideo(prompt: string, imageBase64?: string, onStatusUpdate?: (msg: string) => void): Promise<{url: string, stabilized: boolean, videoRef: any}> {
    return this.withRetry(async () => {
      const ai = await this.getClient();
      onStatusUpdate?.("Starting video generation engine...");
      
      const config: any = {
        model: 'veo-3.1-fast-generate-preview',
        prompt: prompt,
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      };

      if (imageBase64) {
        config.image = {
          imageBytes: imageBase64.split(',')[1] || imageBase64,
          mimeType: 'image/png'
        };
      }

      let operation = await ai.models.generateVideos(config);

      while (!operation.done) {
        onStatusUpdate?.("Synthesizing frames... this might take a minute.");
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await this.withRetry(() => ai.operations.getVideosOperation({ operation: operation }));
      }

      const initialVideo = operation.response?.generatedVideos?.[0]?.video;
      if (!initialVideo?.uri) throw new Error("Video generation failed: No download link returned.");

      onStatusUpdate?.("Analyzing motion stability...");
      const needsStabilization = await this.detectShakiness(prompt);

      if (needsStabilization) {
        try {
          const result = await this.stabilizeVideo(initialVideo, onStatusUpdate);
          return { ...result, stabilized: true };
        } catch (e) {
          console.warn("Stabilization pass failed, returning original.", e);
        }
      }

      onStatusUpdate?.("Finalizing video asset...");
      const response = await fetch(`${initialVideo.uri}&key=${process.env.API_KEY}`);
      const blob = await response.blob();
      return { url: URL.createObjectURL(blob), stabilized: false, videoRef: initialVideo };
    });
  }
}
