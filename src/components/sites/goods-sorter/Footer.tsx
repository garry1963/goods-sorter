"use client"

import React, { useState } from "react";
import { Gamepad2, Globe, Heart, Check } from "lucide-react";

const LANGUAGES = ["English", "Español", "Français", "Deutsch", "Português"];

export function Footer() {
  const [language, setLanguage] = useState("English");
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  return (
    <footer className="bg-[#15161a] border-t border-white/10 text-zinc-400 py-8 mt-8 select-none">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-gradient-to-tr from-[#ff4757] to-[#ff6b81] flex items-center justify-center shadow-lg shadow-red-500/30">
              <Gamepad2 className="size-6 text-white" />
            </div>
            <span className="font-black text-xl tracking-wider text-white">GOODS SORTER</span>
          </div>

          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLangMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-4 min-h-11 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-colors cursor-pointer touch-manipulation"
            >
              <Globe className="size-4" /> {language}
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 bottom-12 w-40 bg-[#1c1d22] border border-white/15 rounded-xl shadow-2xl py-1 z-40">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => {
                      setLanguage(lang);
                      setLangMenuOpen(false);
                    }}
                    className="w-full px-3.5 py-2.5 text-left text-xs text-zinc-200 hover:bg-white/10 flex items-center justify-between cursor-pointer touch-manipulation"
                  >
                    <span>{lang}</span>
                    {language === lang && <Check className="size-3.5 text-emerald-400" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end text-xs text-zinc-500">
          <p className="flex items-center gap-1">
            Built with <Heart className="size-3.5 text-red-500 fill-current" /> for puzzle fans.
          </p>
        </div>
      </div>
    </footer>
  );
}
