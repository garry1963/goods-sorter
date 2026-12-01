"use client"

import React, { useState, useCallback, useSyncExternalStore } from "react";
import { Header } from "@/components/sites/goods-sorter/Header";
import { GameViewport } from "@/components/sites/goods-sorter/GameViewport";
import { Footer } from "@/components/sites/goods-sorter/Footer";
import {
  STREAK_UPDATE_EVENT,
  claimLevelMilestoneReward,
  consumePowerUp,
  readChallengeSnapshot,
  readPowerUpSnapshot,
  recordDailyCompletion,
  recordWeeklyCompletion,
  resetPowerUpProgress,
} from "@/components/sites/goods-sorter/streaks";
import type { PowerUpInventory, PowerUpType } from "@/components/sites/goods-sorter/types";

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STREAK_UPDATE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STREAK_UPDATE_EVENT, callback);
  };
}

export default function Home() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [gameInstanceKey, setGameInstanceKey] = useState(0);

  const challengeSnapshot = useSyncExternalStore(
    subscribeStorage,
    readChallengeSnapshot,
    () => "0|0|0|0"
  );

  const powerUpSnapshot = useSyncExternalStore(
    subscribeStorage,
    readPowerUpSnapshot,
    () => "1|1|1"
  );

  const [dailyFlag, dailyStreakStr, weeklyFlag, weeklyStreakStr] = challengeSnapshot.split("|");
  const dailyCompleted = dailyFlag === "1";
  const dailyStreak = Number(dailyStreakStr) || 0;
  const weeklyCompleted = weeklyFlag === "1";
  const weeklyStreak = Number(weeklyStreakStr) || 0;

  const [malletStr, magnetStr, swapStr] = powerUpSnapshot.split("|");
  const powerUps: PowerUpInventory = {
    mallet: Number(malletStr) || 0,
    magnet: Number(magnetStr) || 0,
    swap: Number(swapStr) || 0,
  };

  const handleToggleFullscreen = useCallback(() => {
    setIsTheaterMode((prev) => {
      const next = !prev;
      if (next && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (!next && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
      return next;
    });
  }, []);

  const handleScoreChange = useCallback((newScore: number, newLevel: number) => {
    setScore(newScore);
    setLevel(newLevel);
    setBestScore((prev) => Math.max(prev, newScore));
  }, []);

  const handleCompleteDaily = useCallback((dateKey: string) => {
    return recordDailyCompletion(dateKey);
  }, []);

  const handleCompleteWeekly = useCallback((weekKey: string) => {
    return recordWeeklyCompletion(weekKey);
  }, []);

  const handleUsePowerUp = useCallback((type: PowerUpType) => {
    return consumePowerUp(type);
  }, []);

  const handleClaimLevelReward = useCallback((reachedLevel: number) => {
    return claimLevelMilestoneReward(reachedLevel);
  }, []);

  const handleResetProgress = useCallback(() => {
    resetPowerUpProgress();
    setScore(0);
    setLevel(1);
    setGameInstanceKey((k) => k + 1);
  }, []);

  const handleHomeClick = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#141519] text-white flex flex-col selection:bg-[#ff4757] selection:text-white">
      <Header
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((prev) => !prev)}
        isTheaterMode={isTheaterMode}
        onToggleFullscreen={handleToggleFullscreen}
        onHomeClick={handleHomeClick}
        level={level}
        score={score}
        bestScore={bestScore}
        dailyCompleted={dailyCompleted}
        weeklyCompleted={weeklyCompleted}
        dailyStreak={dailyStreak}
        weeklyStreak={weeklyStreak}
        powerUps={powerUps}
        onResetProgress={handleResetProgress}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-2 sm:px-4 py-1.5 sm:py-2 flex flex-col justify-start">
        <GameViewport
          key={gameInstanceKey}
          soundEnabled={soundEnabled}
          isTheaterMode={isTheaterMode}
          onToggleTheaterMode={handleToggleFullscreen}
          onScoreChange={handleScoreChange}
          dailyCompleted={dailyCompleted}
          weeklyCompleted={weeklyCompleted}
          dailyStreak={dailyStreak}
          weeklyStreak={weeklyStreak}
          powerUps={powerUps}
          onUsePowerUp={handleUsePowerUp}
          onClaimLevelReward={handleClaimLevelReward}
          onCompleteDaily={handleCompleteDaily}
          onCompleteWeekly={handleCompleteWeekly}
        />
      </main>

      <Footer />
    </div>
  );
}
