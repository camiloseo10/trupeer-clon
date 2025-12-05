import { GoogleGenAI, Type, Modality } from "@google/genai";
import { SubtitleCue } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Extracts a specified number of frames from a video file as base64 data URLs.
 * @param videoFile The video file to process.
 * @param frameCount The number of frames to extract.
 * @returns A promise that resolves to an array of base64 encoded image strings.
 */
const extractFramesFromVideo = (videoFile: File, frameCount: number): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.src = URL.createObjectURL(videoFile);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const frames: string[] = [];

    video.onloadedmetadata = () => {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const duration = video.duration;
      if (duration === 0) {
        reject(new Error("Video duration is 0, cannot extract frames."));
        return;
      }

      let framesExtracted = 0;
      let seekedCount = 0;
      
      const onSeeked = () => {
        seekedCount++;
        if (seekedCount < frameCount) return;

        if (!ctx) {
          reject(new Error("Could not get canvas context."));
          return;
        }
        ctx.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
        const base64Data = canvas.toDataURL('image/jpeg').split(',')[1];
        frames.push(base64Data);
        framesExtracted++;

        if (framesExtracted === frameCount) {
           URL.revokeObjectURL(video.src);
           video.removeEventListener('seeked', onSeeked);
           resolve(frames);
        }
      }

      video.addEventListener('seeked', onSeeked);

      for (let i = 0; i < frameCount; i++) {
        const time = (duration / (frameCount + 1)) * (i + 1);
        video.currentTime = time;
      }
    };
    
    video.onerror = (e) => {
      reject(new Error("Failed to load video file."));
    };
  });
};


export const generateOptimizedScriptFromVideo = async (videoFile: File): Promise<string> => {
    try {
        const frames = await extractFramesFromVideo(videoFile, 5);
        const imageParts = frames.map(frame => ({
            inlineData: {
                data: frame,
                mimeType: 'image/jpeg'
            }
        }));

        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: {
                parts: [
                    { text: "Analiza los siguientes fotogramas de un video tutorial y genera directamente un guion optimizado y pulido. La narración debe ser fluida, concisa, clara y profesional, como si la hubiera editado un experto para eliminar muletillas, pausas innecesarias y divagaciones. El guion debe explicar lo que se muestra en las imágenes de forma eficaz. Devuelve únicamente el texto del guion final, sin comentarios adicionales." },
                    ...imageParts
                ]
            },
        });

        return response.text;
    } catch (error) {
        console.error("Error generating optimized script from video:", error);
        throw new Error("No se pudo generar el guion optimizado a partir del video.");
    }
};

export const translateScript = async (script: string, language: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Translate the following text to ${language}. Only return the translated text, with no extra formatting or comments. Text: "${script}"`,
    });
    return response.text;
  } catch (error) {
    console.error(`Error translating script to ${language}:`, error);
    throw new Error(`Could not translate script to ${language}.`);
  }
};

const subtitleCueSchema = {
  type: Type.OBJECT,
  properties: {
    startTime: { 
      type: Type.NUMBER,
      description: 'The start time of the subtitle cue in seconds (e.g., 0.0, 2.5, 5.1).'
    },
    endTime: { 
      type: Type.NUMBER,
      description: 'The end time of the subtitle cue in seconds (e.g., 2.3, 4.9, 7.2).'
    },
    text: { 
      type: Type.STRING,
      description: 'The text content of the subtitle cue.'
    }
  },
  required: ['startTime', 'endTime', 'text']
};

export const generateSubtitlesFromScript = async (script: string): Promise<SubtitleCue[]> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Given the following script, break it down into timed subtitle cues suitable for a video. Estimate the start and end times for each cue in seconds, assuming a natural, moderate reading pace. Each cue should be a short, readable phrase or sentence. Script: "${script}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: subtitleCueSchema,
        },
      },
    });

    const jsonText = response.text.trim();
    const parsedCues = JSON.parse(jsonText);
    
    if (!Array.isArray(parsedCues)) {
        throw new Error("La respuesta de la IA no es un array válido de subtítulos.");
    }
    
    return parsedCues as SubtitleCue[];
  } catch (error) {
    console.error("Error generating subtitles:", error);
    throw new Error("Could not generate subtitles from the script.");
  }
};

export const generateTTS = async (script: string, voiceName: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: script }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }, // e.g., 'Kore' (male), 'Puck' (female)
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("No audio data received from API.");
    }
    return base64Audio;
  } catch (error) {
    console.error("Error generating TTS:", error);
    throw new Error("Could not generate AI voice.");
  }
};