import { GoogleGenAI, Type } from '@google/genai';

export interface TriageRequestInput {
  species: string;
  age?: string;
  symptoms: string;
  duration?: string;
  locationArea?: string;
  imageBase64?: string;
}

export interface TriageAssessment {
  urgencyLevel: 'CRITICAL' | 'URGENT' | 'MODERATE' | 'LOW';
  summary: string;
  possibleCauses: string[];
  immediateFirstAid: string[];
  redFlags: string[];
  recommendedAction: string;
  dispatchRescue: boolean;
  recommendedSpecialty: string;
  disclaimer: string;
}

const MAX_IMAGE_CHARS = 5_500_000;

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  if (!dataUrl || dataUrl.length > MAX_IMAGE_CHARS) return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  return {
    mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1],
    data: match[2],
  };
}

export async function runVeterinaryTriage(input: TriageRequestInput): Promise<TriageAssessment> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY is not configured on the server.');
    (err as Error & { statusCode?: number }).statusCode = 503;
    throw err;
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const promptText = [
    'You are a veterinary triage decision-support assistant for Pets Care Hospital.',
    'Analyze the animal case below and return a concise, structured veterinary triage assessment.',
    'Never prescribe specific prescription drug dosages; focus on safe stabilization, urgency classification, warning signs, and routing to emergency rescue or specialist care.',
    `Animal species: ${input.species}`,
    input.age ? `Age / Size: ${input.age}` : '',
    input.duration ? `Symptom duration: ${input.duration}` : '',
    input.locationArea ? `Location area: ${input.locationArea}` : '',
    `Reported symptoms: ${input.symptoms}`,
  ]
    .filter(Boolean)
    .join('\n');

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
    { text: promptText },
  ];

  if (input.imageBase64) {
    const parsed = parseDataUrl(input.imageBase64);
    if (parsed) {
      parts.push({
        inlineData: {
          mimeType: parsed.mimeType,
          data: parsed.data,
        },
      });
    }
  }

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: [{ role: 'user', parts }],
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          urgencyLevel: {
            type: Type.STRING,
            enum: ['CRITICAL', 'URGENT', 'MODERATE', 'LOW'],
          },
          summary: { type: Type.STRING },
          possibleCauses: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          immediateFirstAid: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          redFlags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          recommendedAction: { type: Type.STRING },
          dispatchRescue: { type: Type.BOOLEAN },
          recommendedSpecialty: { type: Type.STRING },
          disclaimer: { type: Type.STRING },
        },
        required: [
          'urgencyLevel',
          'summary',
          'possibleCauses',
          'immediateFirstAid',
          'redFlags',
          'recommendedAction',
          'dispatchRescue',
          'recommendedSpecialty',
          'disclaimer',
        ],
      },
    },
  });

  const text = response.text;
  if (!text) {
    const err = new Error('AI triage returned an empty response.');
    (err as Error & { statusCode?: number }).statusCode = 502;
    throw err;
  }

  return JSON.parse(text) as TriageAssessment;
}
