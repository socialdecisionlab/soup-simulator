import React, { useState, useEffect, useMemo } from 'react';
import { Settings, ChefHat, Soup, Utensils, RotateCcw, Info, AlertCircle } from 'lucide-react';

const SoupMakerSimulator = () => {
  // --- Model Parameters ---
  const [mu, setMu] = useState(5);           // Target number of seasonings
  const [sigmaRep, setSigmaRep] = useState(1.5); // Tolerance for repetition (seasoning)
  const [sigmaNext, setSigmaNext] = useState(1.5); // Tolerance for serving (gaussian width)

  // --- Game State ---
  const [reps, setReps] = useState(0);       // Current seasoning iterations
  const [gameState, setGameState] = useState('playing'); // 'playing', 'won', 'ruined', 'bad_serve'
  const [history, setHistory] = useState([]); // Log of actions
  const [colorMode, setColorMode] = useState('reps'); // 'reps', 'prob', 'static'

  // --- Math Logic (Ported from R Script) ---
  const probabilities = useMemo(() => {
    // Repetition Success (Seasoning)
    // R: 1/(1+exp(1/SigmaRep^2*(Reps-Miu-1)))
    // Note: We use reps for calculation. 
    // If we are deciding to add the NEXT seasoning, we represent the transition risk.
    const repExponent = (1 / (sigmaRep ** 2)) * (reps - mu - sigmaNext);
    const probSeasonSuccess = 1 / (1 + Math.exp(repExponent));

    // Serving Success (Next)
    // R: exp(-(Reps-Miu)^2/(2*SigmaNext^2))
    const serveExponent = -((reps - mu) ** 2) / (2 * (sigmaNext ** 2));
    const probServeSuccess = Math.exp(serveExponent);

    return {
      season: probSeasonSuccess,
      serve: probServeSuccess
    };
  }, [reps, mu, sigmaRep, sigmaNext]);

  // --- Actions ---
  const handleSeason = () => {
    if (gameState !== 'playing') return;

    const success = Math.random() < probabilities.season;
    
    if (success) {
      setReps(prev => prev + 1);
      setHistory(prev => [`Seasoned (Rep ${reps + 1}): Success`, ...prev]);
    } else {
      setGameState('ruined');
      setHistory(prev => [`Seasoned (Rep ${reps + 1}): Failed - Soup Ruined!`, ...prev]);
    }
  };

  const handleServe = () => {
    if (gameState !== 'playing') return;

    const success = Math.random() < probabilities.serve;

    if (success) {
      setGameState('won');
      setHistory(prev => [`Served (Rep ${reps}): Delicious!`, ...prev]);
    } else {
      setGameState('bad_serve');
      setHistory(prev => [`Served (Rep ${reps}): Undercooked or strange taste.`, ...prev]);
    }
  };

  const resetGame = () => {
    setReps(0);
    setGameState('playing');
    setHistory([]);
  };

  // --- Visualization Helpers ---
  const getSoupColor = () => {
    if (gameState === 'ruined') return '#3d2817'; // Burnt/Muddy
    
    // 1. Static Mode (No cues)
    if (colorMode === 'static') return '#f97316'; // Fixed Orange

    // 2. Probability Mode (Visual indicator of "Servability")
    if (colorMode === 'prob') {
        // Map Probability (0 to 1) to Grayscale -> Gold
        // Low Prob: Gray (hsl(0, 0%, 75%))
        // High Prob: Gold (hsl(40, 100%, 50%))
        const p = probabilities.serve;
        const hue = 40 * p; // Slight shift towards orange as it gets better, but mostly saturation
        const sat = p * 100;
        const light = 75 - (25 * p); // Darkens slightly to rich gold
        return `hsl(${40}, ${sat}%, ${light}%)`;
    }

    // 3. Reps Mode (Standard - Water to Broth to Dark)
    // Interpolate from water (#cae9f5) to perfect broth (#d65d0e) to dark (#5e3a22)
    const progress = reps / mu;
    
    if (progress <= 0.2) return '#cae9f5'; // Watery
    if (progress <= 1.0) return `hsl(${40 - (progress * 10)}, ${50 + (progress * 40)}%, ${90 - (progress * 40)}%)`; // Goldening
    return `hsl(${30}, ${90}%, ${Math.max(20, 50 - ((progress-1) * 30))}%)`; // Darkening
  };

  const getSoupRadius = () => {
    // Subtle growth with ingredients
    return Math.min(140, 80 + (reps * 5)); 
  };

  return (
    <div className="min-h-screen bg-stone-100 font-sans text-stone-800 flex flex-col md:flex-row">
      
      {/* --- LEFT PANEL: CONTROLS --- */}
      <div className="w-full md:w-1/3 bg-white border-r border-stone-300 p-6 flex flex-col shadow-lg z-10">
        <div className="flex items-center gap-2 mb-8 text-amber-700">
          <ChefHat size={32} />
          <h1 className="text-2xl font-bold tracking-tight">Soup Sim</h1>
        </div>

        <div className="space-y-8 flex-grow">
          <div className="bg-stone-50 p-4 rounded-xl border border-stone-200">
            <h2 className="flex items-center gap-2 font-semibold text-stone-600 mb-4">
              <Settings size={18} /> Model Parameters
            </h2>

            {/* Mu Slider */}
            <div className="mb-6">
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium">Miu (Ideal Seasoning)</label>
                <span className="text-sm font-bold text-amber-600">{mu}</span>
              </div>
              <input
                type="range"
                min="1"
                max="20"
                step="1"
                value={mu}
                onChange={(e) => {
                  setMu(Number(e.target.value));
                  resetGame();
                }}
                className="w-full h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
              />
              <p className="text-xs text-stone-500 mt-1">Target repetitions for peak flavor.</p>
            </div>

            {/* SigmaRep Slider */}
            <div className="mb-6">
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium">SigmaRep (Tolerance)</label>
                <span className="text-sm font-bold text-amber-600">{sigmaRep}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5"
                step="0.1"
                value={sigmaRep}
                onChange={(e) => {
                  setSigmaRep(Number(e.target.value));
                  resetGame();
                }}
                className="w-full h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
              />
              <p className="text-xs text-stone-500 mt-1">How easily the soup spoils from over-seasoning.</p>
            </div>

            {/* SigmaNext Slider */}
            <div className="mb-6">
              <div className="flex justify-between mb-2">
                <label className="text-sm font-medium">SigmaNext (Servability)</label>
                <span className="text-sm font-bold text-amber-600">{sigmaNext}</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="5"
                step="0.1"
                value={sigmaNext}
                onChange={(e) => {
                  setSigmaNext(Number(e.target.value));
                  resetGame();
                }}
                className="w-full h-2 bg-stone-200 rounded-lg appearance-none cursor-pointer accent-amber-600"
              />
              <p className="text-xs text-stone-500 mt-1">Tolerance window for serving a good soup.</p>
            </div>
            
            {/* Color Mode Switch */}
            <div className="mb-6 pt-4 border-t border-stone-200">
               <label className="text-sm font-semibold text-stone-600 block mb-3">Visual Feedback Mode</label>
               <div className="flex flex-col gap-3">
                 <label className="flex items-center gap-2 text-xs font-medium text-stone-600 cursor-pointer hover:text-amber-700 transition-colors">
                    <input 
                      type="radio" 
                      name="colorMode" 
                      value="reps" 
                      checked={colorMode === 'reps'}
                      onChange={(e) => setColorMode(e.target.value)}
                      className="accent-amber-600 w-4 h-4"
                    />
                    Ingredient Count (Standard)
                 </label>
                 <label className="flex items-center gap-2 text-xs font-medium text-stone-600 cursor-pointer hover:text-amber-700 transition-colors">
                    <input 
                      type="radio" 
                      name="colorMode" 
                      value="prob" 
                      checked={colorMode === 'prob'}
                      onChange={(e) => setColorMode(e.target.value)}
                      className="accent-amber-600 w-4 h-4"
                    />
                    Servability Probability (Heatmap)
                 </label>
                 <label className="flex items-center gap-2 text-xs font-medium text-stone-600 cursor-pointer hover:text-amber-700 transition-colors">
                    <input 
                      type="radio" 
                      name="colorMode" 
                      value="static" 
                      checked={colorMode === 'static'}
                      onChange={(e) => setColorMode(e.target.value)}
                      className="accent-amber-600 w-4 h-4"
                    />
                    No Color Change (Hard)
                 </label>
               </div>
            </div>

            <div className="flex items-start gap-2 text-xs text-stone-400 mt-4 bg-white p-2 rounded border border-stone-100">
              <Info size={14} className="mt-0.5 flex-shrink-0" />
              <span>Changing parameters resets the current soup.</span>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-6 border-t border-stone-200">
          <h3 className="text-sm font-semibold text-stone-500 mb-2">Session Log</h3>
          <div className="h-32 overflow-y-auto text-xs space-y-1 pr-2 font-mono text-stone-600 bg-stone-50 p-2 rounded inner-shadow">
            {history.length === 0 ? <span className="text-stone-300">No actions taken yet...</span> : history.map((entry, i) => (
              <div key={i} className="border-b border-stone-100 last:border-0 pb-1">{entry}</div>
            ))}
          </div>
        </div>
      </div>

      {/* --- RIGHT PANEL: GAMEPLAY --- */}
      <div className="flex-grow bg-stone-100 p-4 md:p-8 flex flex-col items-center justify-center relative overflow-hidden">
        
        {/* Background Patterns (Decorative) */}
        <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
          <div className="absolute top-10 left-10 w-32 h-32 rounded-full border-4 border-stone-900"></div>
          <div className="absolute bottom-20 right-20 w-64 h-64 rounded-full border-8 border-stone-900"></div>
        </div>

        {/* Game Status Messages */}
        <div className="h-16 mb-4 flex items-center justify-center z-10">
            {gameState === 'won' && (
                <div className="bg-green-100 text-green-800 px-6 py-3 rounded-full font-bold shadow-sm flex items-center gap-2 animate-bounce">
                    <Utensils size={20} /> Perfect Soup! Served successfully.
                </div>
            )}
            {gameState === 'ruined' && (
                <div className="bg-red-100 text-red-800 px-6 py-3 rounded-full font-bold shadow-sm flex items-center gap-2 shake-animation">
                    <AlertCircle size={20} /> The soup is ruined! Too much seasoning.
                </div>
            )}
            {gameState === 'bad_serve' && (
                <div className="bg-orange-100 text-orange-800 px-6 py-3 rounded-full font-bold shadow-sm flex items-center gap-2">
                    <Soup size={20} /> Customer unhappy. Not quite right.
                </div>
            )}
        </div>

        {/* The Pot / Soup */}
        <div className="relative mb-12 z-10 transition-all duration-500">
          <div className="w-80 h-80 rounded-full bg-stone-300 border-8 border-stone-400 shadow-2xl flex items-center justify-center relative overflow-hidden">
            {/* Liquid */}
            <div 
              className="rounded-full transition-all duration-700 ease-out"
              style={{
                width: `${getSoupRadius() * 2}px`,
                height: `${getSoupRadius() * 2}px`,
                backgroundColor: getSoupColor(),
                boxShadow: 'inset 0 0 40px rgba(0,0,0,0.2)'
              }}
            >
                {/* Bubbles / Texture */}
                {gameState === 'playing' && (
                    <div className="w-full h-full opacity-30 animate-pulse">
                         <div className="absolute top-1/4 left-1/4 w-4 h-4 bg-white rounded-full opacity-20"></div>
                         <div className="absolute bottom-1/3 right-1/3 w-6 h-6 bg-white rounded-full opacity-10"></div>
                    </div>
                )}
            </div>
            
            {/* Reps Counter overlaid on pot */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="text-center">
                    <span className="block text-4xl font-black text-white drop-shadow-md opacity-90">{reps}</span>
                    <span className="text-xs text-white uppercase font-bold tracking-widest drop-shadow-md opacity-80">Seasonings</span>
                </div>
            </div>
          </div>
          
          {/* Pot Handles */}
          <div className="absolute top-1/2 -left-8 w-8 h-16 bg-stone-400 rounded-l-lg -translate-y-1/2"></div>
          <div className="absolute top-1/2 -right-8 w-8 h-16 bg-stone-400 rounded-r-lg -translate-y-1/2"></div>
        </div>

        {/* The Blackboard (Probabilities) */}
        <div className="w-full max-w-lg mb-8 z-10">
          <div className="bg-gray-800 border-8 border-amber-900 rounded-lg p-6 shadow-2xl transform -rotate-1">
            <h3 className="text-gray-400 text-center uppercase tracking-widest text-xs font-bold mb-4 border-b border-gray-700 pb-2">
              Kitchen Blackboard (Success Chance)
            </h3>
            
            <div className="grid grid-cols-2 gap-8 text-center font-mono">
              {/* Seasoning Stats */}
              <div className="flex flex-col items-center">
                <span className="text-gray-400 text-sm mb-1">To Season Again</span>
                <span 
                    className={`text-3xl font-bold transition-colors duration-300 ${probabilities.season > 0.7 ? 'text-green-400' : probabilities.season > 0.4 ? 'text-yellow-400' : 'text-red-400'}`}
                >
                  {(probabilities.season * 100).toFixed(1)}%
                </span>
                <span className="text-[10px] text-gray-500 mt-1">
                  1 / (1 + e^k)
                </span>
              </div>

              {/* Serving Stats */}
              <div className="flex flex-col items-center border-l border-gray-700 pl-8">
                <span className="text-gray-400 text-sm mb-1">To Serve Now</span>
                <span 
                    className={`text-3xl font-bold transition-colors duration-300 ${probabilities.serve > 0.7 ? 'text-green-400' : probabilities.serve > 0.4 ? 'text-yellow-400' : 'text-red-400'}`}
                >
                  {(probabilities.serve * 100).toFixed(1)}%
                </span>
                <span className="text-[10px] text-gray-500 mt-1">
                  Gaussian PDF
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex gap-4 z-10">
          {gameState === 'playing' ? (
            <>
              <button
                onClick={handleSeason}
                className="flex items-center gap-2 bg-stone-800 hover:bg-stone-700 text-white px-8 py-4 rounded-xl font-bold shadow-lg transition-transform active:scale-95 group"
              >
                <div className="bg-stone-600 p-1.5 rounded-full group-hover:bg-stone-500">
                    <Utensils size={18} />
                </div>
                Add Ingredient
              </button>

              <button
                onClick={handleServe}
                className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 text-white px-8 py-4 rounded-xl font-bold shadow-lg transition-transform active:scale-95 group"
              >
                <div className="bg-amber-700 p-1.5 rounded-full group-hover:bg-amber-600">
                    <Soup size={18} />
                </div>
                Serve Soup
              </button>
            </>
          ) : (
            <button
              onClick={resetGame}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-12 py-4 rounded-xl font-bold shadow-lg transition-transform active:scale-95"
            >
              <RotateCcw size={20} />
              Start New Batch
            </button>
          )}
        </div>

      </div>

      <style jsx>{`
        .inner-shadow {
          box-shadow: inset 0 2px 4px 0 rgba(0, 0, 0, 0.06);
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .shake-animation {
          animation: shake 0.4s ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default SoupMakerSimulator;