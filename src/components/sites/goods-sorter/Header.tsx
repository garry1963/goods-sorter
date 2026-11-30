"use client"

import React, { useState } from "react";
import {
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Gamepad2,
  X,
  Trophy,
  RotateCcw,
  Calendar,
  CalendarDays,
  Flame,
  Hammer,
  Magnet,
  ArrowLeftRight,
} from "lucide-react";
import type { PowerUpInventory } from "./types";

interface HeaderProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  isTheaterMode: boolean;
  onToggleFullscreen: () => void;
  onHomeClick: () => void;
  level: number;
  score: number;
  bestScore: number;
  dailyCompleted: boolean;
  weeklyCompleted: boolean;
  dailyStreak: number;
  weeklyStreak: number;
  powerUps: PowerUpInventory;
  onResetProgress: () => void;
}

export function Header({
  soundEnabled,
  onToggleSound,
  isTheaterMode,
  onToggleFullscreen,
  onHomeClick,
  level,
  score,
  bestScore,
  dailyCompleted,
  weeklyCompleted,
  dailyStreak,
  weeklyStreak,
  powerUps,
  onResetProgress,
}: HeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-[#1c1d22] text-white border-b border-white/10 shadow-md select-none">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onHomeClick}
          className="flex items-center gap-3 group cursor-pointer text-left min-h-11 touch-manipulation"
        >
          <div className="size-11 rounded-xl bg-gradient-to-tr from-[#ff4757] to-[#ff6b81] flex items-center justify-center shadow-lg shadow-red-500/30 group-hover:scale-105 transition-transform">
            <Gamepad2 className="size-6 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-black text-xl sm:text-2xl tracking-wider bg-gradient-to-r from-[#ff4757] via-[#ff6b81] to-[#ffa502] bg-clip-text text-transparent">
              GOODS SORTER
            </span>
            <span className="text-[10px] uppercase tracking-widest text-zinc-400 font-semibold -mt-0.5">
              3D Puzzle
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5 relative">
          {/* Compact Daily & Weekly Streak Pills in Header */}
          <div
            className={`hidden sm:flex items-center gap-1.5 px-3 min-h-10 rounded-full border text-xs font-bold ${
              dailyStreak > 0
                ? "bg-sky-500/15 border-sky-500/35 text-sky-300"
                : "bg-zinc-800/80 border-white/10 text-zinc-400"
            }`}
            title={`Daily Win Streak: ${dailyStreak} day${dailyStreak === 1 ? "" : "s"}`}
          >
            <Flame className={`size-3.5 ${dailyStreak > 0 ? "text-amber-400 fill-amber-400" : "text-zinc-500"}`} />
            <span>{dailyStreak}d Daily</span>
          </div>

          <div
            className={`hidden sm:flex items-center gap-1.5 px-3 min-h-10 rounded-full border text-xs font-bold ${
              weeklyStreak > 0
                ? "bg-violet-500/15 border-violet-500/35 text-violet-300"
                : "bg-zinc-800/80 border-white/10 text-zinc-400"
            }`}
            title={`Weekly Win Streak: ${weeklyStreak} week${weeklyStreak === 1 ? "" : "s"}`}
          >
            <Flame className={`size-3.5 ${weeklyStreak > 0 ? "text-amber-400 fill-amber-400" : "text-zinc-500"}`} />
            <span>{weeklyStreak}w Weekly</span>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="size-11 rounded-full bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white active:scale-95 transition-all cursor-pointer flex items-center justify-center touch-manipulation"
            title={soundEnabled ? "Mute Sound" : "Enable Sound"}
            aria-label={soundEnabled ? "Mute Sound" : "Enable Sound"}
          >
            {soundEnabled ? (
              <Volume2 className="size-5 text-emerald-400" />
            ) : (
              <VolumeX className="size-5 text-zinc-500" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            className="size-11 rounded-full bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white active:scale-95 transition-all cursor-pointer flex items-center justify-center touch-manipulation"
            title={isTheaterMode ? "Exit Expanded View" : "Expanded / Fullscreen View"}
            aria-label="Toggle Expanded View"
          >
            {isTheaterMode ? (
              <Minimize className="size-5 text-[#ff4757]" />
            ) : (
              <Maximize className="size-5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setProfileOpen(!profileOpen)}
            className="size-11 rounded-full bg-gradient-to-r from-purple-500 to-indigo-500 flex items-center justify-center text-sm font-bold text-white shadow-md hover:scale-105 active:scale-95 transition-transform cursor-pointer touch-manipulation"
            title="Player Stats"
            aria-label="Player Stats"
          >
            G
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-14 w-72 bg-[#1c1d22] border border-white/15 rounded-2xl shadow-2xl p-4 z-50 space-y-3">
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <span className="font-bold text-sm text-white">Player Profile</span>
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  aria-label="Close profile"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Classic Level</span>
                  <span className="font-bold text-amber-400">Level {level}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span>Current Score</span>
                  <span className="font-bold text-purple-300">{score.toLocaleString("en-US")}</span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Trophy className="size-3.5 text-amber-400" /> Best Score
                  </span>
                  <span className="font-bold text-emerald-400">
                    {bestScore.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-300 pt-1 border-t border-white/10">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-sky-400" /> Daily Challenge
                  </span>
                  <span className={`font-bold ${dailyCompleted ? "text-emerald-400" : "text-zinc-400"}`}>
                    {dailyCompleted ? "Solved Today" : "Not Solved"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Flame className="size-3.5 text-amber-400" /> Daily Win Streak
                  </span>
                  <span className="font-bold text-sky-300">
                    {dailyStreak} {dailyStreak === 1 ? "day" : "days"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="size-3.5 text-violet-400" /> Weekly Challenge
                  </span>
                  <span className={`font-bold ${weeklyCompleted ? "text-emerald-400" : "text-zinc-400"}`}>
                    {weeklyCompleted ? "Solved This Week" : "Not Solved"}
                  </span>
                </div>
                <div className="flex items-center justify-between text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Flame className="size-3.5 text-amber-400" /> Weekly Win Streak
                  </span>
                  <span className="font-bold text-violet-300">
                    {weeklyStreak} {weeklyStreak === 1 ? "week" : "weeks"}
                  </span>
                </div>
                <div className="pt-1.5 border-t border-white/10 space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400 block">
                    Power-Ups
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 text-center">
                    <div className="bg-amber-500/15 border border-amber-500/30 rounded-lg py-1.5 px-1">
                      <Hammer className="size-3.5 text-amber-400 mx-auto mb-0.5" />
                      <span className="font-black text-amber-300">{powerUps.mallet}</span>
                    </div>
                    <div className="bg-sky-500/15 border border-sky-500/30 rounded-lg py-1.5 px-1">
                      <Magnet className="size-3.5 text-sky-400 mx-auto mb-0.5" />
                      <span className="font-black text-sky-300">{powerUps.magnet}</span>
                    </div>
                    <div className="bg-violet-500/15 border border-violet-500/30 rounded-lg py-1.5 px-1">
                      <ArrowLeftRight className="size-3.5 text-violet-400 mx-auto mb-0.5" />
                      <span className="font-black text-violet-300">{powerUps.swap}</span>
                    </div>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setProfileOpen(false);
                }}
                className="w-full min-h-11 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer touch-manipulation"
              >
                <RotateCcw className="size-4" /> Reset Game Progress
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
