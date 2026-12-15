
export function getItemSetEffectForever(effectName: string, additionalData: any) {

  /* -------- Trinket Data holds a trinkets actual power values. Formulas here, data there. ------- */
  if (itemSetData[effectName] !== undefined) {
    return itemSetData[effectName].runFunc(additionalData);
  }
  else return {};

}

type ItemSetData = Record<string, {
  runFunc: (additionalData: any) => Record<string, number>;
}>;

const itemSetData: ItemSetData = {
    "Druid T05-3": {
      runFunc: function(additionalData: any) {
      return {mp5: 8}
    }
  },
    "Druid T05-6": {
      runFunc: function(additionalData: any) {
        return {healingpower: 23}
      }
    },
    "Druid T1-2": {
        runFunc: function(additionalData: any) {
          return {spirit: 10}
        }
    },
    "Druid T1-4": {
        runFunc: function(additionalData: any) {
          return {healingpower: 26}
        }
    }
}