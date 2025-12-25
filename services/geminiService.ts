import { GoogleGenAI, Type } from "@google/genai";
import { LevelData } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const levelSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    theme: { type: Type.STRING, enum: ["forest", "ice", "lava", "neon"] },
    start: {
      type: Type.OBJECT,
      properties: {
        x: { type: Type.NUMBER },
        y: { type: Type.NUMBER }
      }
    },
    goal: {
      type: Type.OBJECT,
      properties: {
        x: { type: Type.NUMBER },
        y: { type: Type.NUMBER },
        w: { type: Type.NUMBER },
        h: { type: Type.NUMBER }
      }
    },
    objects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          w: { type: Type.NUMBER },
          h: { type: Type.NUMBER },
          angle: { type: Type.NUMBER },
          type: { type: Type.STRING, enum: ["wall", "hazard"] }
        }
      }
    },
    difficulty: { type: Type.STRING }
  }
};

export const generateLevel = async (difficulty: string): Promise<LevelData> => {
  const prompt = `
    Design a level for a physics game where the player rotates the world to roll a ball.
    Canvas size: 800x600.
    
    Difficulty: ${difficulty}.
    
    Style Guidelines:
    1. 'forest': Organic shapes, gentle slopes.
    2. 'ice': Slippery, steep angles.
    3. 'lava': Hard jumps, narrow paths.
    4. 'neon': Geometric, maze-like.

    Crucial Constraints:
    1. VITAL: You MUST place a flat 'wall' platform (width: 120, height: 40) directly underneath the 'start' coordinates. The start Y should be about 40-50 pixels above this platform so the ball drops safely onto it.
    2. Create a "container" or boundaries so the ball doesn't fly off screen easily (walls at edges).
    3. Use angled walls (10-45 degrees) to create ramps.
    4. 'hazards' should be placed on floors or walls to avoid.
    5. Ensure the goal is reachable via rolling.
    6. Don't overlap objects.
    
    Return a valid JSON object matching the schema.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: levelSchema,
        systemInstruction: "You are a level designer for 'Rolling Hero', a hit physics game.",
      },
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const data = JSON.parse(text);
    return {
      ...data,
      id: `gen_${Date.now()}`,
    };
  } catch (error) {
    console.error("Failed to generate level:", error);
    return {
      id: 'fallback',
      name: "Emergency Backup",
      theme: "neon",
      difficulty: "Error",
      start: { x: 100, y: 500 },
      goal: { x: 700, y: 500, w: 50, h: 50 },
      objects: [
        { x: 400, y: 580, w: 800, h: 40, type: 'wall', angle: 0 },
        { x: 400, y: 20, w: 800, h: 40, type: 'wall', angle: 0 },
        { x: 20, y: 300, w: 40, h: 600, type: 'wall', angle: 0 },
        { x: 780, y: 300, w: 40, h: 600, type: 'wall', angle: 0 },
        { x: 400, y: 300, w: 400, h: 20, type: 'wall', angle: 25 },
      ]
    };
  }
};