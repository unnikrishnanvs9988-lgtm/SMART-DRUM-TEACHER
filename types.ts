import { Type } from "@google/genai";

export type NoteType = 'quarter' | 'eighth' | 'sixteenth';
export type Hand = 'L' | 'R' | 'B'; // Left, Right, Both

export interface DrumNote {
  type: NoteType;
  hand: Hand;
  position: number; // 0-15 for a 4/4 bar of 16th notes
}

export interface PracticeSession {
  bpm: number;
  pattern: DrumNote[];
  hits: HitRecord[];
  startTime: number;
}

export interface HitRecord {
  timestamp: number;
  expectedTimestamp: number;
  error: number;
  accuracy: 'PERFECT' | 'GOOD' | 'EARLY' | 'LATE' | 'MISS';
  hand?: Hand;
}

export const ACCURACY_THRESHOLDS = {
  PERFECT: 20, // ms
  GOOD: 50,    // ms
  LATE: 100,   // ms (positive)
  EARLY: -100, // ms (negative)
};
