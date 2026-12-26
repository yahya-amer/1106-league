"use client";
import { useState } from "react";

// A slim post in each club's two colours, standing either side of the score.
const KIT: Record<string, [string, string]> = {
  ARS: ["#D8232F", "#F4F4F4"], AVL: ["#7A1F45", "#95BFE5"], BOU: ["#D2242B", "#16181A"], BRE: ["#F4F4F4", "#D8232F"],
  BHA: ["#1E63B8", "#F4F4F4"], CHE: ["#1F4FA8", "#1F4FA8"], COV: ["#7CC4EC", "#7CC4EC"], CRY: ["#C4263A", "#27549B"],
  EVE: ["#1E4BA3", "#F4F4F4"], FUL: ["#F4F4F4", "#16181A"], HUL: ["#F0A02E", "#16181A"], IPS: ["#2A5DB0", "#F4F4F4"],
  LEE: ["#F4F4F4", "#F2CB3A"], LIV: ["#C8202F", "#C8202F"], MCI: ["#7DB4E0", "#F4F4F4"], MUN: ["#D2242B", "#F2D544"],
  NEW: ["#F4F4F4", "#1B1D1F"], NFO: ["#D8232F", "#8E1420"], SUN: ["#F4F4F4", "#E0303A"], TOT: ["#F4F4F4", "#1D2C5E"],
};
/** Clubs with a crest file you have the right to use, saved as public/crests/ARS.svg and so on. The rest show their colours. */
const CRESTS: string[] = [];

export function Kit({ club }: { club: string }) {
  const [missing, setMissing] = useState(false);
  if (CRESTS.includes(club) && !missing) {
    return <img className="crest" src={`/crests/${club}.svg`} alt="" width={26} height={26} onError={() => setMissing(true)} />;
  }
  const [a, b] = KIT[club] ?? ["#60777d", "#33454b"];
  return <i className="kit" aria-hidden="true" style={{ background: `linear-gradient(${a} 50%, ${b} 50%)` }} />;
}
