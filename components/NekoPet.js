"use client";
import { useEffect } from "react";

// A pixel cat (from the open-source neko-ts package) that chases the cursor and naps when you stop.
export default function NekoPet() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let neko, alive = true;
    Promise.all([import("neko-ts"), import("neko-ts/breeds")]).then(([{ Neko, NekoSizeVariations }, breeds]) => {
      if (!alive) return;
      neko = new Neko({ nekoSize: NekoSizeVariations.LARGE, speed: 14, breed: breeds.tabby });
    });
    return () => { alive = false; neko?.destroy(); };
  }, []);
  return null;
}