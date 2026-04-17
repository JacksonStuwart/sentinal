import { GoogleGenerativeAI, SchemaType, type Schema } from '@google/generative-ai';
import { ThreatAnalysis } from './supabase';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

// Schema for structured threat analysis output
const threatSchema: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    is_threat: {
      type: SchemaType.BOOLEAN,
      description: 'Whether a threat or suspicious activity is detected',
    },
    threat_type: {
      type: SchemaType.STRING,
      description: 'Type of threat detected (e.g., violence, fire, intrusion, theft, weapon, accident, suspicious_behavior, vandalism, none)',
    },
    severity: {
      type: SchemaType.STRING,
      description: 'Severity level: low, medium, high, or critical',
    },
    description: {
      type: SchemaType.STRING,
      description: 'Detailed description of what was detected in the frame',
    },
    confidence: {
      type: SchemaType.NUMBER,
      description: 'Confidence score from 0.0 to 1.0',
    },
    details: {
      type: SchemaType.STRING,
      description: 'Additional context or recommended actions',
    },
  },
  required: ['is_threat', 'threat_type', 'severity', 'description', 'confidence'],
};

const ANALYSIS_PROMPT = `You are an advanced AI surveillance analyst monitoring a live security camera feed. 
Analyze this frame carefully and determine if there is any suspicious or dangerous activity.

DETECT THE FOLLOWING THREAT TYPES:
- **violence**: Physical altercation, assault, fighting
- **fire**: Fire, smoke, sparks, or signs of combustion
- **intrusion**: Unauthorized entry, breaking in, trespassing
- **theft**: Stealing, pickpocketing, shoplifting
- **weapon**: Visible weapons (guns, knives, etc.)
- **accident**: Vehicle collision, person falling, injury
- **suspicious_behavior**: Loitering suspiciously, hiding face, casing an area, unusual movements
- **vandalism**: Property damage, graffiti, destruction
- **none**: No threat detected — normal activity

RULES:
- Be accurate. Do NOT flag normal everyday activities as threats.
- If the scene appears safe and normal, set is_threat to false and threat_type to "none".
- Only flag genuine concerns with appropriate severity.
- Severity guide: low (minor concern), medium (needs attention), high (immediate concern), critical (emergency).
- Provide a clear, concise description of what you observe.`;

/**
 * Analyze a video frame for threats using Gemini Vision AI
 */
export async function analyzeFrame(base64Image: string): Promise<ThreatAnalysis> {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash-preview-04-17'});

    const imagePart = {
      inlineData: {
        data: base64Image,
        mimeType: 'image/jpeg',
      },
    };

    const result = await model.generateContent({
      contents: [
        {
          role: 'user',
          parts: [imagePart, { text: ANALYSIS_PROMPT }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: threatSchema,
      },
    });

    const responseText = result.response.text();
    const analysis: ThreatAnalysis = JSON.parse(responseText);
    return analysis;
  } catch (error) {
    console.error('Gemini analysis error:', error);
    return {
      is_threat: false,
      threat_type: 'error',
      severity: 'low',
      description: 'Analysis failed — could not process frame',
      confidence: 0,
      details: String(error),
    };
  }
}
