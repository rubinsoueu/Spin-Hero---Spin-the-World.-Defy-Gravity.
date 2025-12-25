import React, { useEffect, useRef, useState } from 'react';
import Matter from 'matter-js';
import { GameState, LevelData } from '../types';
import { CANVAS_WIDTH, CANVAS_HEIGHT, PHYSICS_OPTS, THEMES } from '../constants';
import { RotateCcw, Pause, Play, ArrowLeft, ArrowRight, CornerDownLeft, ArrowUp, ArrowDown, Gauge, Skull } from 'lucide-react';
import { playSound } from '../utils/sound';

interface GameProps {
  level: LevelData;
  onGameOver: (won: boolean) => void;
  onExit: () => void;
  deaths: number;
}

export const Game: React.FC<GameProps> = ({ level, onGameOver, onExit, deaths }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Matter.Engine | null>(null);
  const renderRef = useRef<number | null>(null);
  
  const gameStateRef = useRef({
    rotation: 0,
    targetRotation: 0,
    isPaused: false,
    heroBody: null as Matter.Body | null,
    goalBody: null as Matter.Body | null,
    isOver: false,
    particles: [] as {x: number, y: number, life: number, color: string, vx: number, vy: number, size: number}[],
    stars: [] as {x: number, y: number, size: number, alpha: number}[], // Background stars
    startTime: Date.now(),
    // Camera State
    camX: level.start.x,
    camY: level.start.y,
    camZoom: 1,
    // Physics State
    gravityInverted: false
  });

  const [paused, setPaused] = useState(false);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [sensitivity, setSensitivity] = useState(1.0); // Default 1.0 multiplier
  const [gravityInverted, setGravityInverted] = useState(false);

  // Initialize Physics Engine
  useEffect(() => {
    if (!level) return;

    if (engineRef.current) Matter.Engine.clear(engineRef.current);
    if (renderRef.current) cancelAnimationFrame(renderRef.current);

    // Initialize Stars for background
    const stars = [];
    for(let i=0; i<100; i++) {
        stars.push({
            x: (Math.random() - 0.5) * 3000,
            y: (Math.random() - 0.5) * 3000,
            size: Math.random() * 2 + 1,
            alpha: Math.random() * 0.5 + 0.1
        });
    }
    gameStateRef.current.stars = stars;

    const Engine = Matter.Engine,
          Runner = Matter.Runner,
          Bodies = Matter.Bodies,
          Composite = Matter.Composite,
          Events = Matter.Events,
          Vector = Matter.Vector;

    const engine = Engine.create();
    // Default gravity down
    engine.gravity.y = 1;
    engine.gravity.x = 0;
    engineRef.current = engine;

    const world = engine.world;
    const walls: Matter.Body[] = [];
    const hazards: Matter.Body[] = [];

    // Safety Bounds
    const safeBounds = [
        Bodies.rectangle(CANVAS_WIDTH/2, -1000, 3000, 100, { isStatic: true, label: 'boundary' }),
        Bodies.rectangle(CANVAS_WIDTH/2, CANVAS_HEIGHT + 1000, 3000, 100, { isStatic: true, label: 'boundary' }),
        Bodies.rectangle(-1000, CANVAS_HEIGHT/2, 100, 3000, { isStatic: true, label: 'boundary' }),
        Bodies.rectangle(CANVAS_WIDTH + 1000, CANVAS_HEIGHT/2, 100, 3000, { isStatic: true, label: 'boundary' }),
    ];
    Composite.add(world, safeBounds);

    // --- Safety Platform ---
    // Automatically create a platform under the start position to ensure the user doesn't fall immediately.
    // Platform is placed 40px below start Y.
    const safetyPlatform = Bodies.rectangle(level.start.x, level.start.y + 45, 120, 30, {
        isStatic: true,
        label: 'wall', // Treat as wall
        render: {
            // @ts-ignore
            w: 120, h: 30
        }
    });
    walls.push(safetyPlatform);

    level.objects.forEach(obj => {
      const isHazard = obj.type === 'hazard';
      const body = Bodies.rectangle(obj.x, obj.y, obj.w, obj.h, {
        isStatic: true,
        angle: (obj.angle || 0) * (Math.PI / 180),
        label: obj.type,
        friction: 0.5,
        render: {
           // Store dimensions for custom renderer
           // @ts-ignore
           w: obj.w, h: obj.h
        }
      });
      if (isHazard) hazards.push(body);
      else walls.push(body);
    });
    Composite.add(world, [...walls, ...hazards]);

    const goal = Bodies.rectangle(level.goal.x, level.goal.y, level.goal.w, level.goal.h, {
      isStatic: true,
      isSensor: true,
      label: 'goal'
    });
    gameStateRef.current.goalBody = goal;
    Composite.add(world, goal);

    const hero = Bodies.circle(level.start.x, level.start.y, 20, {
      restitution: PHYSICS_OPTS.restitution,
      friction: PHYSICS_OPTS.friction,
      frictionAir: PHYSICS_OPTS.frictionAir,
      density: PHYSICS_OPTS.density,
      label: 'hero',
    });
    gameStateRef.current.heroBody = hero;
    Composite.add(world, hero);

    Events.on(engine, 'collisionStart', (event) => {
      event.pairs.forEach((pair) => {
        const { bodyA, bodyB } = pair;
        const labels = [bodyA.label, bodyB.label];
        
        // --- HERO COLLISION HANDLING ---
        if (labels.includes('hero')) {
          
          // 1. Game Logic (Win/Die)
          if (labels.includes('hazard')) {
             playSound('lose');
             handleGameOver(false);
             return; // Stop processing other effects if dead
          }
          if (labels.includes('goal')) {
             playSound('win');
             handleGameOver(true);
             return;
          }

          // 2. Physics Effects (Wall hit)
          if (labels.includes('wall') || labels.includes('boundary')) {
              // Calculate relative velocity for impact intensity
              const velocityRel = Vector.sub(bodyA.velocity, bodyB.velocity);
              const speed = Vector.magnitude(velocityRel);
              
              // Only trigger effects on significant impacts
              if (speed > 2) {
                  // Normalize intensity (2 to 15 maps to 0 to 1)
                  const intensity = Math.min((speed - 2) / 10, 1);
                  playSound('bump', intensity);

                  // Spawn "Dust" particles at contact point
                  // pair.collision.supports contains the contact points
                  const contacts = pair.collision.supports;
                  if (contacts && contacts.length > 0) {
                      const contact = contacts[0];
                      const theme = THEMES[level.theme];
                      
                      // Spawn burst
                      for(let i=0; i<Math.ceil(speed * 2); i++) {
                          gameStateRef.current.particles.push({
                              x: contact.x, 
                              y: contact.y,
                              life: 1.0, 
                              color: theme.wall_border, // Dust color matches walls
                              vx: (Math.random() - 0.5) * speed, 
                              vy: (Math.random() - 0.5) * speed,
                              size: Math.random() * 3 + 1
                          });
                      }
                  }
              }
          }
        }
      });
    });

    const handleGameOver = (won: boolean) => {
      if (gameStateRef.current.isOver) return;
      gameStateRef.current.isOver = true;
      if (won) {
          // Sparkles
          for(let i=0; i<50; i++) {
              gameStateRef.current.particles.push({
                  x: level.goal.x, y: level.goal.y,
                  life: 1.0, color: '#FFD700',
                  vx: (Math.random()-0.5)*10, vy: (Math.random()-0.5)*10,
                  size: Math.random() * 5 + 2
              });
          }
      } else {
          // Explosion
          if(gameStateRef.current.heroBody) {
             const {x, y} = gameStateRef.current.heroBody.position;
             for(let i=0; i<30; i++) {
                gameStateRef.current.particles.push({
                    x, y, life: 1.0, color: '#FF4081',
                    vx: (Math.random()-0.5)*10, vy: (Math.random()-0.5)*10,
                    size: Math.random() * 4 + 2
                });
             }
          }
      }
      setTimeout(() => onGameOver(won), 1000);
    };

    const runner = Runner.create();
    Runner.run(runner, engine);

    // --- RENDERER ---
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const theme = THEMES[level.theme];

    // Helper: Draw Spikes
    const drawSpikes = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        ctx.fillStyle = theme.hazard;
        const spikeCount = Math.floor(w / 15);
        const spikeWidth = w / spikeCount;
        ctx.beginPath();
        ctx.moveTo(-w/2, h/2);
        for(let i=0; i<spikeCount; i++) {
            ctx.lineTo(-w/2 + (i*spikeWidth) + spikeWidth/2, -h/2); // Peak
            ctx.lineTo(-w/2 + (i+1)*spikeWidth, h/2); // Base
        }
        ctx.closePath();
        ctx.fill();
        
        // Shadow/Depth for spikes
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath();
        for(let i=0; i<spikeCount; i++) {
            ctx.moveTo(-w/2 + (i*spikeWidth) + spikeWidth/2, -h/2);
            ctx.lineTo(-w/2 + (i*spikeWidth) + spikeWidth/2, h/2);
            ctx.lineTo(-w/2 + (i+1)*spikeWidth, h/2);
        }
        ctx.fill();
    };

    // Helper: Draw Block
    const drawBlock = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
        // Main block body
        ctx.fillStyle = theme.wall_fill;
        ctx.fillRect(-w/2, -h/2, w, h);
        
        // Border/Bevel
        ctx.lineWidth = 4;
        ctx.strokeStyle = theme.wall_border;
        ctx.strokeRect(-w/2, -h/2, w, h);

        // Grass/Top texture
        ctx.fillStyle = theme.grass;
        ctx.fillRect(-w/2 - 2, -h/2 - 4, w + 4, 10);
        
        // Grass overhang details
        ctx.beginPath();
        ctx.moveTo(-w/2, -h/2 + 6);
        for(let i=0; i<w/10; i++) {
             ctx.arc(-w/2 + i*10 + 5, -h/2 + 6, 5, 0, Math.PI, false);
        }
        ctx.fill();
    };

    // Helper: Draw Hero
    const drawHero = (ctx: CanvasRenderingContext2D, body: Matter.Body) => {
        const r = 20;
        ctx.translate(body.position.x, body.position.y);
        ctx.rotate(body.angle);
        
        // Body
        const grad = ctx.createRadialGradient(-5, -5, 2, 0, 0, 20);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(0.3, theme.hero);
        grad.addColorStop(1, '#C2185B'); // Darker shade of hero
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(0,0,r,0,2*Math.PI); ctx.fill();

        // Eyes
        ctx.fillStyle = 'white';
        // Flip eyes if gravity is inverted
        const eyeY = gameStateRef.current.gravityInverted ? 5 : -5;
        ctx.beginPath(); ctx.arc(8, eyeY, 6, 0, 2*Math.PI); ctx.fill(); // Right
        ctx.beginPath(); ctx.arc(-8, eyeY, 6, 0, 2*Math.PI); ctx.fill(); // Left
        
        // Pupils
        ctx.fillStyle = 'black';
        const speed = Math.sqrt(body.velocity.x**2 + body.velocity.y**2);
        const pupilOffset = Math.min(speed, 3);
        ctx.beginPath(); ctx.arc(8 + pupilOffset, eyeY, 2.5, 0, 2*Math.PI); ctx.fill();
        ctx.beginPath(); ctx.arc(-8 + pupilOffset, eyeY, 2.5, 0, 2*Math.PI); ctx.fill();

        // Mouth
        ctx.beginPath();
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        if (gameStateRef.current.gravityInverted) {
             // Sad/Confused mouth when upside down
             ctx.arc(0, -5, 5, Math.PI + 0.2, 2*Math.PI - 0.2);
        } else {
             ctx.arc(0, 5, 5, 0.2, Math.PI - 0.2);
        }
        ctx.stroke();

        ctx.rotate(-body.angle);
        ctx.translate(-body.position.x, -body.position.y);
    };

    const renderLoop = () => {
      if (!ctx || !canvas) return;
      
      const { heroBody, goalBody } = gameStateRef.current;

      if (!gameStateRef.current.isPaused) {
        Matter.Engine.update(engine, 1000 / 60);
      }

      // --- Draw Background ---
      // Gradient Sky
      const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      grad.addColorStop(0, theme.bg_top);
      grad.addColorStop(1, theme.bg_bottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Parallax Stars / Pattern
      ctx.save();
      // Move to center to rotate
      ctx.translate(CANVAS_WIDTH/2, CANVAS_HEIGHT/2);
      ctx.rotate(-gameStateRef.current.rotation * 0.1); // Slow visual rotation for background
      
      // Parallax Offset based on Camera
      const pX = -gameStateRef.current.camX * 0.2;
      const pY = -gameStateRef.current.camY * 0.2;
      ctx.translate(pX, pY);

      gameStateRef.current.stars.forEach(star => {
          ctx.fillStyle = `rgba(255, 255, 255, ${star.alpha})`;
          ctx.beginPath();
          ctx.arc(star.x, star.y, star.size, 0, Math.PI*2);
          ctx.fill();
      });
      ctx.restore();

      ctx.save();
      
      // --- DYNAMIC CAMERA (Smash Bros Style) ---
      if (heroBody && goalBody) {
        // 1. Get Positions relative to World Origin (0,0)
        const hPos = heroBody.position;
        const gPos = goalBody.position;

        const r = gameStateRef.current.rotation;

        // 2. Project to Screen Space (Visual Rotation is -r)
        // Transform: Rotate(-r)
        const screenCos = Math.cos(-r);
        const screenSin = Math.sin(-r);
        
        const rotateToScreen = (p: {x: number, y: number}) => ({
            x: p.x * screenCos - p.y * screenSin,
            y: p.x * screenSin + p.y * screenCos
        });

        const hScreen = rotateToScreen(hPos);
        const gScreen = rotateToScreen(gPos);

        // 3. Determine Bounding Box in Screen Space
        const padding = 150;
        const minX = Math.min(hScreen.x, gScreen.x) - padding;
        const maxX = Math.max(hScreen.x, gScreen.x) + padding;
        const minY = Math.min(hScreen.y, gScreen.y) - padding;
        const maxY = Math.max(hScreen.y, gScreen.y) + padding;

        const width = maxX - minX;
        const height = maxY - minY;

        // 4. Calculate Desired Zoom
        const zoomX = CANVAS_WIDTH / width;
        const zoomY = CANVAS_HEIGHT / height;
        let targetZoom = Math.min(zoomX, zoomY);

        // Clamp Zoom
        targetZoom = Math.min(Math.max(targetZoom, 0.4), 1.2);

        // 5. Calculate Target Center (in Screen Space)
        const centerScreen = { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };

        // 6. Convert Target Center back to World Space
        // Transform: Rotate(+r) to undo the Screen Rotation
        const worldCos = Math.cos(r);
        const worldSin = Math.sin(r);

        const targetCamX = centerScreen.x * worldCos - centerScreen.y * worldSin;
        const targetCamY = centerScreen.x * worldSin + centerScreen.y * worldCos;

        // 7. Smoothly Interpolate Camera
        const damp = 0.05;
        gameStateRef.current.camZoom += (targetZoom - gameStateRef.current.camZoom) * damp;
        gameStateRef.current.camX += (targetCamX - gameStateRef.current.camX) * damp;
        gameStateRef.current.camY += (targetCamY - gameStateRef.current.camY) * damp;
      }

      // --- Apply Camera Transform ---
      // 1. Move to Screen Center
      ctx.translate(CANVAS_WIDTH/2, CANVAS_HEIGHT/2);
      
      // 2. Scale
      const zoom = gameStateRef.current.camZoom;
      ctx.scale(zoom, zoom);

      // 3. Rotate World
      ctx.rotate(-gameStateRef.current.rotation);
      
      // 4. Translate to Camera Position (World Space)
      ctx.translate(-gameStateRef.current.camX, -gameStateRef.current.camY);

      // --- Draw Goal ---
      if (goalBody && !gameStateRef.current.isOver) {
          ctx.translate(goalBody.position.x, goalBody.position.y);
          const time = Date.now() / 1000;
          for(let i=0; i<3; i++) {
              ctx.rotate(time * (i+1));
              ctx.strokeStyle = i%2===0 ? theme.goal : 'white';
              ctx.lineWidth = 3;
              ctx.beginPath();
              const size = level.goal.w/2 + Math.sin(time * 5 + i)*5;
              ctx.rect(-size, -size, size*2, size*2);
              ctx.stroke();
              ctx.rotate(-time * (i+1));
          }
          ctx.fillStyle = theme.goal;
          ctx.globalAlpha = 0.5;
          ctx.beginPath(); ctx.arc(0,0, level.goal.w/3, 0, Math.PI*2); ctx.fill();
          ctx.globalAlpha = 1.0;
          ctx.translate(-goalBody.position.x, -goalBody.position.y);
      }

      // --- Draw Objects ---
      const bodies = Composite.allBodies(engine.world);
      bodies.forEach(body => {
        if (body.label === 'goal' || body.label === 'boundary' || body.label === 'hero') return;

        ctx.translate(body.position.x, body.position.y);
        ctx.rotate(body.angle);
        
        // @ts-ignore
        const w = body.render.w || 100; // @ts-ignore
        const h = body.render.h || 100;

        if (body.label === 'hazard') {
            drawSpikes(ctx, w, h);
        } else {
            drawBlock(ctx, w, h);
        }

        ctx.rotate(-body.angle);
        ctx.translate(-body.position.x, -body.position.y);
      });

      // --- Draw Hero ---
      if (heroBody && !gameStateRef.current.isOver) {
          drawHero(ctx, heroBody);
      }

      // --- Particles ---
      gameStateRef.current.particles.forEach((p, i) => {
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.life;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI*2);
          ctx.fill();
          p.x += p.vx;
          p.y += p.vy;
          p.life -= 0.02;
          if(p.life <= 0) gameStateRef.current.particles.splice(i, 1);
      });
      ctx.globalAlpha = 1.0;

      ctx.restore();

      renderRef.current = requestAnimationFrame(renderLoop);
    };

    renderRef.current = requestAnimationFrame(renderLoop);

    return () => {
      Runner.stop(runner);
      Matter.Engine.clear(engine);
      if (renderRef.current) cancelAnimationFrame(renderRef.current);
    };
  }, [level, onGameOver]);

  // Sync state refs for input loop
  const sensitivityRef = useRef(1.0);
  useEffect(() => { sensitivityRef.current = sensitivity; }, [sensitivity]);

  // Input Handling
  useEffect(() => {
    let animationFrameId: number;
    const keys = { left: false, right: false };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.right = true;
      
      // Gravity Controls
      if (e.key === 'ArrowUp' || e.key === 'w') {
        if (!gameStateRef.current.gravityInverted) playSound('gravity');
        gameStateRef.current.gravityInverted = true;
        setGravityInverted(true);
      }
      if (e.key === 'ArrowDown' || e.key === 's') {
        if (gameStateRef.current.gravityInverted) playSound('gravity');
        gameStateRef.current.gravityInverted = false;
        setGravityInverted(false);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.right = false;
    };

    const updatePhysics = () => {
      if (gameStateRef.current.isPaused || gameStateRef.current.isOver) {
         animationFrameId = requestAnimationFrame(updatePhysics);
         return;
      }

      // Smooth Rotation Input with Sensitivity
      const speed = PHYSICS_OPTS.rotationSpeed * sensitivityRef.current;
      if (keys.left) gameStateRef.current.rotation -= speed;
      if (keys.right) gameStateRef.current.rotation += speed;

      // Apply Gravity Vector
      const r = gameStateRef.current.rotation;
      const gDir = gameStateRef.current.gravityInverted ? -1 : 1; // 1 = down, -1 = up

      if (engineRef.current) {
        // X is inverted due to visual rotation compensation
        // GDir inverts the whole vector logic
        engineRef.current.gravity.x = -Math.sin(r) * gDir;
        engineRef.current.gravity.y = Math.cos(r) * gDir;
      }
      
      setRotationDeg(r * (180/Math.PI));

      animationFrameId = requestAnimationFrame(updatePhysics);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    animationFrameId = requestAnimationFrame(updatePhysics);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  const togglePause = () => {
    const next = !paused;
    setPaused(next);
    gameStateRef.current.isPaused = next;
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-zinc-900" ref={containerRef}>
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="rounded-xl shadow-2xl ring-8 ring-zinc-800"
        style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
      />
      
      {/* HUD Left - Level & Rotation & Deaths */}
      <div className="absolute top-6 left-6 flex items-center gap-4 bg-black/40 backdrop-blur-md px-6 py-3 rounded-full text-white border border-white/10 shadow-xl z-10">
        <span className="font-fredoka font-bold text-xl text-yellow-400 drop-shadow-md">{level.name}</span>
        
        <div className="h-6 w-[1px] bg-white/20" />
        
        <div className="flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-blue-400" />
            <span className="font-mono font-bold">{Math.round(rotationDeg % 360)}°</span>
        </div>

        <div className="h-6 w-[1px] bg-white/20" />

        <div className="flex items-center gap-2">
            <Skull className="w-5 h-5 text-red-500" />
            <span className="font-mono font-bold text-red-100">{deaths}</span>
        </div>
      </div>

       {/* HUD Center - Sensitivity Slider */}
       <div className="absolute top-6 left-1/2 -translate-x-1/2 flex flex-col items-center bg-black/40 backdrop-blur-md px-6 py-2 rounded-2xl text-white border border-white/10 shadow-xl z-10">
        <div className="flex items-center gap-2 mb-1">
          <Gauge className="w-4 h-4 text-pink-400" />
          <span className="text-xs font-bold uppercase tracking-wider text-pink-100">Sensitivity</span>
        </div>
        <input 
          type="range" 
          min="0.5" 
          max="3.0" 
          step="0.1" 
          value={sensitivity} 
          onChange={(e) => setSensitivity(parseFloat(e.target.value))}
          className="w-32 h-2 bg-white/20 rounded-lg appearance-none cursor-pointer accent-pink-500 hover:accent-pink-400 transition-all"
        />
        <div className="text-[10px] text-white/60 font-mono mt-1">{sensitivity.toFixed(1)}x</div>
      </div>

      {/* Touch Controls (Visual Only) */}
      <div className="absolute bottom-10 left-0 right-0 flex justify-between px-8 md:px-20 pointer-events-none z-0">
        <div className={`w-20 h-20 rounded-full bg-white/10 backdrop-blur border-2 border-white/20 flex items-center justify-center transition-all transform ${rotationDeg ? 'scale-95 bg-white/20' : ''}`}>
           <ArrowLeft className="w-10 h-10 text-white drop-shadow-lg" />
        </div>
        
        {/* Gravity Indicators */}
        <div className="flex flex-col gap-4 pointer-events-auto">
             <div 
                className={`w-14 h-14 rounded-full border-2 flex items-center justify-center transition-all ${gravityInverted ? 'bg-purple-500 border-purple-300 scale-110' : 'bg-black/20 border-white/10'}`}
                onTouchStart={() => {
                   if (!gameStateRef.current.gravityInverted) playSound('gravity');
                   gameStateRef.current.gravityInverted = true;
                   setGravityInverted(true);
                }}
             >
                <ArrowUp className="w-8 h-8 text-white" />
             </div>
             <div 
                className={`w-14 h-14 rounded-full border-2 flex items-center justify-center transition-all ${!gravityInverted ? 'bg-blue-500 border-blue-300 scale-110' : 'bg-black/20 border-white/10'}`}
                 onTouchStart={() => {
                   if (gameStateRef.current.gravityInverted) playSound('gravity');
                   gameStateRef.current.gravityInverted = false;
                   setGravityInverted(false);
                }}
             >
                <ArrowDown className="w-8 h-8 text-white" />
             </div>
        </div>

         <div className={`w-20 h-20 rounded-full bg-white/10 backdrop-blur border-2 border-white/20 flex items-center justify-center transition-all transform ${rotationDeg ? 'scale-95 bg-white/20' : ''}`}>
           <ArrowRight className="w-10 h-10 text-white drop-shadow-lg" />
        </div>
      </div>

      {/* HUD Right - Menu Controls */}
      <div className="absolute top-6 right-6 flex gap-3 z-10">
          <button 
            onClick={togglePause}
            className="w-12 h-12 flex items-center justify-center bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all text-white border border-white/10"
          >
              {paused ? <Play className="w-6 h-6 fill-current"/> : <Pause className="w-6 h-6 fill-current"/>}
          </button>
           <button 
            onClick={onExit}
            className="w-12 h-12 flex items-center justify-center bg-red-500 hover:bg-red-600 rounded-full shadow-lg transition-all text-white"
          >
              <CornerDownLeft className="w-6 h-6" />
          </button>
      </div>

      {paused && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-20">
              <h2 className="text-6xl font-black text-white tracking-tighter drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">PAUSED</h2>
          </div>
      )}
    </div>
  );
}