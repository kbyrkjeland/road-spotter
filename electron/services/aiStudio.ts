import { promises as fs } from 'fs';
import path from 'path';
import type { GenerateAiPhotoRequest, GenerateAiPhotoResult } from '../../src/types/desktop';

interface AiConfigFile {
  apiKey?: string;
  model?: string;
}

async function resolveGeminiConfig(userDataDir: string): Promise<{ apiKey: string; model: string } | null> {
  const envKey = process.env.GEMINI_API_KEY?.trim();
  if (envKey) {
    return {
      apiKey: envKey,
      model: process.env.ROAD_SPOTTER_IMAGE_MODEL?.trim() || 'gemini-2.5-flash-image'
    };
  }

  try {
    const cfgPath = path.join(userDataDir, 'ai-config.json');
    const raw = await fs.readFile(cfgPath, 'utf8');
    const parsed = JSON.parse(raw) as AiConfigFile;
    if (parsed.apiKey && parsed.apiKey.trim()) {
      return {
        apiKey: parsed.apiKey.trim(),
        model: parsed.model?.trim() || 'gemini-2.5-flash-image'
      };
    }
  } catch {
    // No local config file — use offline 3D Studio Render fallback
  }
  return null;
}

export async function generateNanoBananaPhoto(
  userDataDir: string,
  req: GenerateAiPhotoRequest
): Promise<GenerateAiPhotoResult> {
  const cfg = await resolveGeminiConfig(userDataDir);
  if (!cfg) {
    return {
      mode: 'offline_fallback',
      reason: 'Ingen GEMINI_API_KEY funnet — bruker innebygd 3D Studio-gjengivelse.'
    };
  }

  const prompt =
    `Automotive magazine hero photograph of a ${req.year} ${req.carName} (${req.category}) ` +
    `parked along a dramatic Norwegian scenic road near ${req.locationName}, crisp golden-hour Nordic light, ` +
    `wet asphalt reflections, 85mm f/2.0 mirrorless lens, photorealistic editorial photography, no text or watermarks.`;

  try {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cfg.model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] }
      })
    });

    if (!response.ok) {
      return {
        mode: 'offline_fallback',
        reason: `API-feil (${response.status}) — bruker innebygd 3D Studio-gjengivelse.`
      };
    }

    const json = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{
            inlineData?: { mimeType?: string; data?: string };
          }>;
        };
      }>;
    };

    const part = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data);
    if (!part?.inlineData?.data) {
      return {
        mode: 'offline_fallback',
        reason: 'Ingen bildedata i svar — bruker innebygd 3D Studio-gjengivelse.'
      };
    }

    const mime = part.inlineData.mimeType || 'image/png';
    return {
      mode: 'cloud',
      dataUrl: `data:${mime};base64,${part.inlineData.data}`
    };
  } catch (err) {
    return {
      mode: 'offline_fallback',
      reason: err instanceof Error ? err.message : 'Nettverksfeil — bruker 3D Studio-gjengivelse.'
    };
  }
}
