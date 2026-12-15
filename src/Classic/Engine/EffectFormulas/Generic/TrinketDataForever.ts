import CastModel from "General/Modules/Player/CastModel";
import Player from "General/Modules/Player/Player";

import { getGenericStatEffect, getEffectPPM, getGenericHealingIncrease, getGenericOnUseTrinket, processedValue, getGenericFlatProc } from "./ClassicEffectUtilities";
import { getHaste } from "General/Modules/Player/ClassDefaults/Generic/RampBase";
import { getSetting } from "Retail/Engine/EffectFormulas/EffectUtilities";
import { ClassicEffectData, Stats } from "globalTypes";


/* 
== RPPM ==
The SpellAuraOptions table takes a Spell ID and has a "SpellProcsPerMinuteID" which links to the SpellProcsPerMinute table which has the base proc
rate in the BaseProcRate field. There's also a ProcTypeMask field which will have a value like 16384. 


*/

type TrinketRunFunc = (data: ClassicEffectData[], player: any, itemLevel: number, additionalData: any) => Record<string, number>;

type Effect = {
  name: string;
  description?: string;
  effects: ClassicEffectData[];
  runFunc: TrinketRunFunc;
};



export function getAllTrinketDataForever() {
  return raidTrinketData.concat(dungeonTrinketData, otherTrinketData)
}

// TODO: Write proper comments.
export function getTrinketEffectForever(effectName: string, player: Player, itemLevel: number, additionalData: any) {
  let bonus_stats = {};

  /* -------- Trinket Data holds a trinkets actual power values. Formulas here, data there. ------- */
  const trinketData: Effect[] = raidTrinketData.concat(dungeonTrinketData, otherTrinketData);
  let activeTrinket = trinketData.find((trinket) => trinket.name === effectName);


  if (activeTrinket !== undefined) {
    return activeTrinket.runFunc(activeTrinket.effects, player, itemLevel, additionalData);
  }
  else {
    // Trinket not found. Not necessarily an error since we won't be implementing str / agi type trinkets.
    return {};
  }

}




const dpsProcMult = (spec: string) => {
  if (spec.includes("Discipline Priest")) return 1;
  else if (spec.includes("Restoration Shaman")) return 0.9;
  else return 0.1; 
}

const dpsPeriodicMult = (spec: string) => {
  if (spec.includes("Restoration Shaman")) return 0.9;
  return 0.1; 
}


/*
Phase One: Bell of Enraging Resonance, Jar of Ancient Remedies, Fall of Mortality, Theralion's Mana, 
Phase Two: 
Phase Three: 
*/
export const raidTrinketData: Effect[] = [
    {
    /* ---------------------------------------------------------------------------------------------- */
    /*                                             TrinketName                                        */
    /* ---------------------------------------------------------------------------------------------- */
    /* 
    */
    name: "TrinketName",
    effects: [
      { // 
        stat: "haste",
        coefficient: 0,
        values: [], 
        cooldown: 120,
        duration: 20,
      },
    ],
    runFunc: function(data, player, itemLevel, additionalData) {
      let bonus_stats = {};

      //bonus_stats.intellect = runGenericOnUseTrinket(data[0], itemLevel, additionalData.castModel);
      
      return bonus_stats;
    }
  },


]

/**
 * DUNGEON TRINKETS
 */
const dungeonTrinketData: Effect[] = [

]

// Any trinket that doesn't drop from a raid or dungeon.
const otherTrinketData: Effect[] = [
    {
    name: "Darkmoon Card: Blue Dragon",
    effects: [
      { // 
        stat: "spirit",
        value: 150, 
        duration: 15,
      },
    ],
    runFunc: function(data: Array<effectData>, player: Player, itemLevel: number, additionalData: any) {
      let bonus_stats: Stats = {};
      const effect = data[0]
      const procRate = 0.03;

      bonus_stats.spirit = effect.value * effect.duration / 60 * 24 * procRate;
      
      return bonus_stats;
    }
  },
    {
    name: "Serenity Field",
    effects: [
      { // 
        stat: "spirit",
        value: 72, 
        duration: 15,
        cooldown: 480
      },
    ],
    runFunc: function(data: Array<effectData>, player: Player, itemLevel: number, additionalData: any) {
      let bonus_stats: Stats = {};
      const effect = data[0]
      const fightLength = 5*60;

      bonus_stats.spirit = effect.value * effect.duration / fightLength;
      
      return bonus_stats;
    }
  },
  {
    name: "Second Wind",
    effects: [
      { // 
        stat: "mp5",
        value: 63, 
        duration: 10,
        cooldown: 900
      },
    ],
    runFunc: function(data: Array<effectData>, player: Player, itemLevel: number, additionalData: any) {
      let bonus_stats: Stats = {};
      const effect = data[0]
      const fightLength = 5*60;

      const totalManaGain = effect.value * 10;
      bonus_stats.mp5 = totalManaGain / effect.cooldown * 5;
      
      return bonus_stats;
    }
  },

]


