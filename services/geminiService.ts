import { GoogleGenAI, Type } from "@google/genai";
import { ScheduleEvent } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const responseSchema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        summary: {
          type: Type.STRING,
          description: "The title or name of the event.",
        },
        dtstart: {
          type: Type.STRING,
          description: "The start date and time of the event. For timed events, use ISO 8601 format (YYYY-MM-DDTHH:mm:ss). For all-day events, use date format (YYYY-MM-DD).",
        },
        dtend: {
          type: Type.STRING,
          description: "The end date and time of the event. For timed events, use ISO 8601 format (YYYY-MM-DDTHH:mm:ss). For all-day events, use date format (YYYY-MM-DD).",
        },
        location: {
          type: Type.STRING,
          description: "The location of the event, if available.",
        },
        description: {
          type: Type.STRING,
          description: "Any additional details or description for the event, if available.",
        },
      },
      required: ["summary", "dtstart", "dtend"],
    },
};

export async function analyzeScheduleImage(base64Image: string, mimeType: string): Promise<ScheduleEvent[]> {
  const model = "gemini-2.5-flash";
  const currentYear = new Date().getFullYear();

  const prompt = `Analyze this image of a schedule. Extract all events. For each event, provide the title, start date and time, end date and time, location, and a brief description if available. 
  
  IMPORTANT RULES:
  - Respond ONLY with a JSON array of event objects matching the provided schema.
  - For events with specific times, dates and times must be in ISO 8601 format (YYYY-MM-DDTHH:mm:ss).
  - For all-day events like 'выходной' (day off), provide ONLY the date in YYYY-MM-DD format for both dtstart and dtend.
  - If a year is not specified in the image, assume the current year is ${currentYear}.
  - If an end time is not specified but a start time is, assume the event lasts for one hour.
  - If a date is not specified for an event, try to infer it from the context of surrounding events.
  - Do not include any explanatory text before or after the JSON array.
  `;

  const imagePart = {
    inlineData: {
      data: base64Image,
      mimeType: mimeType,
    },
  };

  const textPart = {
    text: prompt,
  };

  const response = await ai.models.generateContent({
    model: model,
    contents: { parts: [textPart, imagePart] },
    config: {
        responseMimeType: "application/json",
        responseSchema: responseSchema,
    }
  });

  const jsonText = response.text.trim();
  
  try {
    const parsedJson = JSON.parse(jsonText);
    // Basic validation to ensure it's an array
    if (Array.isArray(parsedJson)) {
        return parsedJson as ScheduleEvent[];
    }
    console.warn("Parsed response is not an array:", parsedJson);
    return [];
  } catch(e) {
    console.error("Failed to parse JSON response from Gemini:", jsonText);
    throw new Error("Invalid JSON response from AI.");
  }
}