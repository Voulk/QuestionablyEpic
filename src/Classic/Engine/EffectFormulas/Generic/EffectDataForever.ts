import Player from "General/Modules/Player/Player";
import { Stats } from "globalTypes";

export function getGenericEffectForever(effectName, itemLevel, additionalData) {
  let bonus_stats = {};
  
  //let additionalData = {contentType: contentType, settings: userSettings, setStats: setStats, castModel: castModel, player: player, setVariables: setVariables};

  /* -------- Trinket Data holds a trinkets actual power values. Formulas here, data there. ------- */
  let activeEffect = effectData.find((effect) => effect.name === effectName);


  if (activeEffect !== undefined) {
    return activeEffect.runFunc(activeEffect.effects, itemLevel, additionalData);
  }
  else {
    return {};
  }
}

export const effectData = [
    { 
    name: "Taldramir, the Whispering Wood",
    effects: [
      {
        value: 720, 
        efficiency: 0.72,
        icd: 10,
        procRate: 1, // 100%
      },
    ],
    runFunc: function(data: Array<effectData>, player: Player, itemLevel: number, additionalData: any) {
      let bonus_stats: Stats = {};
      const effect = data[0];
      const wastage = 0.1;

      const procsPerMin = 60 / effect.icd * (1 - wastage);
      bonus_stats.hps = procsPerMin * effect.value * effect.efficiency / 60;

      return bonus_stats;
    },
  },
];