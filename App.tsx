import React, { useState } from 'react';
import { Game } from './components/Game';
import { GameState, LevelData } from './types';
import { INITIAL_LEVELS } from './constants';
import { generateLevel } from './services/geminiService';
import { Sparkles, RefreshCw, Trophy, AlertTriangle, PlayCircle, Zap, Move, RotateCw, Skull } from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [currentLevel, setCurrentLevel] = useState<LevelData | null>(null);
  const [isWon, setIsWon] = useState(false);
  const [deaths, setDeaths] = useState(0);

  const startLevel = (level: LevelData) => {
    setCurrentLevel(level);
    setGameState(GameState.PLAYING);
    setIsWon(false);
  };

  const generateNewLevel = async (difficulty: 'Easy' | 'Medium' | 'Hard') => {
    setGameState(GameState.GENERATING);
    try {
      const level = await generateLevel(difficulty);
      startLevel(level);
    } catch (e) {
      console.error(e);
      setGameState(GameState.MENU);
    }
  };

  const handleGameOver = (won: boolean) => {
    setIsWon(won);
    if (!won) {
      setDeaths(d => d + 1);
    }
    setGameState(won ? GameState.LEVEL_COMPLETE : GameState.GAME_OVER);
  };

  return (
    <div className="w-screen h-screen bg-slate-900 text-white flex flex-col overflow-hidden font-fredoka selection:bg-pink-500 selection:text-white">
      
      {/* Header - Menu Only */}
      {gameState === GameState.MENU && (
        <header className="absolute top-0 w-full p-6 flex justify-between items-center z-10">
          <div className="flex items-center gap-3 animate-fade-in-down">
             <div className="w-12 h-12 bg-gradient-to-br from-pink-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg transform -rotate-6 ring-4 ring-white/10">
                <RefreshCw className="text-white w-7 h-7 animate-spin-slow" />
             </div>
             <div>
                <h1 className="text-3xl font-black tracking-tight text-white drop-shadow-md">
                  Spin Hero
                </h1>
                <span className="text-xs font-bold text-pink-400 uppercase tracking-widest">AI Odyssey</span>
             </div>
          </div>
          <div className="hidden md:block text-xs font-bold bg-white/5 px-4 py-2 rounded-full border border-white/10">
            POWERED BY GEMINI 2.0 FLASH
          </div>
        </header>
      )}

      {/* Main Content */}
      <main className="flex-1 relative flex items-center justify-center bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-800 via-slate-900 to-black">
        
        {/* MENU STATE */}
        {gameState === GameState.MENU && (
          <div className="max-w-7xl w-full p-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center h-full overflow-y-auto lg:overflow-visible">
            
            {/* Left Col: Title & Campaign */}
            <div className="lg:col-span-7 space-y-6 z-10 pt-20 lg:pt-0">
              <div className="space-y-2">
                  <h2 className="text-5xl md:text-6xl font-black leading-tight text-transparent bg-clip-text bg-gradient-to-r from-blue-300 via-purple-300 to-pink-300 drop-shadow-2xl">
                    Spin the World.<br/>
                    Defy Gravity.
                  </h2>
                  <p className="text-slate-400 text-lg font-medium max-w-lg">
                    A physics puzzle adventure where YOU control the universe. 
                  </p>
              </div>
              
              {/* How to Play Section - Optimized for horizontal space */}
              <div className="bg-slate-800/50 p-4 rounded-3xl border border-white/5 backdrop-blur-sm">
                  <div className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 px-1">How to Play</div>
                  
                  <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                    <div className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/5">
                        <div className="p-2 bg-blue-500/20 rounded-lg text-blue-400"><RotateCw className="w-4 h-4" /></div>
                        <div>
                            <div className="font-bold text-sm text-white">Rotate</div>
                            <div className="text-[10px] text-slate-400">Left / Right</div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/5">
                        <div className="p-2 bg-purple-500/20 rounded-lg text-purple-400"><Move className="w-4 h-4" /></div>
                        <div>
                            <div className="font-bold text-sm text-white">Gravity</div>
                            <div className="text-[10px] text-slate-400">Up / Down</div>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/5">
                        <div className="p-2 bg-yellow-500/20 rounded-lg text-yellow-400"><Trophy className="w-4 h-4" /></div>
                        <div>
                            <div className="font-bold text-sm text-white">Goal</div>
                            <div className="text-[10px] text-slate-400">Reach Exit</div>
                        </div>
                    </div>

                     <div className="flex items-center gap-3 bg-white/5 p-2 rounded-xl border border-white/5">
                        <div className="p-2 bg-red-500/20 rounded-lg text-red-400"><Skull className="w-4 h-4" /></div>
                        <div>
                            <div className="font-bold text-sm text-white">Danger</div>
                            <div className="text-[10px] text-slate-400">Avoid Spikes</div>
                        </div>
                    </div>
                  </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-6">
                {/* Campaign Levels */}
                <div className="flex-1 space-y-4 bg-white/5 p-5 rounded-3xl border border-white/10 backdrop-blur-sm">
                    <div className="flex items-center gap-3 mb-1">
                        <div className="p-1.5 bg-blue-500 rounded-lg"><Trophy className="w-4 h-4 text-white" /></div>
                        <h3 className="text-md font-bold text-blue-100">Campaign</h3>
                    </div>
                    <div className="grid grid-cols-1 gap-3">
                        {INITIAL_LEVELS.map((lvl) => (
                            <button
                            key={lvl.id}
                            onClick={() => startLevel(lvl)}
                            className="group relative overflow-hidden p-3 rounded-xl bg-slate-800 hover:bg-slate-700 transition-all border border-slate-700 hover:border-blue-400 text-left shadow-lg"
                            >
                                <div className="flex justify-between items-center">
                                    <div>
                                        <h3 className="font-bold text-white group-hover:text-blue-300">{lvl.name}</h3>
                                        <span className="text-[10px] font-bold text-slate-500 bg-slate-900 px-1.5 py-0.5 rounded mt-1 inline-block">{lvl.difficulty}</span>
                                    </div>
                                    <PlayCircle className="w-6 h-6 text-slate-600 group-hover:text-blue-400 transition-colors" />
                                </div>
                            </button>
                        ))}
                    </div>
                </div>

                {/* AI Generator - KEPT & HIGHLIGHTED */}
                <div className="flex-1 space-y-4 bg-gradient-to-br from-purple-900/40 to-pink-900/40 p-5 rounded-3xl border border-purple-500/30 backdrop-blur-sm relative overflow-hidden">
                    <div className="absolute top-0 right-0 p-3 opacity-20"><Sparkles className="w-20 h-20 text-pink-500" /></div>
                    <div className="flex items-center gap-3 mb-1 relative z-10">
                        <div className="p-1.5 bg-purple-500 rounded-lg"><Zap className="w-4 h-4 text-white" /></div>
                        <h3 className="text-md font-bold text-purple-100">AI Level Gen</h3>
                    </div>
                    <div className="grid grid-cols-3 gap-3 relative z-10">
                        {(['Easy', 'Medium', 'Hard'] as const).map((diff) => (
                            <button
                            key={diff}
                            onClick={() => generateNewLevel(diff)}
                            className="flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-slate-800/80 hover:bg-white/10 border border-white/10 hover:border-purple-400 transition-all shadow-lg hover:scale-105 group"
                        >
                            <Zap className={`w-5 h-5 group-hover:animate-pulse ${diff === 'Easy' ? 'text-green-400' : diff === 'Medium' ? 'text-yellow-400' : 'text-red-500'}`} />
                            <span className="font-bold text-xs">{diff}</span>
                        </button>
                        ))}
                    </div>
                </div>
              </div>
            </div>

            {/* Right Col: Graphic */}
            <div className="hidden lg:flex lg:col-span-5 items-center justify-center relative h-[600px]">
                 {/* Decorative Blobs */}
                 <div className="absolute top-0 right-0 w-96 h-96 bg-purple-500/20 blur-3xl rounded-full animate-pulse" />
                 <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-500/20 blur-3xl rounded-full" />
                 
                 {/* Hero Character Preview */}
                 <div className="relative w-80 h-80 animate-float">
                    <div className="absolute inset-0 bg-gradient-to-tr from-pink-500 to-purple-600 rounded-full shadow-[0_0_50px_rgba(236,72,153,0.5)] flex items-center justify-center border-4 border-white/20">
                        {/* Face */}
                        <div className="relative w-full h-full">
                             <div className="absolute top-24 left-20 w-12 h-16 bg-white rounded-full"></div>
                             <div className="absolute top-24 right-20 w-12 h-16 bg-white rounded-full"></div>
                             <div className="absolute top-32 left-24 w-4 h-6 bg-black rounded-full"></div>
                             <div className="absolute top-32 right-24 w-4 h-6 bg-black rounded-full"></div>
                             <div className="absolute bottom-20 left-1/2 -translate-x-1/2 w-16 h-8 border-b-4 border-black rounded-full"></div>
                        </div>
                    </div>
                 </div>
            </div>
          </div>
        )}

        {/* LOADING STATE */}
        {gameState === GameState.GENERATING && (
          <div className="flex flex-col items-center gap-8 animate-in fade-in zoom-in duration-500">
            <div className="relative">
                <div className="w-24 h-24 border-8 border-purple-500/20 border-t-purple-500 rounded-full animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                    <Sparkles className="w-8 h-8 text-purple-400 animate-pulse" />
                </div>
            </div>
            <div className="text-center space-y-3">
                <h3 className="text-3xl font-black bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-400">
                    Dreaming up a world...
                </h3>
                <p className="text-slate-400 font-medium">Gemini is arranging physics objects just for you.</p>
            </div>
          </div>
        )}

        {/* PLAYING STATE */}
        {gameState === GameState.PLAYING && currentLevel && (
          <Game 
            level={currentLevel} 
            onGameOver={handleGameOver}
            onExit={() => setGameState(GameState.MENU)}
            deaths={deaths}
          />
        )}

        {/* MODALS */}
        {(gameState === GameState.GAME_OVER || gameState === GameState.LEVEL_COMPLETE) && (
            <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
                <div className="bg-slate-800 border-2 border-slate-700 p-10 rounded-3xl max-w-md w-full text-center shadow-2xl animate-in zoom-in-95 duration-200">
                    
                    {isWon ? (
                        <div className="w-24 h-24 bg-yellow-500/20 rounded-full flex items-center justify-center mx-auto mb-8 ring-4 ring-yellow-500/50">
                            <Trophy className="w-12 h-12 text-yellow-500" />
                        </div>
                    ) : (
                        <div className="w-24 h-24 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-8 ring-4 ring-red-500/50">
                            <AlertTriangle className="w-12 h-12 text-red-500" />
                        </div>
                    )}

                    <h2 className="text-4xl font-black mb-4 text-white">
                        {isWon ? 'LEVEL COMPLETE!' : 'GAME OVER'}
                    </h2>
                    <p className="text-slate-400 mb-10 text-lg">
                        {isWon 
                            ? "Splendid rolling! You mastered the gravity." 
                            : "Ouch! Watch out for those spikes next time."}
                    </p>

                    <div className="flex flex-col gap-4">
                         <button 
                            onClick={() => startLevel(currentLevel!)}
                            className="w-full py-4 bg-white text-slate-900 font-black text-lg rounded-2xl hover:bg-slate-200 transition-transform hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 shadow-lg"
                        >
                            <RefreshCw className="w-5 h-5" /> RESTART
                        </button>
                        <button 
                            onClick={() => setGameState(GameState.MENU)}
                            className="w-full py-4 bg-slate-700 text-white font-bold text-lg rounded-2xl hover:bg-slate-600 transition-transform hover:scale-[1.02] active:scale-[0.98]"
                        >
                            MAIN MENU
                        </button>
                    </div>
                </div>
            </div>
        )}

      </main>
    </div>
  );
}