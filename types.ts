export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  GAME_OVER = 'GAME_OVER',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE',
  GENERATING = 'GENERATING',
}

export interface Vector2 {
  x: number;
  y: number;
}

export interface LevelObject {
  x: number;
  y: number;
  w: number;
  h: number;
  angle?: number; // in degrees
  type: 'wall' | 'hazard' | 'platform' | 'jump_pad';
}

export interface LevelData {
  id: string;
  name: string;
  theme: 'forest' | 'ice' | 'lava' | 'neon';
  start: Vector2;
  goal: { x: number; y: number; w: number; h: number };
  objects: LevelObject[];
  difficulty: string;
}

export interface GameStats {
  timeElapsed: number;
  deaths: number;
  levelIndex: number;
}