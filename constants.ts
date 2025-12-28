export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const PHYSICS_OPTS = {
  gravityScale: 0.0015, 
  friction: 0.15,
  frictionAir: 0.005,
  restitution: 0.2,     
  rotationSpeed: 0.035, // Increased from 0.025 to 0.035 for better base sensitivity
  density: 0.002
};

export const THEMES = {
  forest: {
    bg_top: '#87CEEB',
    bg_bottom: '#E0F7FA',
    wall_fill: '#5D4037',
    wall_border: '#3E2723',
    grass: '#76FF03',
    hazard: '#D50000',
    jump_pad: '#FF6D00', // Orange mushroom
    goal: '#FFD700',
    hero: '#FF4081'
  },
  ice: {
    bg_top: '#1A237E',
    bg_bottom: '#81D4FA',
    wall_fill: '#B3E5FC',
    wall_border: '#0288D1',
    grass: '#E1F5FE', // Snow
    hazard: '#FF6D00',
    jump_pad: '#651FFF', // Deep Purple
    goal: '#00E676',
    hero: '#FFEA00'
  },
  lava: {
    bg_top: '#212121',
    bg_bottom: '#3E2723',
    wall_fill: '#263238',
    wall_border: '#000000',
    grass: '#FF5722', // Magma top
    hazard: '#D50000',
    jump_pad: '#FFFF00', // Bright Yellow
    goal: '#00B0FF',
    hero: '#FFFFFF'
  },
  neon: {
    bg_top: '#000000',
    bg_bottom: '#1A1A1A',
    wall_fill: '#212121',
    wall_border: '#00E676',
    grass: '#00E676', // Neon top
    hazard: '#F50057',
    jump_pad: '#AA00FF', // Purple Neon
    goal: '#2979FF',
    hero: '#00E5FF'
  }
};

export const INITIAL_LEVELS: any[] = [
  {
    id: 'lvl_1',
    name: "Rolling Hills",
    theme: "forest",
    difficulty: "Easy",
    start: { x: 100, y: 500 }, // Lowered start position to be right above the floor
    goal: { x: 650, y: 450, w: 60, h: 60 },
    objects: [
      { x: 400, y: 550, w: 800, h: 60, type: 'wall', angle: 0 },
      { x: 200, y: 350, w: 200, h: 40, type: 'wall', angle: 10 },
      { x: 500, y: 250, w: 200, h: 40, type: 'wall', angle: -10 },
      { x: 300, y: 500, w: 100, h: 40, type: 'hazard', angle: 0 },
      { x: 400, y: 300, w: 60, h: 20, type: 'jump_pad', angle: 0 },
    ]
  }
];