export type GameMode = "classic" | "daily" | "weekly" | "timed" | "custom";

export type PowerUpType = "mallet" | "magnet" | "swap";

export type PowerUpInventory = Record<PowerUpType, number>;

export interface GameItem {
  id: string;
  type: string;
  name: string;
}

export interface ShelfCubby {
  id: number;
  front: (GameItem | null)[]; // Always length 3 (3 slots per shelf)
  backLayers: (GameItem | null)[][]; // Stacked rows behind the front row
}

export interface CustomPuzzleConfig {
  difficulty: "easy" | "medium" | "hard" | "master" | "custom";
  numTypes: number;
  numSets: number;
  numShelves: number;
  seedText: string;
}
