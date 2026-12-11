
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
        coefficient: 1.264787, 
        scalingClass: -7,
        ppm: 2,
        duration: 12,
      },
    ],
    runFunc: function(data, itemLevel, additionalData) {
      let bonus_stats = {};

      console.log("LEGENDARY STAFF");
      bonus_stats.hps = 65;
      return bonus_stats;
    },
  },
];