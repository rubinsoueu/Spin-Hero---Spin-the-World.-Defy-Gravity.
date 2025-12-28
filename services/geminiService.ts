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
          type: { type: Type.STRING, enum: ["wall", "hazard", "jump_pad"] }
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
    1. VITAL: You MUST place a flat 'wall' platform (width: 140, height: 40) directly underneath the 'start' coordinates. The start Y should be about 50 pixels above this platform so the ball drops safely onto it.
    2. OPEN WORLD: Do NOT enclose the level with walls at the edges. The world is toroidal (loops around). If the player falls off the bottom, they appear at the top.
    3. Use angled walls (10-45 degrees) to create ramps.
    4. 'hazards' should be placed on floors or walls to avoid.
    5. 'jump_pad': Use these small platforms (width ~60-80) to launch the player upwards to reach higher platforms or cross gaps.
    6. Ensure the goal is reachable via rolling and jumping.
    7. Don't overlap objects.
    8. Ensure there is a floor or catch-mechanism below challenging jumps so the player doesn't fall forever.
    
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
        { x: 600, y: 500, w: 80, h: 20, type: 'jump_pad', angle: 0 },
      ]
    };
  }
};