import type { PowerUpInventory, PowerUpType } from "./types";

export const DAILY_STORAGE_PREFIX = "goods_sorter_daily_";
export const WEEKLY_STORAGE_PREFIX = "goods_sorter_weekly_";
export const DAILY_HISTORY_KEY = "goods_sorter_daily_history";
export const WEEKLY_HISTORY_KEY = "goods_sorter_weekly_history";
export const POWERUPS_STORAGE_KEY = "goods_sorter_powerups_v1";
export const CLAIMED_LEVELS_KEY = "goods_sorter_claimed_levels_v1";
export const STREAK_UPDATE_EVENT = "goods-sorter-challenge-update";

export const DEFAULT_POWERUPS: PowerUpInventory = {
  mallet: 1,
  magnet: 1,
  swap: 1,
};

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(
    dt.getUTCDate()
  ).padStart(2, "0")}`;
}

export function getCurrentWeekKey(date = new Date()): string {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = target.getUTCDay() || 7;
  target.setUTCDate(target.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((target.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${target.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function getPreviousWeekKey(weekKey: string): string {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!match) return weekKey;
  const year = Number(match[1]);
  const week = Number(match[2]);
  // Jan 4 is always in ISO week 1
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));

  const targetMonday = new Date(week1Monday);
  targetMonday.setUTCDate(week1Monday.getUTCDate() + (week - 2) * 7);

  // Format back to ISO week
  const thursday = new Date(targetMonday);
  thursday.setUTCDate(targetMonday.getUTCDate() + 3);
  const isoYear = thursday.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const weekNo = Math.ceil(((thursday.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(weekNo).padStart(2, "0")}`;
}

function readKeyList(storageKey: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((v): v is string => typeof v === "string"));
    }
  } catch {
    // ignore storage parse failure
  }
  return new Set();
}

export function calculateStreak(
  completedSet: Set<string>,
  currentKey: string,
  getPrevKey: (k: string) => string
): number {
  let cursor = currentKey;
  if (!completedSet.has(cursor)) {
    cursor = getPrevKey(cursor);
    if (!completedSet.has(cursor)) {
      return 0;
    }
  }

  let streak = 0;
  let safety = 0;
  while (completedSet.has(cursor) && safety < 1000) {
    streak += 1;
    cursor = getPrevKey(cursor);
    safety += 1;
  }
  return streak;
}

export function readChallengeSnapshot(): string {
  const todayKey = getTodayDateKey();
  const weekKey = getCurrentWeekKey();

  const dailySet = readKeyList(DAILY_HISTORY_KEY);
  if (window.localStorage.getItem(`${DAILY_STORAGE_PREFIX}${todayKey}`) === "1") {
    dailySet.add(todayKey);
  }

  const weeklySet = readKeyList(WEEKLY_HISTORY_KEY);
  if (window.localStorage.getItem(`${WEEKLY_STORAGE_PREFIX}${weekKey}`) === "1") {
    weeklySet.add(weekKey);
  }

  const dailyCompleted = dailySet.has(todayKey);
  const weeklyCompleted = weeklySet.has(weekKey);
  const dailyStreak = calculateStreak(dailySet, todayKey, getPreviousDateKey);
  const weeklyStreak = calculateStreak(weeklySet, weekKey, getPreviousWeekKey);

  return `${dailyCompleted ? 1 : 0}|${dailyStreak}|${weeklyCompleted ? 1 : 0}|${weeklyStreak}`;
}

export function readPowerUps(): PowerUpInventory {
  try {
    const raw = window.localStorage.getItem(POWERUPS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_POWERUPS };
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      const obj = parsed as Record<string, unknown>;
      return {
        mallet:
          typeof obj.mallet === "number" && obj.mallet >= 0
            ? Math.floor(obj.mallet)
            : DEFAULT_POWERUPS.mallet,
        magnet:
          typeof obj.magnet === "number" && obj.magnet >= 0
            ? Math.floor(obj.magnet)
            : DEFAULT_POWERUPS.magnet,
        swap:
          typeof obj.swap === "number" && obj.swap >= 0
            ? Math.floor(obj.swap)
            : DEFAULT_POWERUPS.swap,
      };
    }
  } catch {
    // ignore storage parse failure
  }
  return { ...DEFAULT_POWERUPS };
}

export function readPowerUpSnapshot(): string {
  const inv = readPowerUps();
  return `${inv.mallet}|${inv.magnet}|${inv.swap}`;
}

function writePowerUps(inv: PowerUpInventory) {
  try {
    window.localStorage.setItem(POWERUPS_STORAGE_KEY, JSON.stringify(inv));
    window.dispatchEvent(new Event(STREAK_UPDATE_EVENT));
  } catch {
    // ignore storage error
  }
}

export function grantPowerUps(delta: Partial<PowerUpInventory>): PowerUpInventory {
  const current = readPowerUps();
  const next: PowerUpInventory = {
    mallet: current.mallet + (delta.mallet ?? 0),
    magnet: current.magnet + (delta.magnet ?? 0),
    swap: current.swap + (delta.swap ?? 0),
  };
  writePowerUps(next);
  return next;
}

export function consumePowerUp(type: PowerUpType): boolean {
  const current = readPowerUps();
  if (current[type] <= 0) return false;
  const next: PowerUpInventory = {
    ...current,
    [type]: current[type] - 1,
  };
  writePowerUps(next);
  return true;
}

export function getLevelMilestoneReward(reachedLevel: number): Partial<PowerUpInventory> | null {
  if (reachedLevel === 2) return { mallet: 1 };
  if (reachedLevel === 3) return { magnet: 1 };
  if (reachedLevel === 4) return { swap: 1 };
  if (reachedLevel >= 6 && reachedLevel % 2 === 0) {
    const mod = reachedLevel % 6;
    if (mod === 0) return { mallet: 1, magnet: 1 };
    if (mod === 2) return { magnet: 1, swap: 1 };
    return { mallet: 1, swap: 1 };
  }
  return null;
}

export function claimLevelMilestoneReward(
  reachedLevel: number
): Partial<PowerUpInventory> | null {
  const reward = getLevelMilestoneReward(reachedLevel);
  if (!reward) return null;

  try {
    const claimed = readKeyList(CLAIMED_LEVELS_KEY);
    const key = String(reachedLevel);
    if (claimed.has(key)) return null;
    claimed.add(key);
    window.localStorage.setItem(CLAIMED_LEVELS_KEY, JSON.stringify(Array.from(claimed)));
    grantPowerUps(reward);
    return reward;
  } catch {
    return null;
  }
}

export function recordDailyCompletion(dateKey: string): Partial<PowerUpInventory> | null {
  try {
    const set = readKeyList(DAILY_HISTORY_KEY);
    const alreadyDone =
      set.has(dateKey) ||
      window.localStorage.getItem(`${DAILY_STORAGE_PREFIX}${dateKey}`) === "1";

    window.localStorage.setItem(`${DAILY_STORAGE_PREFIX}${dateKey}`, "1");
    set.add(dateKey);
    window.localStorage.setItem(DAILY_HISTORY_KEY, JSON.stringify(Array.from(set).sort()));

    if (!alreadyDone) {
      const reward: Partial<PowerUpInventory> = { mallet: 1, magnet: 1 };
      grantPowerUps(reward);
      return reward;
    }

    window.dispatchEvent(new Event(STREAK_UPDATE_EVENT));
    return null;
  } catch {
    // ignore storage error
    return null;
  }
}

export function recordWeeklyCompletion(weekKey: string): Partial<PowerUpInventory> | null {
  try {
    const set = readKeyList(WEEKLY_HISTORY_KEY);
    const alreadyDone =
      set.has(weekKey) ||
      window.localStorage.getItem(`${WEEKLY_STORAGE_PREFIX}${weekKey}`) === "1";

    window.localStorage.setItem(`${WEEKLY_STORAGE_PREFIX}${weekKey}`, "1");
    set.add(weekKey);
    window.localStorage.setItem(WEEKLY_HISTORY_KEY, JSON.stringify(Array.from(set).sort()));

    if (!alreadyDone) {
      const reward: Partial<PowerUpInventory> = { mallet: 1, magnet: 1, swap: 1 };
      grantPowerUps(reward);
      return reward;
    }

    window.dispatchEvent(new Event(STREAK_UPDATE_EVENT));
    return null;
  } catch {
    // ignore storage error
    return null;
  }
}

export function resetPowerUpProgress() {
  try {
    window.localStorage.removeItem(CLAIMED_LEVELS_KEY);
    writePowerUps({ ...DEFAULT_POWERUPS });
  } catch {
    // ignore storage error
  }
}
