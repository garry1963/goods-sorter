"use client"

import React, { memo } from "react";
import { motion } from "motion/react";
import { Layers } from "lucide-react";
import type { GameItem, PowerUpType, ShelfCubby } from "./types";
import { GoodsArtwork } from "./GoodsIcons";

export interface LandingVector {
  dx: number;
  dy: number;
  scale?: number;
  isBackAdvance?: boolean;
}

export interface CubbySizePreset {
  cubbyHeight: string;
  slotHeight: string;
  frontArt: string;
  backArt: string;
}

interface ShelfCubbyBoxProps {
  shelf: ShelfCubby;
  shelfIdx: number;
  sizePreset: CubbySizePreset;
  selectedSlotIdx: number | null;
  swapFirstSlotIdx: number | null;
  hintFromSlotIdx: number | null;
  hintToSlotIdx: number | null;
  dragOverSlotIdx: number | null;
  draggingSlotIdx: number | null;
  isJustMatched: boolean;
  showDropTargets: boolean;
  activePowerUp: PowerUpType | null;
  gameState: "playing" | "won" | "lost";
  landingMap: Record<string, LandingVector>;
  onItemPointerDown: (
    e: React.PointerEvent<HTMLButtonElement>,
    shelfIdx: number,
    slotIdx: number,
    item: GameItem
  ) => void;
  onSlotTap: (shelfIdx: number, slotIdx: number) => void;
}

export const ShelfCubbyBox = memo(function ShelfCubbyBox({
  shelf,
  shelfIdx,
  sizePreset,
  selectedSlotIdx,
  swapFirstSlotIdx,
  hintFromSlotIdx,
  hintToSlotIdx,
  dragOverSlotIdx,
  draggingSlotIdx,
  isJustMatched,
  showDropTargets,
  activePowerUp,
  gameState,
  landingMap,
  onItemPointerDown,
  onSlotTap,
}: ShelfCubbyBoxProps) {
  const frontBackLayer = shelf.backLayers[0] ?? null;
  const isShelfCleared =
    shelf.front.every((s) => s === null) && shelf.backLayers.length === 0;

  return (
    <div className="relative flex flex-col">
      {/* Recessed 3D Wooden Cubby Box */}
      <div
        className={`relative ${sizePreset.cubbyHeight} px-1 sm:px-2 pt-1.5 pb-1 flex items-end justify-between gap-0.5 sm:gap-1 border-x border-[#9f5018]/70`}
      >
        {/* Inner Wood Shadow Backdrop */}
        <div
          className={`absolute inset-0 overflow-hidden pointer-events-none transition-colors duration-200 ${
            isJustMatched
              ? "bg-gradient-to-b from-emerald-800 via-amber-700 to-emerald-950"
              : "bg-gradient-to-b from-[#55280b] via-[#743914] to-[#5d2c0e]"
          } shadow-[inset_0_8px_14px_rgba(24,8,0,0.72)]`}
          aria-hidden="true"
        />

        {/* Back-layer depth indicator */}
        {shelf.backLayers.length > 0 && (
          <div
            className="absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded bg-black/55 border border-amber-300/30 text-[10px] font-bold text-amber-200 flex items-center gap-0.5 pointer-events-none"
            title={`${shelf.backLayers.length} hidden row(s) behind front items`}
          >
            <Layers className="size-2.5" />
            <span>+{shelf.backLayers.length}</span>
          </div>
        )}

        {/* Back Row Layer (darkened via opacity over recessed wood — zero CSS filter cost) */}
        {frontBackLayer && (
          <div
            className="absolute inset-x-1 sm:inset-x-2 bottom-2.5 grid grid-cols-3 gap-0.5 sm:gap-1 pointer-events-none z-0"
            aria-hidden="true"
          >
            {frontBackLayer.map((backItem, bSlotIdx) => (
              <div
                key={bSlotIdx}
                className="flex items-end justify-center -translate-y-2.5 sm:-translate-y-3 scale-90"
              >
                {backItem ? (
                  <GoodsArtwork
                    type={backItem.type}
                    isBackLayer
                    className={sizePreset.backArt}
                  />
                ) : null}
              </div>
            ))}
          </div>
        )}

        {/* Front Row (3 Fixed-Size Interactive Slots) */}
        <div className="relative z-10 w-full grid grid-cols-3 gap-0.5 sm:gap-1 items-end">
          {shelf.front.map((item, slotIdx) => {
            const isSelected = selectedSlotIdx === slotIdx;
            const isSwapFirst = swapFirstSlotIdx === slotIdx;
            const isHintSource = hintFromSlotIdx === slotIdx;
            const isHintTarget = hintToSlotIdx === slotIdx;
            const isDragTarget = dragOverSlotIdx === slotIdx;
            const isBeingDragged = draggingSlotIdx === slotIdx;

            if (item) {
              const landing = landingMap[item.id];
              const isLifted = isSelected || isSwapFirst;

              return (
                <button
                  key={`slot-${shelfIdx}-${slotIdx}`}
                  type="button"
                  data-front-slot={`${shelfIdx}:${slotIdx}`}
                  onPointerDown={(e) =>
                    onItemPointerDown(e, shelfIdx, slotIdx, item)
                  }
                  onClick={(e) => {
                    if (e.detail === 0) {
                      onSlotTap(shelfIdx, slotIdx);
                    }
                  }}
                  className={`relative ${sizePreset.slotHeight} flex flex-col items-center justify-end pb-0.5 rounded-xl border-2 cursor-grab active:cursor-grabbing touch-none focus:outline-none transition-colors duration-150 ${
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
                    landing ? (
                      <motion.div
                        key={`${item.id}-${landing.dx}-${landing.dy}`}
                        initial={{
                          x: landing.dx,
                          y: landing.dy,
                          scale: landing.scale ?? 1.08,
                          opacity: landing.isBackAdvance ? 0.45 : 1,
                        }}
                        animate={{
                          x: 0,
                          y: isLifted ? -8 : 0,
                          scale: isLifted ? 1.08 : isHintSource ? 1.04 : 1,
                          opacity: 1,
                        }}
                        transition={{
                          duration: 0.22,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="will-change-transform pointer-events-none relative z-30"
                      >
                        <GoodsArtwork
                          type={item.type}
                          className={sizePreset.frontArt}
                        />
                      </motion.div>
                    ) : (
                      <div
                        className={`pointer-events-none relative z-30 transition-transform duration-150 ease-out ${
                          isLifted
                            ? "-translate-y-2 scale-108"
                            : isHintSource
                            ? "scale-105"
                            : gameState === "playing"
                            ? "hover:-translate-y-1 hover:scale-103"
                            : ""
                        }`}
                      >
                        <GoodsArtwork
                          type={item.type}
                          className={sizePreset.frontArt}
                        />
                      </div>
                    )
                  ) : (
                    <div className={`${sizePreset.frontArt} opacity-0 pointer-events-none`} />
                  )}
                </button>
              );
            }

            return (
              <button
                key={`empty-${shelfIdx}-${slotIdx}`}
                type="button"
                data-empty-slot={`${shelfIdx}:${slotIdx}`}
                onClick={() => onSlotTap(shelfIdx, slotIdx)}
                className={`${sizePreset.slotHeight} rounded-xl border-2 flex items-center justify-center transition-colors duration-100 touch-manipulation ${
                  isHintTarget
                    ? "border-dashed border-emerald-400 bg-emerald-400/20 animate-pulse cursor-pointer"
                    : isDragTarget
                    ? "border-dashed border-amber-300 bg-amber-300/25 cursor-pointer"
                    : showDropTargets && !activePowerUp
                    ? "border-dashed border-amber-300/50 bg-amber-200/10 hover:bg-amber-200/20 cursor-pointer"
                    : "border-transparent"
                }`}
                aria-label={`Empty slot ${slotIdx + 1} on shelf ${shelfIdx + 1}`}
                title={
                  showDropTargets && !activePowerUp
                    ? "Tap to place item here"
                    : isShelfCleared
                    ? "Shelf cleared"
                    : "Empty shelf slot"
                }
              >
                {showDropTargets && !activePowerUp && (
                  <span
                    className={`size-3 rounded-full pointer-events-none transition-transform duration-100 ${
                      isDragTarget ? "bg-amber-200 scale-125" : "bg-amber-300/60"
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
        <div className="h-2 sm:h-2.5 bg-gradient-to-b from-[#f8ae62] to-[#e48a3a] border-t border-[#ffd8a8]/55" />
        <div className="h-2 sm:h-2.5 bg-gradient-to-b from-[#d87c2c] to-[#aa5315] shadow-[0_2px_4px_rgba(0,0,0,0.4)]" />
      </div>
    </div>
  );
});
