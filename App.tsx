/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, 
  Square, 
  RefreshCw, 
  Settings2, 
  Cpu, 
  Zap, 
  Trophy,
  History,
  ChevronRight,
  Bluetooth,
  Usb
} from 'lucide-react';
import { DrumNote, HitRecord, NoteType } from './types';
import { generatePattern, calculateExpectedTimestamps, getAccuracy } from './lib/drumLogic';
import { NotationView } from './components/NotationView';
import { Metronome } from './components/Metronome';
import { StatsDisplay } from './components/StatsDisplay';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  // State
  const [bpm, setBpm] = useState(100);
  const [difficulty, setDifficulty] = useState(0.5);
  const [mode, setMode] = useState<'quarter' | 'eighth' | 'sixteenth' | 'mixed'>('eighth');
  const [pattern, setPattern] = useState<DrumNote[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hits, setHits] = useState<HitRecord[]>([]);
  const [sessionStartTime, setSessionStartTime] = useState<number | null>(null);
  const [connected, setConnected] = useState(false);
  const [lastAccuracy, setLastAccuracy] = useState<string | null>(null);

  // Refs for timing
  const expectedTimestampsRef = useRef<number[]>([]);
  const hitIndexRef = useRef(0);

  // Initialize pattern
  useEffect(() => {
    setPattern(generatePattern(difficulty, mode));
  }, []);

  const handleNewPattern = () => {
    setPattern(generatePattern(difficulty, mode));
    setHits([]);
    hitIndexRef.current = 0;
  };

  const startSession = () => {
    const startTime = performance.now() + 100; // Small buffer
    setSessionStartTime(startTime);
    expectedTimestampsRef.current = calculateExpectedTimestamps(bpm, pattern, startTime);
    setHits([]);
    hitIndexRef.current = 0;
    setIsPlaying(true);
  };

  const stopSession = () => {
    setIsPlaying(false);
    setSessionStartTime(null);
  };

  // Simulate a hit (for testing without hardware)
  const simulateHit = useCallback(() => {
    if (!isPlaying || !sessionStartTime) return;

    const hitTime = performance.now();
    const expected = expectedTimestampsRef.current[hitIndexRef.current];
    
    if (!expected) return;

    const error = hitTime - expected;
    const accuracy = getAccuracy(error);

    const newHit: HitRecord = {
      timestamp: hitTime,
      expectedTimestamp: expected,
      error,
      accuracy
    };

    setHits(prev => [...prev, newHit]);
    setLastAccuracy(accuracy);
    hitIndexRef.current++;

    // Clear accuracy text after a bit
    setTimeout(() => setLastAccuracy(null), 500);
  }, [isPlaying, sessionStartTime]);

  // Handle keyboard hits (Spacebar)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        simulateHit();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [simulateHit]);

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="border-bottom border-white/5 bg-black/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-black fill-current" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">BeatSync <span className="text-emerald-500">Pro</span></h1>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setConnected(!connected)}
              className={cn(
                "flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all",
                connected ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-zinc-800 text-zinc-400 border border-transparent"
              )}
            >
              <Cpu className="w-3.5 h-3.5" />
              {connected ? "ESP32 Connected" : "Connect Hardware"}
            </button>
            <div className="h-4 w-px bg-white/10" />
            <Metronome bpm={bpm} isPlaying={isPlaying} />
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Control Panel */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="md:col-span-3 bg-zinc-900/50 border border-white/10 rounded-3xl p-8 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <History className="w-32 h-32" />
            </div>
            
            <div className="relative z-10 space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div className="space-y-1">
                  <h2 className="text-3xl font-bold tracking-tight">Practice Session</h2>
                  <p className="text-zinc-400 text-sm">Generate patterns and analyze your timing accuracy in real-time.</p>
                </div>
                
                <div className="flex items-center gap-3">
                  <button 
                    onClick={handleNewPattern}
                    className="p-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 transition-colors text-zinc-300"
                    title="New Pattern"
                  >
                    <RefreshCw className="w-5 h-5" />
                  </button>
                  <button 
                    onClick={isPlaying ? stopSession : startSession}
                    className={cn(
                      "flex items-center gap-2 px-8 py-3 rounded-2xl font-bold transition-all transform active:scale-95",
                      isPlaying 
                        ? "bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/20" 
                        : "bg-emerald-500 hover:bg-emerald-600 text-black shadow-lg shadow-emerald-500/20"
                    )}
                  >
                    {isPlaying ? <Square className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
                    {isPlaying ? "Stop" : "Start Practice"}
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-widest text-zinc-500">
                  <span>Drum Notation</span>
                  <span className="text-emerald-500">{mode} mode</span>
                </div>
                <NotationView pattern={pattern} />
              </div>

              {/* Mobile Hit Area */}
              <div className="md:hidden pt-4">
                <button
                  onPointerDown={(e) => {
                    e.preventDefault();
                    simulateHit();
                  }}
                  className="w-full py-12 rounded-2xl bg-emerald-500/10 border-2 border-dashed border-emerald-500/30 flex flex-col items-center justify-center gap-2 active:bg-emerald-500/20 active:scale-[0.98] transition-all"
                >
                  <Zap className="w-8 h-8 text-emerald-500" />
                  <span className="text-emerald-500 font-black uppercase tracking-tighter">Tap to Hit</span>
                </button>
              </div>
            </div>
          </div>

          <div className="bg-zinc-900/50 border border-white/10 rounded-3xl p-8 space-y-8">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-zinc-400">
              <Settings2 className="w-4 h-4" />
              Configuration
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <label className="text-zinc-400">Tempo (BPM)</label>
                  <span className="font-mono text-emerald-400 font-bold">{bpm}</span>
                </div>
                <input 
                  type="range" min="40" max="240" value={bpm} 
                  onChange={(e) => setBpm(parseInt(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-sm">
                  <label className="text-zinc-400">Difficulty</label>
                  <span className="font-mono text-emerald-400 font-bold">{Math.round(difficulty * 100)}%</span>
                </div>
                <input 
                  type="range" min="0" max="1" step="0.1" value={difficulty} 
                  onChange={(e) => setDifficulty(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-3">
                <label className="text-sm text-zinc-400 block">Rhythm Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  {(['quarter', 'eighth', 'sixteenth', 'mixed'] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMode(m)}
                      className={cn(
                        "px-3 py-2 rounded-xl text-xs font-medium border transition-all capitalize",
                        mode === m 
                          ? "bg-emerald-500/10 border-emerald-500/50 text-emerald-400" 
                          : "bg-zinc-800 border-transparent text-zinc-500 hover:text-zinc-300"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Real-time Feedback Overlay (Visual) */}
        <AnimatePresence>
          {lastAccuracy && (
            <motion.div 
              initial={{ opacity: 0, y: 20, scale: 0.8 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 1.2 }}
              className="fixed bottom-32 left-1/2 -translate-x-1/2 z-50 pointer-events-none"
            >
              <div className={cn(
                "px-8 py-4 rounded-full text-2xl font-black uppercase tracking-tighter shadow-2xl backdrop-blur-md border",
                lastAccuracy === 'PERFECT' ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" :
                lastAccuracy === 'GOOD' ? "bg-blue-500/20 border-blue-500 text-blue-400" :
                "bg-rose-500/20 border-rose-500 text-rose-400"
              )}>
                {lastAccuracy}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Stats Section */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-400" />
              Performance Analysis
            </h2>
            <div className="text-xs text-zinc-500 font-medium">
              Press <kbd className="px-2 py-1 bg-zinc-800 rounded border border-white/10 text-zinc-300">Space</kbd> to simulate drum hits
            </div>
          </div>
          
          <StatsDisplay hits={hits} />
        </section>

        {/* Hardware Guide */}
        <section className="bg-zinc-900/30 border border-white/5 rounded-3xl p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-4">
              <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center">
                <Bluetooth className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="font-bold">Bluetooth Low Energy</h3>
              <p className="text-sm text-zinc-500 leading-relaxed">Connect your ESP32 wirelessly. The system uses Web Bluetooth to receive millisecond-accurate timestamps from your piezo sensors.</p>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center">
                <Usb className="w-6 h-6 text-emerald-400" />
              </div>
              <h3 className="font-bold">Web Serial (USB)</h3>
              <p className="text-sm text-zinc-500 leading-relaxed">For the lowest latency, use a USB connection. BeatSync supports direct serial communication with ESP32/Arduino controllers.</p>
            </div>
            <div className="space-y-4">
              <div className="w-12 h-12 bg-zinc-800 rounded-2xl flex items-center justify-center">
                <ChevronRight className="w-6 h-6 text-zinc-400" />
              </div>
              <h3 className="font-bold">Open API</h3>
              <p className="text-sm text-zinc-500 leading-relaxed">Integrate your own hardware. The system expects a simple JSON payload: <code>{`{"t": timestamp, "h": "L"| "R"}`}</code>.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/5 py-12 mt-12">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2 opacity-50">
            <Zap className="w-4 h-4" />
            <span className="text-xs font-bold uppercase tracking-widest">BeatSync Pro v1.0</span>
          </div>
          <div className="flex gap-8 text-xs font-medium text-zinc-500">
            <a href="#" className="hover:text-white transition-colors">Documentation</a>
            <a href="#" className="hover:text-white transition-colors">ESP32 Firmware</a>
            <a href="#" className="hover:text-white transition-colors">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
