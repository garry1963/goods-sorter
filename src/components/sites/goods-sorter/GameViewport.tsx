"use client"

import React, { useState, useRef, useCallback, useEffect } from "react";
import { motion, LayoutGroup, useMotionValue } from "motion/react";
import {
  RotateCcw,
  Shuffle,
  Maximize2,
  Minimize2,
  Trophy,
  Sparkles,
  Play,
  Flame,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Lightbulb,
  ChevronLeft,
  ChevronRight,
  Calendar,
  CalendarDays,
  Wand2,
  Dices,
  Minus,
  Plus,
  X,
  Layers,
  Timer,
  Hammer,
  Magnet,
  ArrowLeftRight,
  Gift,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  CustomPuzzleConfig,
  GameItem,
  GameMode,
  PowerUpInventory,
  PowerUpType,
  ShelfCubby,
} from "./types";
import { GoodsArtwork, ITEM_CATALOG } from "./GoodsIcons";

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentWeekKey(): string {
  const now = new Date();
  const target = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function isRowTripleMatched(row: (GameItem | null)[]): boolean {
  return (
    row[0] !== null &&
    row[1] !== null &&
    row[2] !== null &&
    row[0].type === row[1].type &&
    row[1].type === row[2].type
  );
}

function cloneShelves(shelves: ShelfCubby[]): ShelfCubby[] {
  return shelves.map((shelf) => ({
    id: shelf.id,
    front: shelf.front.map((item) => (item ? { ...item } : null)),
    backLayers: shelf.backLayers.map((layer) =>
      layer.map((item) => (item ? { ...item } : null))
    ),
  }));
}

function countShelfItems(shelf: ShelfCubby): number {
  const frontCount = shelf.front.filter(Boolean).length;
  const backCount = shelf.backLayers.reduce(
    (sum, layer) => sum + layer.filter(Boolean).length,
    0
  );
  return frontCount + backCount;
}

function distributeItemsAcrossCabinet(
  pool: GameItem[],
  numShelves: number,
  rng: () => number
): ShelfCubby[] {
  const clampedShelves = Math.max(3, Math.min(numShelves, 12));
  const shuffled = seededShuffle(pool, rng);

  const cubbies: ShelfCubby[] = Array.from({ length: clampedShelves }, (_, id) => ({
    id,
    front: [null, null, null],
    backLayers: [],
  }));

  if (shuffled.length === 0) return cubbies;

  const totalFrontCapacity = clampedShelves * 3;
  const minEmptyFront = Math.min(
    Math.max(3, Math.floor(clampedShelves * 0.65)),
    Math.max(2, totalFrontCapacity - 3)
  );
  const maxFrontItems = Math.max(1, totalFrontCapacity - minEmptyFront);

  // Reserve a portion of items for back layers whenever enough items exist,
  // while keeping enough front items so every cubby with back layers has >= 1 front item.
  const desiredFrontCount =
    shuffled.length <= clampedShelves
      ? shuffled.length
      : Math.min(
          maxFrontItems,
          Math.max(
            Math.min(clampedShelves, maxFrontItems),
            Math.round(shuffled.length * 0.56)
          )
        );

  const frontItems = shuffled.slice(0, desiredFrontCount);
  const backItems = shuffled.slice(desiredFrontCount);

  // Build randomized front slot coordinates, prioritizing at least 1 slot per cubby first
  const primarySlots: { shelfIdx: number; slotIdx: number }[] = [];
  const secondarySlots: { shelfIdx: number; slotIdx: number }[] = [];
  const cubbyOrder = seededShuffle(
    Array.from({ length: clampedShelves }, (_, i) => i),
    rng
  );

  for (const shelfIdx of cubbyOrder) {
    const slotOrder = seededShuffle([0, 1, 2], rng);
    primarySlots.push({ shelfIdx, slotIdx: slotOrder[0] });
    secondarySlots.push({ shelfIdx, slotIdx: slotOrder[1] });
    secondarySlots.push({ shelfIdx, slotIdx: slotOrder[2] });
  }

  const orderedFrontSlots = [
    ...primarySlots,
    ...seededShuffle(secondarySlots, rng),
  ].slice(0, frontItems.length);

  // Place front items while avoiding an initial 3-of-a-kind match on any front row
  const remainingFront = [...frontItems];
  for (const target of orderedFrontSlots) {
    const shelf = cubbies[target.shelfIdx];
    const existingTypes = shelf.front.filter(Boolean).map((i) => i!.type);
    const forbiddenType =
      existingTypes.length === 2 && existingTypes[0] === existingTypes[1]
        ? existingTypes[0]
        : null;

    let pickIndex = remainingFront.findIndex((item) => item.type !== forbiddenType);
    if (pickIndex === -1) pickIndex = 0;

    const [chosen] = remainingFront.splice(pickIndex, 1);
    shelf.front[target.slotIdx] = chosen;
  }

  // Place remaining items into back layers behind cubbies that already have front items
  if (backItems.length > 0) {
    const eligibleShelves = cubbyOrder.filter((idx) =>
      cubbies[idx].front.some((s) => s !== null)
    );
    const targetShelves =
      eligibleShelves.length > 0 ? eligibleShelves : cubbyOrder;

    let cursor = 0;
    let layerIdx = 0;

    while (cursor < backItems.length && layerIdx < 8) {
      for (const shelfIdx of targetShelves) {
        if (cursor >= backItems.length) break;
        const remaining = backItems.length - cursor;
        const shelvesLeft = Math.max(
          1,
          targetShelves.length - targetShelves.indexOf(shelfIdx)
        );
        const takeCount = Math.min(
          3,
          remaining,
          Math.max(1, Math.ceil(remaining / shelvesLeft))
        );

        const layerSlots: (GameItem | null)[] = [null, null, null];
        const slotOrder = seededShuffle([0, 1, 2], rng);
        for (let k = 0; k < takeCount; k++) {
          layerSlots[slotOrder[k]] = backItems[cursor++];
        }

        // Prevent a single back layer from starting as 3 identical items when avoidable
        if (isRowTripleMatched(layerSlots) && cursor < backItems.length) {
          const swapIdx = backItems.findIndex(
            (candidate, idx) => idx >= cursor && candidate.type !== layerSlots[0]!.type
          );
          if (swapIdx !== -1) {
            const temp = layerSlots[slotOrder[0]]!;
            layerSlots[slotOrder[0]] = backItems[swapIdx];
            backItems[swapIdx] = temp;
          }
        }

        cubbies[shelfIdx].backLayers.push(layerSlots);
      }
      layerIdx++;
    }
  }

  return cubbies;
}

interface BoardSpec {
  seedKey: string;
  numTypes: number;
  numSets: number;
  numShelves: number;
}

function generateCabinetFromSpec(spec: BoardSpec): ShelfCubby[] {
  const rng = createSeededRng(hashSeed(spec.seedKey));
  const clampedTypes = Math.max(2, Math.min(spec.numTypes, ITEM_CATALOG.length));
  const clampedShelves = Math.max(3, Math.min(spec.numShelves, 12));
  const clampedSets = Math.max(3, Math.min(spec.numSets, 20));

  const activeTypes = seededShuffle(ITEM_CATALOG, rng).slice(0, clampedTypes);
  const pool: GameItem[] = [];
  let idCounter = 1;

  for (let i = 0; i < clampedSets; i++) {
    const template = activeTypes[i % activeTypes.length];
    for (let j = 0; j < 3; j++) {
      pool.push({
        id: `${spec.seedKey}-item-${idCounter++}`,
        type: template.type,
        name: template.name,
      });
    }
  }

  return distributeItemsAcrossCabinet(pool, clampedShelves, rng);
}

function getClassicSpec(lvl: number, seedOffset: number): BoardSpec {
  const numShelves = lvl <= 2 ? 6 : lvl <= 6 ? 9 : 12;
  return {
    seedKey: `classic-lvl-${lvl}-off-${seedOffset}`,
    numTypes: Math.min(4 + Math.floor((lvl - 1) / 2), ITEM_CATALOG.length),
    numSets: Math.min(6 + (lvl - 1) * 2, 18),
    numShelves,
  };
}

function getTimedSpec(round: number, seedOffset: number): { spec: BoardSpec; duration: number } {
  const safeRound = Math.max(1, round);
  const numShelves = safeRound === 1 ? 6 : safeRound < 5 ? 9 : 12;
  const numTypes = Math.min(4 + (safeRound - 1), ITEM_CATALOG.length);
  const numSets = Math.min(6 + (safeRound - 1) * 2, 18);
  const duration = safeRound === 1 ? 75 : Math.min(130, 95 + (safeRound - 2) * 10);
  return {
    spec: {
      seedKey: `timed-r${safeRound}-off-${seedOffset}`,
      numTypes,
      numSets,
      numShelves,
    },
    duration,
  };
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatRewardLabel(reward: Partial<PowerUpInventory>): string {
  const parts: string[] = [];
  if (reward.mallet) parts.push(`+${reward.mallet} Mallet`);
  if (reward.magnet) parts.push(`+${reward.magnet} Magnet`);
  if (reward.swap) parts.push(`+${reward.swap} Swap`);
  return parts.join(" • ");
}

function pruneAndAdvanceShelves(nextShelves: ShelfCubby[]): number {
  let backAdvancedCount = 0;
  for (const shelf of nextShelves) {
    shelf.backLayers = shelf.backLayers.filter((layer) =>
      layer.some((slot) => slot !== null)
    );
    while (
      shelf.front.every((slot) => slot === null) &&
      shelf.backLayers.length > 0
    ) {
      shelf.front = shelf.backLayers.shift()!;
      backAdvancedCount++;
    }
  }
  return backAdvancedCount;
}

const PRESET_CONFIGS: Record<
  "easy" | "medium" | "hard" | "master",
  { numTypes: number; numSets: number; numShelves: number; label: string }
> = {
  easy: { numTypes: 4, numSets: 6, numShelves: 6, label: "Easy" },
  medium: { numTypes: 6, numSets: 10, numShelves: 9, label: "Medium" },
  hard: { numTypes: 8, numSets: 14, numShelves: 9, label: "Hard" },
  master: { numTypes: 10, numSets: 18, numShelves: 12, label: "Master" },
};

interface SelectedSlot {
  shelfIdx: number;
  slotIdx: number;
}

interface HintSuggestion {
  fromShelf: number;
  fromSlot: number;
  toShelf: number;
  toSlot: number;
  type: string;
}

interface GameViewportProps {
  soundEnabled: boolean;
  isTheaterMode: boolean;
  onToggleTheaterMode: () => void;
  onScoreChange: (newScore: number, newLevel: number) => void;
  dailyCompleted: boolean;
  weeklyCompleted: boolean;
  dailyStreak: number;
  weeklyStreak: number;
  powerUps: PowerUpInventory;
  onUsePowerUp: (type: PowerUpType) => boolean;
  onClaimLevelReward: (reachedLevel: number) => Partial<PowerUpInventory> | null;
  onCompleteDaily: (dateKey: string) => Partial<PowerUpInventory> | null;
  onCompleteWeekly: (weekKey: string) => Partial<PowerUpInventory> | null;
}

export function GameViewport({
  soundEnabled,
  isTheaterMode,
  onToggleTheaterMode,
  onScoreChange,
  dailyCompleted,
  weeklyCompleted,
  dailyStreak,
  weeklyStreak,
  powerUps,
  onUsePowerUp,
  onClaimLevelReward,
  onCompleteDaily,
  onCompleteWeekly,
}: GameViewportProps) {
  const [mode, setMode] = useState<GameMode>("classic");
  const [level, setLevel] = useState(1);
  const [timedRound, setTimedRound] = useState(1);
  const [timeLeft, setTimeLeft] = useState(75);
  const [lastTimeBonus, setLastTimeBonus] = useState(0);
  const [lossReason, setLossReason] = useState<"full" | "timeout">("full");
  const [seedOffset, setSeedOffset] = useState(0);
  const [score, setScore] = useState(0);
  const [challengeLabel, setChallengeLabel] = useState("Level 1");
  const [activeDateKey, setActiveDateKey] = useState("");
  const [activeWeekKey, setActiveWeekKey] = useState("");

  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [generatorConfig, setGeneratorConfig] = useState<CustomPuzzleConfig>({
    difficulty: "medium",
    numTypes: 6,
    numSets: 10,
    numShelves: 9,
    seedText: "SORTER-2026",
  });

  const [shelves, setShelves] = useState<ShelfCubby[]>(() =>
    generateCabinetFromSpec(getClassicSpec(1, 0))
  );
  const [selectedSlot, setSelectedSlot] = useState<SelectedSlot | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<SelectedSlot | null>(null);
  const [activeDrag, setActiveDrag] = useState<{
    shelfIdx: number;
    slotIdx: number;
    item: GameItem;
  } | null>(null);
  const [recentLanding, setRecentLanding] = useState<{
    itemId: string;
    dx: number;
    dy: number;
  } | null>(null);
  const [isPointerTracking, setIsPointerTracking] = useState(false);
  const [activePowerUp, setActivePowerUp] = useState<PowerUpType | null>(null);
  const [swapFirstSlot, setSwapFirstSlot] = useState<SelectedSlot | null>(null);
  const [earnedReward, setEarnedReward] = useState<Partial<PowerUpInventory> | null>(null);
  const [history, setHistory] = useState<
    { shelves: ShelfCubby[]; score: number; combo: number }[]
  >([]);
  const [gameState, setGameState] = useState<"playing" | "won" | "lost">("playing");
  const [combo, setCombo] = useState(0);
  const [hintMove, setHintMove] = useState<HintSuggestion | null>(null);
  const [matchedShelfId, setMatchedShelfId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const timeLeftRef = useRef(75);
  const statusTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const matchFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const landingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const pointerDraftRef = useRef<{
    shelfIdx: number;
    slotIdx: number;
    item: GameItem;
    startX: number;
    startY: number;
    hasDragged: boolean;
  } | null>(null);
  const dragOverKeyRef = useRef<string | null>(null);
  const activePowerUpRef = useRef<PowerUpType | null>(null);
  const moveItemRef = useRef<
    (fromShelf: number, fromSlot: number, toShelf: number, toSlot: number) => void
  >(() => {});
  const handleSlotTapRef = useRef<(shelfIdx: number, slotIdx: number) => void>(
    () => {}
  );

  const cancelActiveDrag = useCallback(() => {
    pointerDraftRef.current = null;
    dragOverKeyRef.current = null;
    setIsPointerTracking(false);
    setActiveDrag(null);
    setDragOverSlot(null);
  }, []);

  const triggerLandingOffset = useCallback((itemId: string, dx: number, dy: number) => {
    if (landingTimerRef.current) {
      clearTimeout(landingTimerRef.current);
    }
    setRecentLanding({ itemId, dx, dy });
    landingTimerRef.current = setTimeout(() => {
      setRecentLanding(null);
    }, 380);
  }, []);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current) clearTimeout(statusTimerRef.current);
      if (matchFlashTimerRef.current) clearTimeout(matchFlashTimerRef.current);
      if (landingTimerRef.current) clearTimeout(landingTimerRef.current);
    };
  }, []);

  const showStatus = useCallback((msg: string) => {
    setStatusMessage(msg);
    if (statusTimerRef.current) {
      clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = setTimeout(() => {
      setStatusMessage(null);
    }, 2500);
  }, []);

  const flashShelfMatch = useCallback((shelfId: number) => {
    setMatchedShelfId(shelfId);
    if (matchFlashTimerRef.current) {
      clearTimeout(matchFlashTimerRef.current);
    }
    matchFlashTimerRef.current = setTimeout(() => {
      setMatchedShelfId(null);
    }, 550);
  }, []);

  const playSound = useCallback(
    (type: "click" | "place" | "match" | "win" | "lose") => {
      if (!soundEnabled) return;
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        const audioCtx = new AudioContextClass();
        if (audioCtx.state === "suspended") {
          audioCtx.resume();
        }
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);

        const now = audioCtx.currentTime;
        if (type === "click") {
          osc.frequency.setValueAtTime(420, now);
          osc.frequency.exponentialRampToValueAtTime(580, now + 0.06);
          gain.gain.setValueAtTime(0.12, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.06);
          osc.start(now);
          osc.stop(now + 0.06);
        } else if (type === "place") {
          osc.frequency.setValueAtTime(340, now);
          osc.frequency.exponentialRampToValueAtTime(460, now + 0.07);
          gain.gain.setValueAtTime(0.14, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.07);
          osc.start(now);
          osc.stop(now + 0.07);
        } else if (type === "match") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.07);
          osc.frequency.setValueAtTime(783.99, now + 0.14);
          gain.gain.setValueAtTime(0.2, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.3);
          osc.start(now);
          osc.stop(now + 0.3);
        } else if (type === "win") {
          osc.type = "sine";
          const notes = [440, 554.37, 659.25, 880];
          notes.forEach((freq, idx) => {
            const o = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            o.connect(g);
            g.connect(audioCtx.destination);
            o.frequency.setValueAtTime(freq, now + idx * 0.1);
            g.gain.setValueAtTime(0.18, now + idx * 0.1);
            g.gain.linearRampToValueAtTime(0.01, now + idx * 0.1 + 0.2);
            o.start(now + idx * 0.1);
            o.stop(now + idx * 0.1 + 0.2);
          });
        } else if (type === "lose") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(200, now);
          osc.frequency.linearRampToValueAtTime(100, now + 0.28);
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.28);
          osc.start(now);
          osc.stop(now + 0.28);
        }
      } catch {
        // AudioContext fallback
      }
    },
    [soundEnabled]
  );

  useEffect(() => {
    if (mode !== "timed" || gameState !== "playing" || generatorOpen) {
      return;
    }

    const interval = setInterval(() => {
      const next = timeLeftRef.current - 1;
      timeLeftRef.current = next;
      setTimeLeft(next);
      if (next <= 0) {
        clearInterval(interval);
        cancelActiveDrag();
        setActivePowerUp(null);
        setSwapFirstSlot(null);
        setSelectedSlot(null);
        setLossReason("timeout");
        setGameState("lost");
        playSound("lose");
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [mode, gameState, generatorOpen, playSound, cancelActiveDrag]);

  const startBoard = (
    nextMode: GameMode,
    spec: BoardSpec,
    label: string,
    nextLevel = level,
    nextOffset = 0,
    timedDuration?: number
  ) => {
    cancelActiveDrag();
    setRecentLanding(null);
    setMode(nextMode);
    setLevel(nextLevel);
    setSeedOffset(nextOffset);
    setChallengeLabel(label);
    setShelves(generateCabinetFromSpec(spec));
    setSelectedSlot(null);
    setActivePowerUp(null);
    setSwapFirstSlot(null);
    setEarnedReward(null);
    setLastTimeBonus(0);
    setLossReason("full");
    if (timedDuration !== undefined) {
      timeLeftRef.current = timedDuration;
      setTimeLeft(timedDuration);
    }
    setHistory([]);
    setGameState("playing");
    setCombo(0);
    setHintMove(null);
    onScoreChange(score, nextLevel);
  };

  const loadClassicLevel = (lvl: number, nextOffset = 0) => {
    const safeLevel = Math.max(1, lvl);
    startBoard(
      "classic",
      getClassicSpec(safeLevel, nextOffset),
      `Level ${safeLevel}`,
      safeLevel,
      nextOffset
    );
  };

  const startDailyChallenge = (offset = 0) => {
    const dateKey = getTodayDateKey();
    setActiveDateKey(dateKey);
    startBoard(
      "daily",
      {
        seedKey: `daily-${dateKey}-off-${offset}`,
        numTypes: 7,
        numSets: 11,
        numShelves: 9,
      },
      `Daily • ${dateKey}`,
      level,
      offset
    );
    showStatus(`Daily Challenge (${dateKey}) loaded`);
  };

  const startWeeklyChallenge = (offset = 0) => {
    const weekKey = getCurrentWeekKey();
    setActiveWeekKey(weekKey);
    startBoard(
      "weekly",
      {
        seedKey: `weekly-${weekKey}-off-${offset}`,
        numTypes: 10,
        numSets: 16,
        numShelves: 9,
      },
      `Weekly • ${weekKey}`,
      level,
      offset
    );
    showStatus(`Weekly Challenge (${weekKey}) loaded`);
  };

  const startTimedChallenge = (round = 1, offset = 0) => {
    const safeRound = Math.max(1, round);
    const { spec, duration } = getTimedSpec(safeRound, offset);
    setTimedRound(safeRound);
    startBoard(
      "timed",
      spec,
      `Timed • Round ${safeRound}`,
      level,
      offset,
      duration
    );
    showStatus(`Timed Round ${safeRound}: ${formatCountdown(duration)} on the clock!`);
  };

  const startGeneratedPuzzle = (config: CustomPuzzleConfig, offset = 0) => {
    const cleanSeed = config.seedText.trim() || "CUSTOM";
    startBoard(
      "custom",
      {
        seedKey: `gen-${cleanSeed}-${config.numTypes}-${config.numSets}-${config.numShelves}-${offset}`,
        numTypes: config.numTypes,
        numSets: config.numSets,
        numShelves: config.numShelves,
      },
      `Custom • ${cleanSeed}`,
      level,
      offset
    );
    setGeneratorOpen(false);
    showStatus(`Generated puzzle "${cleanSeed}"`);
  };

  const handleRestartCurrent = () => {
    const nextOffset = seedOffset + 1;
    if (mode === "classic") {
      loadClassicLevel(level, nextOffset);
      showStatus(`Level ${level} restarted`);
    } else if (mode === "daily") {
      startDailyChallenge(nextOffset);
    } else if (mode === "weekly") {
      startWeeklyChallenge(nextOffset);
    } else if (mode === "timed") {
      startTimedChallenge(timedRound, nextOffset);
    } else {
      startGeneratedPuzzle(generatorConfig, nextOffset);
    }
  };

  const finalizeBoardAfterMutation = useCallback(
    (nextShelves: ShelfCubby[], nextScore: number, nextCombo: number) => {
      const allEmpty = nextShelves.every(
        (shelf) =>
          shelf.front.every((slot) => slot === null) &&
          shelf.backLayers.length === 0
      );

      if (allEmpty) {
        let finalScore = nextScore;
        if (mode === "timed") {
          const bonus = Math.max(0, timeLeftRef.current) * 15;
          finalScore += bonus;
          setLastTimeBonus(bonus);
        } else {
          setLastTimeBonus(0);
        }

        setScore(finalScore);
        setCombo(nextCombo);
        setShelves(nextShelves);
        onScoreChange(finalScore, level);

        let reward: Partial<PowerUpInventory> | null = null;
        if (mode === "classic") {
          reward = onClaimLevelReward(level + 1);
        } else if (mode === "daily") {
          reward = onCompleteDaily(activeDateKey || getTodayDateKey());
        } else if (mode === "weekly") {
          reward = onCompleteWeekly(activeWeekKey || getCurrentWeekKey());
        }
        setEarnedReward(reward);

        cancelActiveDrag();
        setActivePowerUp(null);
        setSwapFirstSlot(null);
        setSelectedSlot(null);
        setGameState("won");
        playSound("win");

        try {
          confetti({ particleCount: 110, spread: 75, origin: { y: 0.6 } });
        } catch {
          // ignore confetti error
        }
        return;
      }

      setScore(nextScore);
      setCombo(nextCombo);
      setShelves(nextShelves);
      onScoreChange(nextScore, level);

      const boardFull = nextShelves.every((shelf) =>
        shelf.front.every((slot) => slot !== null)
      );
      if (boardFull) {
        cancelActiveDrag();
        setActivePowerUp(null);
        setSwapFirstSlot(null);
        setSelectedSlot(null);
        setLossReason("full");
        setGameState("lost");
        playSound("lose");
      }
    },
    [
      activeDateKey,
      activeWeekKey,
      cancelActiveDrag,
      level,
      mode,
      onClaimLevelReward,
      onCompleteDaily,
      onCompleteWeekly,
      onScoreChange,
      playSound,
    ]
  );

  const moveItem = useCallback(
    (
      fromShelfIdx: number,
      fromSlotIdx: number,
      toShelfIdx: number,
      toSlotIdx: number
    ) => {
      if (gameState !== "playing") return;
      if (fromShelfIdx === toShelfIdx && fromSlotIdx === toSlotIdx) {
        setSelectedSlot(null);
        return;
      }

      const sourceShelf = shelves[fromShelfIdx];
      const targetShelf = shelves[toShelfIdx];
      if (!sourceShelf || !targetShelf) return;

      const movingItem = sourceShelf.front[fromSlotIdx];
      if (!movingItem) return;

      // Target slot must be empty
      if (targetShelf.front[toSlotIdx] !== null) return;

      setHistory((prev) => [
        ...prev,
        {
          shelves: cloneShelves(shelves),
          score,
          combo,
        },
      ]);

      const nextShelves = cloneShelves(shelves);
      nextShelves[fromShelfIdx].front[fromSlotIdx] = null;
      nextShelves[toShelfIdx].front[toSlotIdx] = { ...movingItem };

      setSelectedSlot(null);
      setDragOverSlot(null);
      setHintMove(null);

      let updatedScore = score;
      let updatedCombo = combo;
      let matched = false;

      // Check if target shelf now has 3 matching items in front
      if (isRowTripleMatched(nextShelves[toShelfIdx].front)) {
        matched = true;
        const matchedName = nextShelves[toShelfIdx].front[0]!.name;
        nextShelves[toShelfIdx].front = [null, null, null];
        const earned = 300 + updatedCombo * 50;
        updatedScore += earned;
        updatedCombo += 1;
        playSound("match");
        flashShelfMatch(nextShelves[toShelfIdx].id);
        showStatus(`Matched 3 ${matchedName}! +${earned} pts`);
      } else {
        updatedCombo = 0;
        playSound("place");
      }

      const backAdvancedCount = pruneAndAdvanceShelves(nextShelves);
      if (!matched && backAdvancedCount > 0) {
        showStatus("Back items moved forward!");
      }

      finalizeBoardAfterMutation(nextShelves, updatedScore, updatedCombo);
    },
    [
      combo,
      finalizeBoardAfterMutation,
      flashShelfMatch,
      gameState,
      playSound,
      score,
      shelves,
      showStatus,
    ]
  );

  const handleTogglePowerUp = (type: PowerUpType) => {
    if (gameState !== "playing") return;
    if (powerUps[type] <= 0) {
      showStatus("Out of charges — earn more via levels, Daily & Weekly!");
      return;
    }

    if (type === "magnet") {
      // Instant Magnet: locate best available type and clear 3 matching items immediately
      const frontCounts: Record<string, number> = {};
      const totalCounts: Record<string, number> = {};
      shelves.forEach((shelf) => {
        shelf.front.forEach((item) => {
          if (item) {
            frontCounts[item.type] = (frontCounts[item.type] || 0) + 1;
            totalCounts[item.type] = (totalCounts[item.type] || 0) + 1;
          }
        });
        shelf.backLayers.forEach((layer) => {
          layer.forEach((item) => {
            if (item) {
              totalCounts[item.type] = (totalCounts[item.type] || 0) + 1;
            }
          });
        });
      });

      const candidateTypes = Object.keys(totalCounts).filter((t) => totalCounts[t] >= 3);
      if (candidateTypes.length === 0) return;

      candidateTypes.sort((a, b) => (frontCounts[b] || 0) - (frontCounts[a] || 0));
      const targetType = candidateTypes[0];

      if (!onUsePowerUp("magnet")) return;

      const nextShelves = cloneShelves(shelves);
      let removed = 0;
      let flashId = -1;

      // Prefer removing from front slots first
      for (const shelf of nextShelves) {
        for (let idx = 0; idx < shelf.front.length && removed < 3; idx++) {
          if (shelf.front[idx]?.type === targetType) {
            shelf.front[idx] = null;
            removed++;
            flashId = shelf.id;
          }
        }
      }

      // Fill any remainder of the trio from back layers
      for (const shelf of nextShelves) {
        for (const layer of shelf.backLayers) {
          for (let idx = 0; idx < layer.length && removed < 3; idx++) {
            if (layer[idx]?.type === targetType) {
              layer[idx] = null;
              removed++;
              if (flashId === -1) flashId = shelf.id;
            }
          }
        }
      }

      pruneAndAdvanceShelves(nextShelves);
      const earned = 350 + combo * 50;
      const entry = ITEM_CATALOG.find((t) => t.type === targetType);

      setHistory([]);
      setSelectedSlot(null);
      setActivePowerUp(null);
      setSwapFirstSlot(null);
      setHintMove(null);
      playSound("match");
      if (flashId !== -1) flashShelfMatch(flashId);
      showStatus(`Magnet cleared 3 ${entry?.name ?? "goods"}! +${earned} pts`);
      finalizeBoardAfterMutation(nextShelves, score + earned, combo + 1);
      return;
    }

    // Targeted power-ups: Mallet & Swap
    setSelectedSlot(null);
    setHintMove(null);
    setSwapFirstSlot(null);
    setActivePowerUp((prev) => (prev === type ? null : type));
    playSound("click");
  };

  const applyMalletAt = useCallback(
    (shelfIdx: number, slotIdx: number) => {
      const targetItem = shelves[shelfIdx]?.front[slotIdx];
      if (!targetItem) return;
      if (!onUsePowerUp("mallet")) return;

      const nextShelves = cloneShelves(shelves);
      let removedCount = 0;
      let firstShelfId = nextShelves[shelfIdx].id;

      for (const shelf of nextShelves) {
        for (let i = 0; i < shelf.front.length; i++) {
          if (shelf.front[i]?.type === targetItem.type) {
            shelf.front[i] = null;
            removedCount++;
            firstShelfId = shelf.id;
          }
        }
        for (const layer of shelf.backLayers) {
          for (let i = 0; i < layer.length; i++) {
            if (layer[i]?.type === targetItem.type) {
              layer[i] = null;
              removedCount++;
            }
          }
        }
      }

      pruneAndAdvanceShelves(nextShelves);
      const setsCleared = Math.max(1, Math.round(removedCount / 3));
      const earned = setsCleared * 300 + combo * 50;

      setHistory([]);
      setSelectedSlot(null);
      setActivePowerUp(null);
      setSwapFirstSlot(null);
      setHintMove(null);
      playSound("match");
      flashShelfMatch(firstShelfId);
      showStatus(`Mallet smashed all ${removedCount} ${targetItem.name}! +${earned} pts`);
      finalizeBoardAfterMutation(nextShelves, score + earned, combo + 1);
    },
    [
      combo,
      finalizeBoardAfterMutation,
      flashShelfMatch,
      onUsePowerUp,
      playSound,
      score,
      shelves,
      showStatus,
    ]
  );

  const applySwapBetween = useCallback(
    (first: SelectedSlot, second: SelectedSlot) => {
      const itemA = shelves[first.shelfIdx]?.front[first.slotIdx];
      const itemB = shelves[second.shelfIdx]?.front[second.slotIdx];
      if (!itemA || !itemB) return;
      if (!onUsePowerUp("swap")) return;

      const nextShelves = cloneShelves(shelves);
      nextShelves[first.shelfIdx].front[first.slotIdx] = { ...itemB };
      nextShelves[second.shelfIdx].front[second.slotIdx] = { ...itemA };

      let updatedScore = score;
      let updatedCombo = combo;
      let matchedShelves = 0;

      const checkIndices = Array.from(new Set([first.shelfIdx, second.shelfIdx]));
      for (const sIdx of checkIndices) {
        if (isRowTripleMatched(nextShelves[sIdx].front)) {
          matchedShelves++;
          nextShelves[sIdx].front = [null, null, null];
          const earned = 300 + updatedCombo * 50;
          updatedScore += earned;
          updatedCombo += 1;
          flashShelfMatch(nextShelves[sIdx].id);
        }
      }

      if (matchedShelves === 0) {
        updatedCombo = 0;
        playSound("place");
        showStatus("Swapped items!");
      } else {
        playSound("match");
        showStatus(`Swap matched ${matchedShelves} shelf! +${updatedScore - score} pts`);
      }

      pruneAndAdvanceShelves(nextShelves);
      setHistory([]);
      setSelectedSlot(null);
      setActivePowerUp(null);
      setSwapFirstSlot(null);
      setHintMove(null);
      finalizeBoardAfterMutation(nextShelves, updatedScore, updatedCombo);
    },
    [
      combo,
      finalizeBoardAfterMutation,
      flashShelfMatch,
      onUsePowerUp,
      playSound,
      score,
      shelves,
      showStatus,
    ]
  );

  const handleSlotTap = useCallback(
    (shelfIdx: number, slotIdx: number) => {
      if (gameState !== "playing") return;
      const shelf = shelves[shelfIdx];
      if (!shelf) return;

      const item = shelf.front[slotIdx];

      if (activePowerUp === "mallet") {
        if (item) {
          applyMalletAt(shelfIdx, slotIdx);
        } else {
          showStatus("Tap any front item to smash all matching goods!");
        }
        return;
      }

      if (activePowerUp === "swap") {
        if (!item) {
          showStatus("Tap two front items to swap their places!");
          return;
        }
        if (!swapFirstSlot) {
          setSwapFirstSlot({ shelfIdx, slotIdx });
          playSound("click");
          return;
        }
        if (swapFirstSlot.shelfIdx === shelfIdx && swapFirstSlot.slotIdx === slotIdx) {
          setSwapFirstSlot(null);
          return;
        }
        applySwapBetween(swapFirstSlot, { shelfIdx, slotIdx });
        return;
      }

      if (item) {
        // Tapping the already selected item deselects it; tapping another front item selects it
        if (
          selectedSlot &&
          selectedSlot.shelfIdx === shelfIdx &&
          selectedSlot.slotIdx === slotIdx
        ) {
          setSelectedSlot(null);
        } else {
          setSelectedSlot({ shelfIdx, slotIdx });
          playSound("click");
        }
        return;
      }

      // Tapping an empty slot while an item is selected moves the item there
      if (selectedSlot) {
        setRecentLanding(null);
        moveItem(selectedSlot.shelfIdx, selectedSlot.slotIdx, shelfIdx, slotIdx);
      }
    },
    [
      activePowerUp,
      applyMalletAt,
      applySwapBetween,
      gameState,
      moveItem,
      playSound,
      selectedSlot,
      shelves,
      showStatus,
      swapFirstSlot,
    ]
  );

  useEffect(() => {
    activePowerUpRef.current = activePowerUp;
    moveItemRef.current = moveItem;
    handleSlotTapRef.current = handleSlotTap;
  }, [activePowerUp, moveItem, handleSlotTap]);

  useEffect(() => {
    if (!isPointerTracking) return;

    const findEmptySlotAt = (clientX: number, clientY: number): SelectedSlot | null => {
      const elements = document.elementsFromPoint(clientX, clientY);
      for (const el of elements) {
        const attr = el.getAttribute("data-empty-slot");
        if (attr && attr.includes(":")) {
          const [sStr, slotStr] = attr.split(":");
          const shelfIdx = Number(sStr);
          const slotIdx = Number(slotStr);
          if (!Number.isNaN(shelfIdx) && !Number.isNaN(slotIdx)) {
            return { shelfIdx, slotIdx };
          }
        }
      }
      return null;
    };

    const computeLandingOffset = (selector: string, clientX: number, clientY: number) => {
      const el = document.querySelector(selector);
      if (!el) return { dx: 0, dy: 0 };
      const rect = el.getBoundingClientRect();
      const targetCenterX = rect.left + rect.width / 2;
      const targetCenterY = rect.bottom - rect.height * 0.45;
      return {
        dx: clientX - targetCenterX,
        dy: clientY - targetCenterY,
      };
    };

    const handlePointerMove = (ev: PointerEvent) => {
      const draft = pointerDraftRef.current;
      if (!draft) return;

      if (!draft.hasDragged) {
        const dist = Math.hypot(ev.clientX - draft.startX, ev.clientY - draft.startY);
        if (dist > 8 && activePowerUpRef.current === null) {
          draft.hasDragged = true;
          setSelectedSlot(null);
          setRecentLanding(null);
          dragX.set(ev.clientX);
          dragY.set(ev.clientY);
          setActiveDrag({
            shelfIdx: draft.shelfIdx,
            slotIdx: draft.slotIdx,
            item: draft.item,
          });
        }
      }

      if (draft.hasDragged) {
        dragX.set(ev.clientX);
        dragY.set(ev.clientY);
        const target = findEmptySlotAt(ev.clientX, ev.clientY);
        const key = target ? `${target.shelfIdx}:${target.slotIdx}` : null;
        if (key !== dragOverKeyRef.current) {
          dragOverKeyRef.current = key;
          setDragOverSlot(target);
        }
      }
    };

    const finishPointer = (ev: PointerEvent, cancelled: boolean) => {
      const draft = pointerDraftRef.current;
      pointerDraftRef.current = null;
      dragOverKeyRef.current = null;
      setIsPointerTracking(false);
      setDragOverSlot(null);

      if (!draft) {
        setActiveDrag(null);
        return;
      }

      if (draft.hasDragged) {
        const target = cancelled ? null : findEmptySlotAt(ev.clientX, ev.clientY);
        if (target) {
          const { dx, dy } = computeLandingOffset(
            `[data-empty-slot="${target.shelfIdx}:${target.slotIdx}"]`,
            ev.clientX,
            ev.clientY
          );
          triggerLandingOffset(draft.item.id, dx, dy);
          setActiveDrag(null);
          moveItemRef.current(
            draft.shelfIdx,
            draft.slotIdx,
            target.shelfIdx,
            target.slotIdx
          );
        } else {
          const { dx, dy } = computeLandingOffset(
            `[data-front-slot="${draft.shelfIdx}:${draft.slotIdx}"]`,
            ev.clientX,
            ev.clientY
          );
          triggerLandingOffset(draft.item.id, dx, dy);
          setActiveDrag(null);
        }
      } else if (!cancelled) {
        handleSlotTapRef.current(draft.shelfIdx, draft.slotIdx);
      }
    };

    const onUp = (ev: PointerEvent) => finishPointer(ev, false);
    const onCancel = (ev: PointerEvent) => finishPointer(ev, true);

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [dragX, dragY, isPointerTracking, triggerLandingOffset]);

  const handleItemPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    shelfIdx: number,
    slotIdx: number,
    item: GameItem
  ) => {
    if (gameState !== "playing") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    pointerDraftRef.current = {
      shelfIdx,
      slotIdx,
      item,
      startX: e.clientX,
      startY: e.clientY,
      hasDragged: false,
    };
    dragX.set(e.clientX);
    dragY.set(e.clientY);
    setIsPointerTracking(true);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    cancelActiveDrag();
    setRecentLanding(null);
    const lastState = history[history.length - 1];
    setShelves(lastState.shelves);
    setScore(lastState.score);
    setCombo(lastState.combo);
    setHistory((prev) => prev.slice(0, -1));
    setSelectedSlot(null);
    setHintMove(null);
    setGameState("playing");
    playSound("click");
    showStatus("Last move undone");
    onScoreChange(lastState.score, level);
  };

  const handleShuffle = () => {
    if (gameState !== "playing") return;
    cancelActiveDrag();
    setRecentLanding(null);
    const allItems: GameItem[] = [];
    shelves.forEach((shelf) => {
      shelf.front.forEach((item) => {
        if (item) allItems.push({ ...item });
      });
      shelf.backLayers.forEach((layer) => {
        layer.forEach((item) => {
          if (item) allItems.push({ ...item });
        });
      });
    });

    if (allItems.length === 0) return;

    const nextOffset = seedOffset + 1;
    const rng = createSeededRng(Date.now() + nextOffset);
    const nextShelves = distributeItemsAcrossCabinet(allItems, shelves.length, rng);

    setSeedOffset(nextOffset);
    setShelves(nextShelves);
    setSelectedSlot(null);
    setHintMove(null);
    playSound("click");
    showStatus("Shelves shuffled!");
  };

  const handleHint = () => {
    if (gameState !== "playing") return;

    const emptySlots: { shelfIdx: number; slotIdx: number }[] = [];
    const frontItems: { shelfIdx: number; slotIdx: number; item: GameItem }[] = [];

    shelves.forEach((shelf, shelfIdx) => {
      shelf.front.forEach((item, slotIdx) => {
        if (item) {
          frontItems.push({ shelfIdx, slotIdx, item });
        } else {
          emptySlots.push({ shelfIdx, slotIdx });
        }
      });
    });

    if (frontItems.length === 0 || emptySlots.length === 0) return;

    let suggestion: HintSuggestion | null = null;

    // Priority 1: Complete a 3-match on a shelf that already holds 2 of that type and 1 empty slot
    for (let sIdx = 0; sIdx < shelves.length && !suggestion; sIdx++) {
      const shelf = shelves[sIdx];
      const emptyIdx = shelf.front.findIndex((s) => s === null);
      const nonNull = shelf.front.filter(Boolean) as GameItem[];
      if (emptyIdx !== -1 && nonNull.length === 2 && nonNull[0].type === nonNull[1].type) {
        const targetType = nonNull[0].type;
        const donor = frontItems.find(
          (f) => f.shelfIdx !== sIdx && f.item.type === targetType
        );
        if (donor) {
          suggestion = {
            fromShelf: donor.shelfIdx,
            fromSlot: donor.slotIdx,
            toShelf: sIdx,
            toSlot: emptyIdx,
            type: targetType,
          };
        }
      }
    }

    // Priority 2: Pair up two matching items onto a shelf that has 1 of that type + empty slots
    if (!suggestion) {
      for (let sIdx = 0; sIdx < shelves.length && !suggestion; sIdx++) {
        const shelf = shelves[sIdx];
        const emptyIdx = shelf.front.findIndex((s) => s === null);
        if (emptyIdx === -1) continue;
        for (const item of shelf.front) {
          if (!item) continue;
          const donor = frontItems.find(
            (f) => f.shelfIdx !== sIdx && f.item.type === item.type
          );
          if (donor) {
            suggestion = {
              fromShelf: donor.shelfIdx,
              fromSlot: donor.slotIdx,
              toShelf: sIdx,
              toSlot: emptyIdx,
              type: item.type,
            };
            break;
          }
        }
      }
    }

    // Priority 3: Free up a shelf that has back items waiting behind 1 front item
    if (!suggestion) {
      for (let sIdx = 0; sIdx < shelves.length && !suggestion; sIdx++) {
        const shelf = shelves[sIdx];
        const nonNullCount = shelf.front.filter(Boolean).length;
        if (nonNullCount === 1 && shelf.backLayers.length > 0) {
          const itemSlotIdx = shelf.front.findIndex((s) => s !== null);
          const target = emptySlots.find((e) => e.shelfIdx !== sIdx);
          if (itemSlotIdx !== -1 && target) {
            suggestion = {
              fromShelf: sIdx,
              fromSlot: itemSlotIdx,
              toShelf: target.shelfIdx,
              toSlot: target.slotIdx,
              type: shelf.front[itemSlotIdx]!.type,
            };
          }
        }
      }
    }

    // Fallback: Any valid move
    if (!suggestion) {
      const firstItem = frontItems[0];
      const target =
        emptySlots.find((e) => e.shelfIdx !== firstItem.shelfIdx) || emptySlots[0];
      suggestion = {
        fromShelf: firstItem.shelfIdx,
        fromSlot: firstItem.slotIdx,
        toShelf: target.shelfIdx,
        toSlot: target.slotIdx,
        type: firstItem.item.type,
      };
    }

    setHintMove(suggestion);
    setSelectedSlot({ shelfIdx: suggestion.fromShelf, slotIdx: suggestion.fromSlot });
    const entry = ITEM_CATALOG.find((t) => t.type === suggestion!.type);
    playSound("click");
    showStatus(`Hint: Move ${entry?.name ?? "highlighted item"} to the glowing slot!`);
  };

  const applyPreset = (preset: "easy" | "medium" | "hard" | "master") => {
    const p = PRESET_CONFIGS[preset];
    setGeneratorConfig((prev) => ({
      ...prev,
      difficulty: preset,
      numTypes: p.numTypes,
      numSets: p.numSets,
      numShelves: p.numShelves,
    }));
  };

  const randomizeSeedCode = () => {
    const num = Math.floor(1000 + Math.random() * 9000);
    setGeneratorConfig((prev) => ({ ...prev, seedText: `SORTER-${num}` }));
  };

  const totalRemainingItems = shelves.reduce(
    (sum, shelf) => sum + countShelfItems(shelf),
    0
  );
  const totalFrontEmpty = shelves.reduce(
    (sum, shelf) => sum + shelf.front.filter((s) => s === null).length,
    0
  );

  // Organize shelves into 3 wooden cabinet columns matching the reference design
  const columns: { shelf: ShelfCubby; shelfIdx: number }[][] = [[], [], []];
  shelves.forEach((shelf, shelfIdx) => {
    columns[shelfIdx % 3].push({ shelf, shelfIdx });
  });

  return (
    <div
      ref={containerRef}
      className={`relative bg-[#1a226c] text-white overflow-hidden shadow-2xl border border-white/15 flex flex-col select-none ${
        isTheaterMode
          ? "fixed inset-0 z-50 w-screen h-[100dvh] rounded-none"
          : "w-full max-w-6xl mx-auto rounded-2xl"
      }`}
    >
      {/* Challenge & Mode Switcher Bar */}
      <div className="bg-[#121647]/95 px-4 sm:px-6 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2.5 z-20">
        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadClassicLevel(level, 0)}
            className={`min-h-11 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer active:scale-95 touch-manipulation ${
              mode === "classic"
                ? "bg-gradient-to-r from-[#ff4757] to-[#ff6b81] text-white shadow-lg shadow-red-500/25"
                : "bg-indigo-950/90 text-indigo-100 hover:bg-indigo-900 hover:text-white border border-white/10"
            }`}
          >
            <Trophy className="size-4" />
            <span>Classic</span>
          </button>

          <button
            type="button"
            onClick={() => startDailyChallenge(0)}
            className={`min-h-11 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer active:scale-95 touch-manipulation ${
              mode === "daily"
                ? "bg-gradient-to-r from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/25"
                : "bg-indigo-950/90 text-indigo-100 hover:bg-indigo-900 hover:text-white border border-white/10"
            }`}
          >
            <Calendar className="size-4" />
            <span>Daily</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black flex items-center gap-0.5 ${
                dailyStreak > 0
                  ? "bg-amber-400/25 text-amber-300"
                  : "bg-white/10 text-indigo-300"
              }`}
              title={`Daily win streak: ${dailyStreak}`}
            >
              <Flame className="size-3 fill-current" />
              {dailyStreak}
            </span>
            {dailyCompleted && (
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/25 text-emerald-300 text-[10px] font-black">
                ✓
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => startWeeklyChallenge(0)}
            className={`min-h-11 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer active:scale-95 touch-manipulation ${
              mode === "weekly"
                ? "bg-gradient-to-r from-violet-500 to-purple-600 text-white shadow-lg shadow-purple-500/25"
                : "bg-indigo-950/90 text-indigo-100 hover:bg-indigo-900 hover:text-white border border-white/10"
            }`}
          >
            <CalendarDays className="size-4" />
            <span>Weekly</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black flex items-center gap-0.5 ${
                weeklyStreak > 0
                  ? "bg-amber-400/25 text-amber-300"
                  : "bg-white/10 text-indigo-300"
              }`}
              title={`Weekly win streak: ${weeklyStreak}`}
            >
              <Flame className="size-3 fill-current" />
              {weeklyStreak}
            </span>
            {weeklyCompleted && (
              <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/25 text-emerald-300 text-[10px] font-black">
                ✓
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => startTimedChallenge(timedRound, 0)}
            className={`min-h-11 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer active:scale-95 touch-manipulation ${
              mode === "timed"
                ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25"
                : "bg-indigo-950/90 text-indigo-100 hover:bg-indigo-900 hover:text-white border border-white/10"
            }`}
          >
            <Timer className="size-4" />
            <span>Timed</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setGeneratorOpen(true)}
          className={`min-h-11 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-all cursor-pointer active:scale-95 touch-manipulation ${
            mode === "custom"
              ? "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/25"
              : "bg-amber-500/20 border border-amber-400/40 text-amber-200 hover:bg-amber-500/30"
          }`}
        >
          <Wand2 className="size-4" />
          <span>Puzzle Generator</span>
        </button>
      </div>

      {/* Game Top HUD Bar (Fixed single-row height on desktop/tablet to prevent vertical jumps) */}
      <div className="bg-[#151a54]/90 backdrop-blur-md px-4 sm:px-6 py-2.5 min-h-[64px] flex flex-wrap items-center justify-between gap-2.5 border-b border-white/10 z-20">
        <div className="flex items-center flex-wrap gap-2 sm:gap-2.5">
          {mode === "classic" ? (
            <div className="flex items-center gap-1 bg-gradient-to-r from-red-500/25 to-orange-500/25 border border-red-400/35 px-2 py-1 rounded-full min-h-11">
              <button
                type="button"
                onClick={() => loadClassicLevel(level - 1, 0)}
                disabled={level <= 1}
                className="size-8 rounded-full hover:bg-white/15 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed flex items-center justify-center touch-manipulation"
                title="Previous Level"
                aria-label="Previous Level"
              >
                <ChevronLeft className="size-4 text-amber-300" />
              </button>
              <Trophy className="size-4 text-amber-400" />
              <span className="text-sm font-bold text-amber-200 px-1">{challengeLabel}</span>
              <button
                type="button"
                onClick={() => loadClassicLevel(level + 1, 0)}
                className="size-8 rounded-full hover:bg-white/15 cursor-pointer flex items-center justify-center touch-manipulation"
                title="Next Level"
                aria-label="Next Level"
              >
                <ChevronRight className="size-4 text-amber-300" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-white/10 border border-white/15 px-4 min-h-11 rounded-full">
              {mode === "daily" && <Calendar className="size-4 text-sky-400" />}
              {mode === "weekly" && <CalendarDays className="size-4 text-violet-400" />}
              {mode === "timed" && <Timer className="size-4 text-emerald-400" />}
              {mode === "custom" && <Wand2 className="size-4 text-amber-400" />}
              <span className="text-sm font-bold text-white">{challengeLabel}</span>
            </div>
          )}

          {mode === "timed" && (
            <div
              className={`flex items-center gap-2 px-4 min-h-11 rounded-full border text-sm font-black tabular-nums ${
                timeLeft <= 10
                  ? "bg-red-500/30 border-red-400 text-red-200 animate-pulse"
                  : timeLeft <= 25
                  ? "bg-amber-500/25 border-amber-400/60 text-amber-200"
                  : "bg-emerald-500/20 border-emerald-400/40 text-emerald-200"
              }`}
              aria-live="polite"
            >
              <Timer className="size-4" />
              <span>{formatCountdown(timeLeft)}</span>
            </div>
          )}

          <div className="flex items-center gap-2 bg-white/10 border border-white/10 px-4 min-h-11 rounded-full">
            <Sparkles className="size-4 text-amber-300" />
            <span className="text-sm font-bold text-amber-100 tabular-nums">
              Score: {score.toLocaleString("en-US")}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleHint}
            disabled={gameState !== "playing" || totalRemainingItems === 0}
            className="min-h-11 px-3.5 rounded-xl bg-amber-500/25 border border-amber-400/40 hover:bg-amber-500/35 text-amber-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-95 cursor-pointer flex items-center gap-1.5 text-xs font-bold touch-manipulation"
            title="Show Hint"
          >
            <Lightbulb className="size-4" />
            <span>Hint</span>
          </button>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="size-11 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-95 cursor-pointer flex items-center justify-center touch-manipulation"
            title="Undo Move"
            aria-label="Undo Move"
          >
            <RotateCcw className="size-4" />
          </button>

          <button
            type="button"
            onClick={handleShuffle}
            disabled={gameState !== "playing" || totalRemainingItems === 0}
            className="size-11 rounded-xl bg-white/10 hover:bg-white/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-95 cursor-pointer flex items-center justify-center touch-manipulation"
            title="Shuffle Shelves"
            aria-label="Shuffle Shelves"
          >
            <Shuffle className="size-4" />
          </button>

          <button
            type="button"
            onClick={handleRestartCurrent}
            className="size-11 rounded-xl bg-white/10 hover:bg-white/20 transition-colors active:scale-95 cursor-pointer flex items-center justify-center touch-manipulation"
            title="Restart Puzzle"
            aria-label="Restart Puzzle"
          >
            <Play className="size-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheaterMode}
            className="size-11 rounded-xl bg-white/10 hover:bg-white/20 transition-colors active:scale-95 cursor-pointer flex items-center justify-center touch-manipulation"
            title={isTheaterMode ? "Exit Expanded Mode" : "Expand Game View"}
            aria-label="Toggle Expanded View"
          >
            {isTheaterMode ? (
              <Minimize2 className="size-4 text-[#ff4757]" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </button>
        </div>
      </div>

      {/* Main 3D Wooden Cabinet Arena */}
      <div className="flex-1 px-3 sm:px-6 py-3 sm:py-4 flex flex-col justify-start min-h-[540px] sm:min-h-[590px] relative overflow-y-auto bg-gradient-to-b from-[#252e8f] via-[#20277a] to-[#192066]">
        {/* Subtle Geometric Wallpaper Pattern */}
        <svg
          className="absolute inset-0 w-full h-full opacity-25 pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="shelf-backdrop-pattern"
              width="72"
              height="72"
              patternUnits="userSpaceOnUse"
            >
              <polygon points="10,10 26,18 10,26" fill="#141a56" />
              <polygon points="56,14 40,22 56,30" fill="#141a56" />
              <polygon points="34,42 48,50 34,58" fill="#141a56" />
              <polygon points="64,46 52,56 64,64" fill="#141a56" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#shelf-backdrop-pattern)" />
        </svg>

        {/* Fixed-Height Status & Instruction Bar (Strictly h-10 so board NEVER jumps vertically) */}
        <div className="relative z-20 h-10 shrink-0 flex items-center justify-between gap-3 mb-2 px-1">
          <div className="min-w-0 flex-1 flex items-center gap-2">
            {activePowerUp ? (
              <div className="inline-flex items-center gap-2 bg-amber-500/25 border border-amber-300/60 rounded-lg px-3 h-8 max-w-full">
                <span className="text-xs font-bold text-amber-100 truncate">
                  {activePowerUp === "mallet"
                    ? "Mallet ready — tap an item to clear all of that kind"
                    : swapFirstSlot
                    ? "Swap ready — now tap the second item"
                    : "Swap ready — tap the first item"}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setActivePowerUp(null);
                    setSwapFirstSlot(null);
                  }}
                  className="px-2 py-0.5 rounded bg-black/45 hover:bg-black/65 text-[11px] font-bold text-white shrink-0 cursor-pointer touch-manipulation"
                >
                  Cancel
                </button>
              </div>
            ) : statusMessage ? (
              <div className="inline-flex items-center gap-1.5 bg-emerald-500/25 border border-emerald-400/45 text-emerald-100 px-3 h-8 rounded-full text-xs font-semibold truncate max-w-full">
                <span className="truncate">{statusMessage}</span>
              </div>
            ) : (
              <span className="text-xs sm:text-sm text-indigo-100/90 truncate">
                {selectedSlot
                  ? "Tap any empty shelf slot to place the selected item!"
                  : "Tap or drag goods onto a shelf — match 3 identical goods to clear."}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {combo > 1 && (
              <span className="inline-flex items-center gap-1 bg-gradient-to-r from-amber-500 to-red-500 text-white px-2.5 h-7 rounded-full text-xs font-black shadow-md">
                <Flame className="size-3 fill-current" /> {combo}x
              </span>
            )}
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-amber-200 tabular-nums">
              <span>{totalRemainingItems} left</span>
              <span className="hidden sm:inline text-indigo-200/80 font-medium">
                • {totalFrontEmpty} open
              </span>
            </div>
          </div>
        </div>

        {/* 3-Column 3D Wooden Shelf Cabinet (Larger, Fixed Top-Anchored Position) */}
        <LayoutGroup id="goods-sorter-cabinet">
          <div className="relative z-10 w-full max-w-5xl mx-auto pt-4 sm:pt-5 pb-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-y-6 md:gap-y-0 md:gap-x-0 items-start">
              {columns.map((colCubbies, colIdx) => {
                const isCenterColumn = colIdx === 1;
                return (
                  <div
                    key={colIdx}
                    className={`relative flex flex-col ${
                      isCenterColumn ? "md:-translate-y-4 z-10" : "z-0"
                    }`}
                  >
                    {/* Top Wooden Cornice Molding */}
                    <div className="h-4 sm:h-5 rounded-t-md bg-gradient-to-b from-[#fbb468] via-[#ec913f] to-[#c76b22] border-t border-x border-[#ffd7a1]/60 shadow-md relative">
                      <div className="absolute inset-x-0 bottom-0 h-1 bg-[#994a12]/50" />
                    </div>

                    {/* Outer Cabinet Frame */}
                    <div className="bg-[#d67b2e] px-2 sm:px-3 pb-2.5 shadow-[0_14px_28px_rgba(8,10,40,0.65)] border-x border-[#b05819] flex flex-col">
                      {colCubbies.map(({ shelf, shelfIdx }) => {
                        const frontBackLayer = shelf.backLayers[0] ?? null;
                        const isJustMatched = matchedShelfId === shelf.id;
                        const isShelfCleared =
                          shelf.front.every((s) => s === null) &&
                          shelf.backLayers.length === 0;

                        return (
                          <div key={shelf.id} className="relative flex flex-col">
                            {/* Recessed 3D Wooden Cubby Box (No overflow-hidden on outer wrapper so gliding items never clip) */}
                            <div className="relative h-[124px] sm:h-[138px] md:h-[146px] px-1.5 sm:px-2.5 pt-2 pb-1 flex items-end justify-between gap-1 border-x border-[#9f5018]/70">
                              {/* Inner Wood Shadow Backdrop */}
                              <div
                                className={`absolute inset-0 overflow-hidden pointer-events-none transition-colors duration-300 ${
                                  isJustMatched
                                    ? "bg-gradient-to-b from-emerald-900 via-amber-800 to-emerald-950"
                                    : "bg-gradient-to-b from-[#5c2c0e] via-[#7c3e17] to-[#633010]"
                                } shadow-[inset_0_10px_18px_rgba(24,8,0,0.75),inset_4px_0_10px_rgba(24,8,0,0.45),inset_-4px_0_10px_rgba(24,8,0,0.45)]`}
                                aria-hidden="true"
                              />

                              {/* Back-layer depth indicator */}
                              {shelf.backLayers.length > 0 && (
                                <div
                                  className="absolute top-1.5 right-1.5 z-20 px-1.5 py-0.5 rounded bg-black/55 border border-amber-300/30 text-[10px] font-bold text-amber-200 flex items-center gap-1 pointer-events-none"
                                  title={`${shelf.backLayers.length} hidden row(s) behind front items`}
                                >
                                  <Layers className="size-2.5" />
                                  <span>+{shelf.backLayers.length}</span>
                                </div>
                              )}

                              {/* Back Row Layer (darkened silhouette behind front items) */}
                              {frontBackLayer && (
                                <div
                                  className="absolute inset-x-1.5 sm:inset-x-2.5 bottom-3 grid grid-cols-3 gap-1 pointer-events-none z-0"
                                  aria-hidden="true"
                                >
                                  {frontBackLayer.map((backItem, bSlotIdx) => (
                                    <div
                                      key={bSlotIdx}
                                      className="flex items-end justify-center -translate-y-3 sm:-translate-y-4 scale-90 opacity-95"
                                    >
                                      {backItem ? (
                                        <motion.div
                                          layoutId={backItem.id}
                                          layout="position"
                                          initial={false}
                                          transition={{
                                            layout: {
                                              type: "spring",
                                              stiffness: 380,
                                              damping: 32,
                                              mass: 0.85,
                                            },
                                          }}
                                          className="will-change-transform"
                                        >
                                          <GoodsArtwork
                                            type={backItem.type}
                                            isBackLayer
                                            className="w-14 h-17 sm:w-16 sm:h-20"
                                          />
                                        </motion.div>
                                      ) : null}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* Front Row (3 Fixed-Size Interactive Slots) */}
                              <div className="relative z-10 w-full grid grid-cols-3 gap-1 items-end">
                                {shelf.front.map((item, slotIdx) => {
                                  const isSelected =
                                    selectedSlot?.shelfIdx === shelfIdx &&
                                    selectedSlot?.slotIdx === slotIdx;
                                  const isSwapFirst =
                                    swapFirstSlot?.shelfIdx === shelfIdx &&
                                    swapFirstSlot?.slotIdx === slotIdx;
                                  const isHintSource =
                                    hintMove?.fromShelf === shelfIdx &&
                                    hintMove?.fromSlot === slotIdx;
                                  const isHintTarget =
                                    hintMove?.toShelf === shelfIdx &&
                                    hintMove?.toSlot === slotIdx;
                                  const isDragTarget =
                                    dragOverSlot?.shelfIdx === shelfIdx &&
                                    dragOverSlot?.slotIdx === slotIdx;
                                  const isBeingDragged =
                                    activeDrag?.shelfIdx === shelfIdx &&
                                    activeDrag?.slotIdx === slotIdx;

                                  if (item) {
                                    const isJustLanded =
                                      recentLanding?.itemId === item.id;
                                    return (
                                      <button
                                        key={`slot-${shelfIdx}-${slotIdx}`}
                                        type="button"
                                        data-front-slot={`${shelfIdx}:${slotIdx}`}
                                        onPointerDown={(e) =>
                                          handleItemPointerDown(e, shelfIdx, slotIdx, item)
                                        }
                                        onClick={(e) => {
                                          if (e.detail === 0) {
                                            handleSlotTap(shelfIdx, slotIdx);
                                          }
                                        }}
                                        className={`relative h-[96px] sm:h-[108px] md:h-[116px] flex flex-col items-center justify-end pb-0.5 rounded-xl border-2 cursor-grab active:cursor-grabbing touch-none focus:outline-none transition-colors duration-150 ${
                                          isSwapFirst
                                            ? "border-violet-300 bg-violet-400/20"
                                            : isSelected
                                            ? "border-amber-300 bg-amber-300/15"
                                            : isHintSource
                                            ? "border-emerald-400 bg-emerald-400/15"
                                            : activePowerUp === "mallet"
                                            ? "border-transparent hover:border-amber-300/80"
                                            : "border-transparent"
                                        }`}
                                        title={`${item.name} — tap or drag to move`}
                                        aria-label={`${item.name} on shelf ${shelfIdx + 1}, slot ${slotIdx + 1}`}
                                      >
                                        {!isBeingDragged ? (
                                          <motion.div
                                            layoutId={isJustLanded ? undefined : item.id}
                                            layout={isJustLanded ? undefined : "position"}
                                            initial={
                                              isJustLanded
                                                ? {
                                                    x: recentLanding.dx,
                                                    y: recentLanding.dy,
                                                    scale: 1.12,
                                                  }
                                                : false
                                            }
                                            animate={{
                                              x: 0,
                                              y: isSelected || isSwapFirst ? -10 : 0,
                                              scale:
                                                isSelected || isSwapFirst
                                                  ? 1.09
                                                  : isHintSource
                                                  ? 1.05
                                                  : 1,
                                            }}
                                            whileHover={
                                              gameState === "playing" && !isSelected
                                                ? { y: -4, scale: 1.04 }
                                                : undefined
                                            }
                                            transition={{
                                              layout: {
                                                type: "spring",
                                                stiffness: 360,
                                                damping: 30,
                                                mass: 0.72,
                                              },
                                              x: {
                                                type: "spring",
                                                stiffness: 420,
                                                damping: 32,
                                                mass: 0.7,
                                              },
                                              y: {
                                                type: "spring",
                                                stiffness: 440,
                                                damping: 30,
                                              },
                                              scale: {
                                                type: "spring",
                                                stiffness: 440,
                                                damping: 30,
                                              },
                                            }}
                                            className="will-change-transform pointer-events-none relative z-30"
                                          >
                                            <GoodsArtwork
                                              type={item.type}
                                              className="w-16 h-20 sm:w-18 sm:h-22 md:w-20 md:h-24"
                                            />
                                          </motion.div>
                                        ) : (
                                          <div className="w-16 h-20 sm:w-18 sm:h-22 opacity-0 pointer-events-none" />
                                        )}
                                      </button>
                                    );
                                  }

                                  // Empty Slot (Fixed-Height Tap & Drop Target)
                                  return (
                                    <button
                                      key={`empty-${shelfIdx}-${slotIdx}`}
                                      type="button"
                                      data-empty-slot={`${shelfIdx}:${slotIdx}`}
                                      onClick={() => handleSlotTap(shelfIdx, slotIdx)}
                                      className={`h-[96px] sm:h-[108px] md:h-[116px] rounded-xl border-2 flex items-center justify-center transition-colors duration-150 touch-manipulation ${
                                        isHintTarget
                                          ? "border-dashed border-emerald-400 bg-emerald-400/20 animate-pulse cursor-pointer"
                                          : isDragTarget
                                          ? "border-dashed border-amber-300 bg-amber-300/25 cursor-pointer"
                                          : (selectedSlot || activeDrag) && !activePowerUp
                                          ? "border-dashed border-amber-300/55 bg-amber-200/10 hover:bg-amber-200/20 cursor-pointer"
                                          : "border-transparent"
                                      }`}
                                      aria-label={`Empty slot ${slotIdx + 1} on shelf ${shelfIdx + 1}`}
                                      title={
                                        selectedSlot && !activePowerUp
                                          ? "Tap to place item here"
                                          : isShelfCleared
                                          ? "Shelf cleared"
                                          : "Empty shelf slot"
                                      }
                                    >
                                      {(selectedSlot || activeDrag) && !activePowerUp && (
                                        <span
                                          className={`size-3 rounded-full pointer-events-none transition-transform duration-150 ${
                                            isDragTarget
                                              ? "bg-amber-200 scale-125"
                                              : "bg-amber-300/60"
                                          }`}
                                        />
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* 3D Beveled Wooden Shelf Plank */}
                            <div className="relative z-20">
                              <div className="h-2.5 bg-gradient-to-b from-[#f8ae62] to-[#e48a3a] border-t border-[#ffd8a8]/55" />
                              <div className="h-2.5 bg-gradient-to-b from-[#d87c2c] to-[#aa5315] shadow-[0_3px_5px_rgba(0,0,0,0.45)]" />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Smooth 60fps Floating Drag Layer (centered under pointer with zero layout jitter) */}
          {activeDrag && (
            <motion.div
              style={{
                position: "fixed",
                left: 0,
                top: 0,
                x: dragX,
                y: dragY,
                zIndex: 70,
              }}
              className="pointer-events-none will-change-transform"
            >
              <motion.div
                initial={{ scale: 1 }}
                animate={{ scale: 1.12 }}
                transition={{ type: "spring", stiffness: 520, damping: 28 }}
                className="-translate-x-1/2 -translate-y-1/2 drop-shadow-[0_16px_22px_rgba(0,0,0,0.68)]"
              >
                <GoodsArtwork
                  type={activeDrag.item.type}
                  className="w-18 h-22 sm:w-20 sm:h-24"
                />
              </motion.div>
            </motion.div>
          )}
        </LayoutGroup>

        {/* Special Power-Ups Dock */}
        <div className="relative z-10 mt-3 max-w-4xl w-full mx-auto bg-[#13184c]/90 backdrop-blur-md border border-white/15 rounded-2xl p-2.5 sm:p-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-200 flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-amber-400" />
              Special Power-Ups
            </span>
            <span className="text-[11px] text-indigo-200/80">
              Earned at Level 2, 3, 4, 6+ &amp; Daily / Weekly wins
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleTogglePowerUp("mallet")}
              disabled={
                gameState !== "playing" ||
                totalRemainingItems === 0 ||
                (powerUps.mallet <= 0 && activePowerUp !== "mallet")
              }
              className={`min-h-12 px-3 py-1.5 rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed touch-manipulation ${
                activePowerUp === "mallet"
                  ? "bg-amber-500 text-black border-amber-300 shadow-lg shadow-amber-500/30"
                  : "bg-amber-500/15 border-amber-400/35 text-amber-100 hover:bg-amber-500/25"
              }`}
              title="Tap an item to clear all identical goods across every shelf"
            >
              <div className="flex items-center gap-2 text-left">
                <div
                  className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${
                    activePowerUp === "mallet"
                      ? "bg-black/15 text-black"
                      : "bg-amber-400/20 text-amber-300"
                  }`}
                >
                  <Hammer className="size-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-black leading-tight">Mallet</div>
                  <div
                    className={`text-[10px] leading-tight ${
                      activePowerUp === "mallet" ? "text-black/75" : "text-amber-200/75"
                    }`}
                  >
                    Clear all same type
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-black ${
                  activePowerUp === "mallet"
                    ? "bg-black/20 text-black"
                    : "bg-black/35 text-amber-300"
                }`}
              >
                ×{powerUps.mallet}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTogglePowerUp("magnet")}
              disabled={
                gameState !== "playing" ||
                totalRemainingItems < 3 ||
                powerUps.magnet <= 0
              }
              className="min-h-12 px-3 py-1.5 rounded-xl border bg-sky-500/15 border-sky-400/35 text-sky-100 hover:bg-sky-500/25 flex items-center justify-between gap-2 transition-colors cursor-pointer active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed touch-manipulation"
              title="Instantly pulls and clears 3 matching goods"
            >
              <div className="flex items-center gap-2 text-left">
                <div className="size-8 rounded-lg bg-sky-400/20 text-sky-300 flex items-center justify-center shrink-0">
                  <Magnet className="size-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-black leading-tight">Magnet</div>
                  <div className="text-[10px] text-sky-200/75 leading-tight">
                    Auto-clear 1 trio
                  </div>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-xs font-black bg-black/35 text-sky-300">
                ×{powerUps.magnet}
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleTogglePowerUp("swap")}
              disabled={
                gameState !== "playing" ||
                totalRemainingItems < 2 ||
                (powerUps.swap <= 0 && activePowerUp !== "swap")
              }
              className={`min-h-12 px-3 py-1.5 rounded-xl border flex items-center justify-between gap-2 transition-colors cursor-pointer active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed touch-manipulation ${
                activePowerUp === "swap"
                  ? "bg-violet-500 text-white border-violet-300 shadow-lg shadow-violet-500/30"
                  : "bg-violet-500/15 border-violet-400/35 text-violet-100 hover:bg-violet-500/25"
              }`}
              title="Swap any two front items on the shelves"
            >
              <div className="flex items-center gap-2 text-left">
                <div
                  className={`size-8 rounded-lg flex items-center justify-center shrink-0 ${
                    activePowerUp === "swap"
                      ? "bg-white/20 text-white"
                      : "bg-violet-400/20 text-violet-300"
                  }`}
                >
                  <ArrowLeftRight className="size-4" />
                </div>
                <div>
                  <div className="text-xs sm:text-sm font-black leading-tight">Swap</div>
                  <div
                    className={`text-[10px] leading-tight ${
                      activePowerUp === "swap" ? "text-white/85" : "text-violet-200/75"
                    }`}
                  >
                    Swap any 2 items
                  </div>
                </div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-xs font-black ${
                  activePowerUp === "swap"
                    ? "bg-black/25 text-white"
                    : "bg-black/35 text-violet-300"
                }`}
              >
                ×{powerUps.swap}
              </span>
            </button>
          </div>
        </div>

        {/* Puzzle Generator Modal */}
        {generatorOpen && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-[#181d52] border border-white/20 rounded-2xl max-w-lg w-full max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="size-10 rounded-xl bg-amber-500/20 border border-amber-400/35 flex items-center justify-center text-amber-300">
                    <Wand2 className="size-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-white">Puzzle Generator</h3>
                    <p className="text-xs text-indigo-200/80">
                      Build a custom 3D shelf Goods Sorter board
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGeneratorOpen(false)}
                  className="size-11 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 flex items-center justify-center cursor-pointer touch-manipulation"
                  aria-label="Close puzzle generator"
                >
                  <X className="size-5" />
                </button>
              </div>

              {/* Difficulty Presets */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                  Presets
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(["easy", "medium", "hard", "master"] as const).map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`min-h-11 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer touch-manipulation ${
                        generatorConfig.difficulty === preset
                          ? "bg-amber-400 text-black border-amber-300"
                          : "bg-indigo-950/80 text-indigo-100 border-white/10 hover:bg-indigo-900"
                      }`}
                    >
                      {PRESET_CONFIGS[preset].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Touch-Friendly Steppers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-black/25 border border-white/10 rounded-xl p-3 space-y-2">
                  <span className="text-xs text-indigo-200 font-semibold block">
                    Item Types
                  </span>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        setGeneratorConfig((prev) => ({
                          ...prev,
                          difficulty: "custom",
                          numTypes: Math.max(2, prev.numTypes - 1),
                        }))
                      }
                      className="size-11 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer touch-manipulation"
                      aria-label="Decrease item types"
                    >
                      <Minus className="size-4" />
                    </button>
                    <span className="text-lg font-black text-white">
                      {generatorConfig.numTypes}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGeneratorConfig((prev) => ({
                          ...prev,
                          difficulty: "custom",
                          numTypes: Math.min(ITEM_CATALOG.length, prev.numTypes + 1),
                        }))
                      }
                      className="size-11 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer touch-manipulation"
                      aria-label="Increase item types"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-black/25 border border-white/10 rounded-xl p-3 space-y-2">
                  <span className="text-xs text-indigo-200 font-semibold block">
                    Sets (×3)
                  </span>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        setGeneratorConfig((prev) => ({
                          ...prev,
                          difficulty: "custom",
                          numSets: Math.max(3, prev.numSets - 1),
                        }))
                      }
                      className="size-11 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer touch-manipulation"
                      aria-label="Decrease sets"
                    >
                      <Minus className="size-4" />
                    </button>
                    <span className="text-lg font-black text-white">
                      {generatorConfig.numSets}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGeneratorConfig((prev) => ({
                          ...prev,
                          difficulty: "custom",
                          numSets: Math.min(20, prev.numSets + 1),
                        }))
                      }
                      className="size-11 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer touch-manipulation"
                      aria-label="Increase sets"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>

                <div className="bg-black/25 border border-white/10 rounded-xl p-3 space-y-2">
                  <span className="text-xs text-indigo-200 font-semibold block">
                    Shelves
                  </span>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() =>
                        setGeneratorConfig((prev) => ({
                          ...prev,
                          difficulty: "custom",
                          numShelves: Math.max(3, prev.numShelves - 3),
                        }))
                      }
                      className="size-11 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer touch-manipulation"
                      aria-label="Decrease shelves"
                    >
                      <Minus className="size-4" />
                    </button>
                    <span className="text-lg font-black text-white">
                      {generatorConfig.numShelves}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setGeneratorConfig((prev) => ({
                          ...prev,
                          difficulty: "custom",
                          numShelves: Math.min(12, prev.numShelves + 3),
                        }))
                      }
                      className="size-11 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer touch-manipulation"
                      aria-label="Increase shelves"
                    >
                      <Plus className="size-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Seed Input */}
              <div className="space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                  Puzzle Seed Code ({generatorConfig.numSets * 3} Total Goods)
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={generatorConfig.seedText}
                    onChange={(e) =>
                      setGeneratorConfig((prev) => ({ ...prev, seedText: e.target.value }))
                    }
                    placeholder="Enter seed code..."
                    className="flex-1 min-h-11 bg-black/35 border border-white/15 rounded-xl px-3.5 text-sm text-white placeholder-indigo-300/60 focus:outline-none focus:border-amber-400"
                  />
                  <button
                    type="button"
                    onClick={randomizeSeedCode}
                    className="min-h-11 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-indigo-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer touch-manipulation"
                    title="New Random Seed"
                  >
                    <Dices className="size-4 text-amber-300" />
                    <span>New Seed</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => startGeneratedPuzzle(generatorConfig, 0)}
                  className="flex-1 min-h-12 px-5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold flex items-center justify-center gap-2 shadow-lg shadow-amber-500/25 hover:opacity-95 active:scale-95 transition-all cursor-pointer touch-manipulation"
                >
                  <Play className="size-4" /> Generate & Play
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Win Overlay */}
        {gameState === "won" && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md z-40 flex flex-col items-center justify-center p-6 text-center">
            <div className="size-20 rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center shadow-2xl shadow-yellow-500/50 mb-4 animate-bounce">
              <Trophy className="size-10 text-black" />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mb-1">
              {mode === "classic"
                ? `Level ${level} Completed!`
                : mode === "daily"
                ? "Daily Challenge Completed!"
                : mode === "weekly"
                ? "Weekly Challenge Completed!"
                : mode === "timed"
                ? `Timed Round ${timedRound} Cleared!`
                : "Generated Puzzle Cleared!"}
            </h2>
            <p className="text-zinc-300 text-sm mb-3">
              Fantastic sorting skills! Current score: {score.toLocaleString("en-US")}
              {mode === "timed" && lastTimeBonus > 0
                ? ` (includes +${lastTimeBonus.toLocaleString("en-US")} time bonus!)`
                : ""}
            </p>

            {(mode === "daily" || mode === "weekly") && (
              <div className="mb-3 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold">
                <Flame className="size-4 fill-amber-400 text-amber-400" />
                {mode === "daily"
                  ? `Daily Win Streak: ${dailyStreak} ${dailyStreak === 1 ? "day" : "days"}`
                  : `Weekly Win Streak: ${weeklyStreak} ${weeklyStreak === 1 ? "week" : "weeks"}`}
              </div>
            )}

            {earnedReward && (
              <div className="mb-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-xs font-bold shadow-lg">
                <Gift className="size-4 text-emerald-300" />
                <span>Power-Up Reward: {formatRewardLabel(earnedReward)}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
              {mode === "classic" ? (
                <button
                  type="button"
                  onClick={() => loadClassicLevel(level + 1, 0)}
                  className="min-h-12 px-6 py-3 rounded-xl bg-gradient-to-r from-[#ff4757] to-[#ff6b81] text-white font-bold flex items-center gap-2 shadow-lg shadow-red-500/30 hover:scale-105 active:scale-95 transition-transform cursor-pointer touch-manipulation"
                >
                  Next Level <ArrowRight className="size-4" />
                </button>
              ) : mode === "timed" ? (
                <button
                  type="button"
                  onClick={() => startTimedChallenge(timedRound + 1, 0)}
                  className="min-h-12 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold flex items-center gap-2 shadow-lg shadow-emerald-500/30 hover:scale-105 active:scale-95 transition-transform cursor-pointer touch-manipulation"
                >
                  Next Timed Round <ArrowRight className="size-4" />
                </button>
              ) : mode === "custom" ? (
                <button
                  type="button"
                  onClick={() => {
                    const num = Math.floor(1000 + Math.random() * 9000);
                    const nextConfig = { ...generatorConfig, seedText: `SORTER-${num}` };
                    setGeneratorConfig(nextConfig);
                    startGeneratedPuzzle(nextConfig, 0);
                  }}
                  className="min-h-12 px-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 text-white font-bold flex items-center gap-2 shadow-lg shadow-amber-500/25 hover:scale-105 active:scale-95 transition-transform cursor-pointer touch-manipulation"
                >
                  <Dices className="size-4" /> Generate Another
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => loadClassicLevel(level, 0)}
                  className="min-h-12 px-6 py-3 rounded-xl bg-gradient-to-r from-[#ff4757] to-[#ff6b81] text-white font-bold flex items-center gap-2 shadow-lg shadow-red-500/30 hover:scale-105 active:scale-95 transition-transform cursor-pointer touch-manipulation"
                >
                  Play Classic Mode <ArrowRight className="size-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleRestartCurrent}
                className="min-h-12 px-5 py-3 rounded-xl bg-zinc-800 border border-white/15 text-zinc-200 font-semibold hover:bg-zinc-700 transition-colors cursor-pointer touch-manipulation"
              >
                Replay Puzzle
              </button>
            </div>
          </div>
        )}

        {/* Loss Overlay */}
        {gameState === "lost" && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md z-40 flex flex-col items-center justify-center p-6 text-center">
            <div className="size-20 rounded-3xl bg-gradient-to-tr from-red-500 to-rose-600 flex items-center justify-center shadow-2xl shadow-red-500/50 mb-4">
              {lossReason === "timeout" ? (
                <Timer className="size-10 text-white" />
              ) : (
                <AlertTriangle className="size-10 text-white" />
              )}
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white mb-1">
              {lossReason === "timeout" ? "Time's Up!" : "Shelves Are Full!"}
            </h2>
            <p className="text-zinc-300 text-sm mb-6">
              {lossReason === "timeout"
                ? "The countdown hit zero before all shelves were cleared."
                : "All front shelf slots are occupied with no matching 3-in-a-row."}
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {lossReason !== "timeout" && history.length > 0 && (
                <button
                  type="button"
                  onClick={handleUndo}
                  className="min-h-12 px-5 py-3 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold flex items-center gap-2 hover:bg-amber-500/30 transition-colors cursor-pointer touch-manipulation"
                >
                  <RotateCcw className="size-4" /> Undo Last Move
                </button>
              )}
              <button
                type="button"
                onClick={handleRestartCurrent}
                className="min-h-12 px-6 py-3 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 text-white font-bold flex items-center gap-2 shadow-lg shadow-red-500/30 hover:scale-105 active:scale-95 transition-transform cursor-pointer touch-manipulation"
              >
                Try Again <RotateCcw className="size-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Status Bar */}
      <div className="bg-[#121647]/95 backdrop-blur-md px-4 sm:px-6 py-2 flex items-center justify-between border-t border-white/10 text-xs text-indigo-200/80 z-20">
        <div className="flex items-center gap-3 sm:gap-4">
          <span>🎮 Goods Sorter 3D</span>
          <span className="hidden sm:inline">• Match 3 items on a shelf to clear</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-emerald-400 flex items-center gap-1 font-semibold">
            <CheckCircle2 className="size-3.5" /> Interactive & Ready
          </span>
        </div>
      </div>
    </div>
  );
}
