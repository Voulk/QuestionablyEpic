import ItemSet from "../ItemSet";
import TopGearResult from "./TopGearResult";
import { STATCONVERSION } from "../../../Engine/STAT";
import { CONSTRAINTS } from "../../../Engine/CONSTRAINTS";
import Player from "../../Player/Player";
import CastModel from "../../Player/CastModel";
import { getEffectValue } from "../../../../Retail/Engine/EffectFormulas/EffectEngine";
import { getItemSet, getSeasonalTier } from "Classic/Databases/RetailItemSetDB";
import { CONSTANTS } from "General/Engine/CONSTANTS";
import { generateReportCode } from "General/Modules/TopGear/Engine/TopGearEngineShared"
import Item from "General/Items/Item";
import { getEnchantByID } from "General/Engine/EnchantUtilities";
import { contentTypes, Stats } from "globalTypes";
import { getSetting } from "Retail/Engine/EffectFormulas/EffectUtilities";
import { applyConsumables } from "General/Engine/EnchantUtilitiesForever";

/**
 * == Top Gear Engine ==
 * The functions within have two primary functions.
 * - To build viable sets of gear. A viable set of gear will have one item in each slot (two for rings and trinkets). Any sets with multiple legendaries, or unique items that clash
 *   are auto-discarded.
 * - To evaluate each viable set to see which is best. Sets similar in strength will be listed as competitive alternatives.
 */

const softSlice = 30000;
const adjustWeights = true;


// This is just a timer function. We might eventually just move it to a timeUtility file for better re-use.
export function expensive(time: number) {
  let start = Date.now(),
    count = 0;
  while (Date.now() - start < time) count++;
  return count;
}

// Top Gear sets are run on their own thread. This can make passing full objects with functions tricky. This function recreates our player object since we'll need it
// for effect formulas. Think of it as creating a clone of our player by creating a new one and giving it the attributes that the last one had.
// We put false as the "getImages" prop for player so that the API call to get the players images do not run during Top Gear.
// TODO: investigate how it handles imported logs compared to live branch.
function setupPlayer(player: Player, castModel: any) {
  let newPlayer = new Player(player.charName, player.spec, player.charID, player.region, player.realm, player.race, "", "Retail");
  //newPlayer.castModel[contentType] = new CastModel(newPlayer.getSpec(), contentType);
  //newPlayer.castModel[contentType] = Object.assign(newPlayer.castModel[contentType], castModel);

  newPlayer.activeModelID = player.activeModelID;

  return newPlayer;
}



/**
 * This is our core Top Gear function. It puts together valid sets, then calls for them to be scored.
 *
 * @param {*} rawItemList A raw list of items. This is usually all of the items a player has selected.
 * @param {*} wepCombos Weapon combos are just a list of all possible weapon combinations (so staves are listed alone, and 1H + OHs are paired).
 * @param {*} player An object that represents the player
 * @param {*} baseHPS The models expected HPS. This is also stored in the CastModel but it's included separately for a faster reference. Could probably be rewritten out in future.
 * @param {*} userSettings The players settings. This represents the small settings panel near the top of Top Gear / Upgrade Finder.
 * @param {*} castModel
 * @returns A Top Gear result which includes the best set, and how close various alternatives are.
 */
export function runTopGearForever(rawItemList: Item[], wepCombos: Item[], player: Player, userSettings: any, castModel: any, advancedSelections: any) {
  //console.log("Running Top Gear")
  // == Setup Player & Cast Model ==
  // Create player / cast model objects in this thread based on data from the player character & player model.
  const newPlayer = setupPlayer(player, castModel);
  let newCastModel = new CastModel(newPlayer.getSpec(), "Raid", castModel.modelName, 0);
  newCastModel = Object.assign(newCastModel, castModel);

  // == Setup our list of items ==
  // We duplicate the users items so that nothing is changed during the Top Gear process.
  // If a player has the auto-socket setting on then we'll add sockets to their items.
  let itemList = deepCopyFunction(rawItemList);
  //itemList = userSettings.vaultDomGem !== "none" ? autoGemVault(itemList, userSettings) : itemList; // Deprecated

  // Duplicate Settings
  userSettings = JSON.parse(JSON.stringify(userSettings));

  // == Create Valid Item Sets ==
  // This just builds a set and adds it to our array so that we can score it later.
  // A valid set is just any combination of items that is wearable in-game. Item limits like on legendaries, unique items and so on are all adhered to.
  let itemSets = createSets(itemList, wepCombos, player.spec, advancedSelections);
  let resultSets = [];

  itemSets.sort((a, b) => (a.sumSoftScore < b.sumSoftScore ? 1 : -1));
  
  // == Evaluate Sets ==
  // We'll explain this more in the evalSet function header but we assign each set a score that includes stats, effects and more.
  for (var i = 0; i < itemSets.length; i++) {
      resultSets.push(evalSet(itemSets[i], newPlayer, userSettings, newCastModel, advancedSelections));
  }


  // == Sort and Prune sets ==
  // Prune sets (discard weak sets) outside of our top X sets (usually around 3000 but you can find the variable at the top of this file). This just makes anything further we do faster while not having
  // an impact on results.
  //itemSets.sort((a, b) => (a.hardScore < b.hardScore ? 1 : -1));
  resultSets.sort((a, b) => (a.hardScore < b.hardScore ? 1 : -1));
  //itemSets = pruneItems(itemSets, userSettings);
  resultSets = pruneSets(resultSets, userSettings);
  
  // == Build Differentials (sets similar in strength) ==
  // A differential is a set that wasn't our best but was close. We'll display these beneath our top gear so that a player could choose a higher stamina option, or a trinket they prefer
  // and so on if they are already close in strength.
  let differentials = [];
  let primeSet = resultSets[0];
  for (var k = 1; k < Math.min(CONSTRAINTS.Shared.topGearDifferentials + 1, resultSets.length); k++) {
    //differentials.push(buildDifferential(itemSets[k], primeSet, newPlayer, contentType));
    differentials.push(buildDifferential(resultSets[k], primeSet, newPlayer, newCastModel.modelType["Raid"] || "Default"));
  }

  // == Return sets ==
  // If we were able to make a set then create a Top Gear result and return it.
  // If not we'll send back an empty set which will show an error to the player. That's pretty rare nowadays but can happen if their SimC has empty slots in it and so on.
  if (resultSets.length === 0) {
    return null;
  } else {
    let result: TopGearResult = new TopGearResult(resultSets[0], differentials, "Raid");
    result.itemsCompared = resultSets.length;
    result.new = true;
    result.id = generateReportCode();
    return result;
  }
}

/**
 * Create valid sets of items based on the items selected. This function isn't particularly pretty, but does the job.
 * It could probably be rewritten quite easily nowadays.
 * @param {*} itemList A raw list of items. This is usually all of the items a player has selected.
 * @param {*} rawWepCombos Weapon combos are just a list of all possible weapon combinations (so staves are listed alone, and 1H + OHs are paired).
 * @returns
 */
function createSets(itemList: Item[], rawWepCombos: Item[], spec: string, advancedSelections: any) {
  const wepCombos = deepCopyFunction(rawWepCombos);

  const flasks = advancedSelections.flask && advancedSelections.flask.length > 0 ? advancedSelections.flask : ["automatic"];
 
  let setCount = 0;
  let itemSets = [];
  let slotLengths: {[key: string]: number} = {
    Head: 0,
    Neck: 0,
    Shoulder: 0,
    Back: 0,
    Chest: 0,
    Wrist: 0,
    Hands: 0,
    Waist: 0,
    Legs: 0,
    Feet: 0,
    Finger: 0,
    Trinket: 0,
    Weapon: 0,
  };

  let splitItems: {[key: string]: Item[]} = {
    Head: [],
    Neck: [],
    Shoulder: [],
    Back: [],
    Chest: [],
    Wrist: [],
    Hands: [],
    Waist: [],
    Legs: [],
    Feet: [],
    Finger: [],
    Trinket: [],
    WeaponSet: [],
  };

  for (var i = 0; i < itemList.length; i++) {
    let slot = itemList[i].slot;
    if (slot in slotLengths) {
      slotLengths[slot] += 1;
      splitItems[slot].push(itemList[i]);
    }
  }
  slotLengths.Weapon = wepCombos.length;
  for (var head = 0; head < slotLengths.Head; head++) {
    let softScore = { head: splitItems.Head[head].softScore,
                      shoulder: 0,
                      neck: 0,
                      back: 0,
                      chest: 0,
                      wrist: 0,
                      hands: 0,
                      waist: 0,
                      legs: 0,
                      feet: 0,
                      weapon: 0,
                      finger: 0,
                      finger2: 0, 
                      trinket: 0,
                      trinket2: 0,};
    for (var shoulder = 0; shoulder < slotLengths.Shoulder; shoulder++) {
      softScore.shoulder = splitItems.Shoulder[shoulder].softScore;

      for (var neck = 0; neck < slotLengths.Neck; neck++) {
        softScore.neck = splitItems.Neck[neck].softScore;

        for (var back = 0; back < slotLengths.Back; back++) {
          softScore.back = splitItems.Back[back].softScore;

          for (var chest = 0; chest < slotLengths.Chest; chest++) {
            softScore.chest = splitItems.Chest[chest].softScore;

            for (var wrist = 0; wrist < slotLengths.Wrist; wrist++) {
              softScore.wrist = splitItems.Wrist[wrist].softScore;

              for (var hands = 0; hands < slotLengths.Hands; hands++) {
                softScore.hands = splitItems.Hands[hands].softScore;

                for (var waist = 0; waist < slotLengths.Waist; waist++) {
                  softScore.waist = splitItems.Waist[waist].softScore;

                  for (var legs = 0; legs < slotLengths.Legs; legs++) {
                    softScore.legs = splitItems.Legs[legs].softScore;

                    for (var feet = 0; feet < slotLengths.Feet; feet++) {
                      softScore.feet = splitItems.Feet[feet].softScore;

                      for (var weapon = 0; weapon < slotLengths.Weapon; weapon++) {
                        //softScore.weapon = splitItems.Feet[feet].softScore; //
                        softScore.weapon = wepCombos[weapon].softScore;
                        wepCombos[weapon].slot = "CombinedWeapon";

                        for (var finger = 0; finger < slotLengths.Finger - 1; finger++) {
                          softScore.finger = splitItems.Finger[finger].softScore;

                          for (var finger2 = 1; finger2 < slotLengths.Finger; finger2++) {
                            softScore.finger2 = splitItems.Finger[finger2].softScore;

                            // Auto-delete sets that have matching ring IDs, unless one of the IDs is Shadowghast Ring in which case we'll allow it.
                            if (finger < finger2 && 
                                ((splitItems.Finger[finger].id !== splitItems.Finger[finger2].id) ||
                                (splitItems.Finger[finger].id === 215130 || splitItems.Finger[finger2].id === 215130) ||
                                (splitItems.Finger[finger].id === 215137 || splitItems.Finger[finger2].id === 215137) ||
                                splitItems.Finger[finger].id === 215135 || splitItems.Finger[finger].id === 240951)) {

                              for (var trinket = 0; trinket < slotLengths.Trinket - 1; trinket++) {
                                softScore.trinket = splitItems.Trinket[trinket].softScore;

                                for (var trinket2 = 1; trinket2 < slotLengths.Trinket; trinket2++) {
                                  softScore.trinket2 = splitItems.Trinket[trinket2].softScore;

                                  if (splitItems.Trinket[trinket].id !== splitItems.Trinket[trinket2].id && trinket < trinket2) {

                                    for (var flask = 0; flask < flasks.length; flask++) {

                                      let includedItems = [
                                          splitItems.Head[head],
                                          splitItems.Neck[neck],
                                          splitItems.Shoulder[shoulder],
                                          splitItems.Back[back],
                                          splitItems.Chest[chest],
                                          splitItems.Wrist[wrist],
                                          splitItems.Hands[hands],
                                          splitItems.Waist[waist],
                                          splitItems.Legs[legs],
                                          splitItems.Feet[feet],
                                          splitItems.Finger[finger],
                                          splitItems.Finger[finger2],
                                          splitItems.Trinket[trinket],
                                          splitItems.Trinket[trinket2],
                                          wepCombos[weapon][0]
                                        ];
                                        if (wepCombos[weapon].length > 1) includedItems.push(wepCombos[weapon][1])
                                        //console.log(JSON.stringify(wepCombos[weapon]));
                                        let sumSoft = sumScore(softScore);
   
                                        itemSets.push(new ItemSet(setCount, includedItems, sumSoft, spec, flasks[flask]));
                                        setCount++;

                                    }

 
                                  }
                                }
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  return itemSets;
}

function buildDifferential(itemSet: ItemSet, primeSet: ItemSet, player: Player, castModelType: string) {
  let doubleSlot: {[key: string]: number} = {};
  const primeList = primeSet.itemList;
  const diffList = itemSet.itemList;
  const modelDiff = 1;

  let differentials: {
    items: Item[]; //
    flask: number[]; //
    scoreDifference: number; 
    rawDifference: number; 
  } = {
    items: [],
    flask: [],
    scoreDifference: ((Math.round(primeSet.hardScore - itemSet.hardScore) / primeSet.hardScore) * 100 * modelDiff),
    rawDifference: Math.round(((itemSet.hardScore - primeSet.hardScore))),
  };


  for (var x = 0; x < primeList.length; x++) {
    // Check if the other set has the corresponding slot.
    if ((primeList[x].slot === "Offhand" && !diffList[x])) {
      // The prime list has an offhand but the diffList has ended already. There's nothing to add to differentials so skip.
      continue;
    }
    if (diffList[x] && primeList[x].uniqueHash !== diffList[x].uniqueHash) {
      //differentials.items.push(diffList[x]);
      doubleSlot[diffList[x].slot] = (doubleSlot[diffList[x].slot] || 0) + 1;

      // Trinkets and Rings
      if ((x === 13 || x === 11) && doubleSlot[diffList[x].slot] <= 1) {
        differentials.items.push(diffList[x]);
        differentials.items.push(diffList[x - 1]);
      }
      else if ((x === 10 || x === 12) && doubleSlot[diffList[x].slot] <= 1) {
        differentials.items.push(diffList[x]);
        differentials.items.push(diffList[x + 1]);
      }
      else if (doubleSlot[diffList[x].slot] <= 1) {
        differentials.items.push(diffList[x]);
      }
    }
  }

  // Check for flask differences
  if (primeSet.flask !== itemSet.flask && itemSet.flask && itemSet.flask !== "automatic") {
    differentials.flask.push(itemSet.flask);
  }

  if (diffList.length > primeList.length) {
    differentials.items.push(diffList[diffList.length - 1]);
  }

  return differentials;
}

/**
 * Make sure a set is viable, and then prune sets that aren't close to best.
 * @param {*} itemSets A sorted list of scored sets.
 * @returns A slimmer version of our set list.
 */
function pruneItems(itemSets: ItemSet[], userSettings: any) {
  let temp = itemSets.filter(function (set) {
    return set.verifySet(userSettings);
  });

  return temp.slice(0, softSlice);
}

function pruneSets(resultSets: any[], userSettings: any) {
  
  let temp = resultSets.filter(function (result) {
    return result.verifySet(userSettings);
  });

  return temp.slice(0, softSlice);
}


function sumScore(obj: any) {
  var sum = 0;
  for (var el in obj) {
    if (obj.hasOwnProperty(el)) { // eslint-disable-line
      sum += parseFloat(obj[el]);
    }
  }
  return sum;
}

function enchantItems(bonus_stats: Stats, setStats: Stats, castModel: any, contentType: contentTypes, spec: string) {
  let enchants: {[key: string]: string | number | number[]} = {}; // TODO: Cleanup

  
  /*enchants["CombinedWeapon"] = wepEnchantName; 
  enchants["2H Weapon"] = wepEnchantName; 
  enchants["1H Weapon"] = wepEnchantName; */

  return enchants;
}

// TODO: I think these are ItemSets. Confirm. 
function dupObject(set : any) {
  return JSON.parse(JSON.stringify(set));
}

function compileSetStats(itemSet) {
  let setStats = {spellpower: 0,
    intellect: 95, // Technically changes per race.
    spirit: 112, // Technically changes per race.
    mp5: 0,
    hps: 0,
    crit: 0,
    haste: 0,
    amp: 0,

    critMultDPS: 2, // Multiplicative
    critMultHPS: 0.5, // Additive
  }

    for (let i = 0; i < itemSet.itemList.length; i++) {
      let item = itemSet.itemList[i];

      for (const [stat, value] of Object.entries(item.stats)) {

        //if (stat in setStats) {
          //setStats[stat as keyof Stats] += value || 0;
          setStats[stat] = (setStats[stat] || 0) + value;

        //}

      }
      
      
      if (item.uniqueEquip && item.uniqueEquip.length > 0) {
        for (const unique of item.uniqueEquip) {
          itemSet.uniques[unique] = (itemSet.uniques[unique] || 0) + 1;
        }
      }

      if (item.setID) {
        itemSet.sets[item.setID] = (item.setID in itemSet.sets) ? itemSet.sets[item.setID] + 1 : 1;
      }

      if (item.effect) {
        let effect = item.effect;
        effect.level = item.level;
        itemSet.effectList.push(effect);
      }
    }


    itemSet.setStats = setStats;

    return itemSet;

}

/**
 * This is our evaluation function. It takes a complete set of gear and assigns it a score based on the sets stats, effects, legendaries and more.
 * @param {*} itemSet
 * @param {*} player
 * @param {*} baseHPS
 * @param {*} userSettings
 * @param {*} castModel
 * @returns 
 */
function evalSet(rawItemSet: ItemSet, player: Player, playerSettings: any, castModel: any, advancedSelections: any) {
  // == Setup ==
    const statBreakdown = {
    gear: {},
    enchants: {},
    effects: {},
    consumables: {},
    talentsAndBuffs: {},
  }

  let itemSet = rawItemSet//.clone();
  let builtSet = compileSetStats(itemSet);
  let report = {ramp: {}};
  let setStats = builtSet.setStats;
  let gearStats = dupObject(setStats);
  statBreakdown.gear = gearStats;
  const setBonuses = builtSet.sets;
  const useSeq = false;
  let enchantStats = {
    'intellect': 0,
    'spirit': 0,
    'healingpower': 0,
  };
  let evalStats: Stats = {};
  let hardScore = 0;
  let tierList = [];
  

  let bonus_stats = {
    intellect: 0,
    haste: 0,
    crit: 0,
    spellpower: 0,
    healingpower: 0,
    mp5: 0,
    spirit: 0,
    leech: 0,
    hps: 0,
    dps: 0,
    mana: 0,
    manaPerc: 1, // Mana *pool* increases
    allyStats: 0,
    critMult: 1, // Bonuses to the crit multiplier
  };

  // These are special variables the set includes. They are passed to effect formulas etc. This is a very flexible object.
  let setVariables: {[key: string]: number | string | number[] | boolean} = {

  };


  // == Enchants ==
  // We are going to rework this section. This is just a quickie. 
  const enchants: {[key: string]: string | number | number[]} = {};
  const enchantSetting = getSetting(playerSettings, "includeEnchantsForever");
  if (enchantSetting !== "None") {
      enchants["2H Weapon"] = "Insight";
      enchants["1H Weapon"] = "Insight";

      enchants["Offhand"] = "Wisdom";
      enchantStats['intellect'] += 6;
      enchantStats['spirit'] += 6;

      enchants["Head"] = "Lesser Arcanum of Voracity";
      enchantStats['spirit'] += 8;

      enchants["Neck"] = "Healing Power";
      enchantStats['healingpower'] += 11;

      if (enchantSetting === "Full") {
        enchants["Chest"] = "Greater Stats";
        enchantStats['intellect'] += 4;
        enchantStats['spirit'] += 4;
      }
      else if (enchantSetting === "Budget") {
        // Apply partial enchants if needed
        enchants["Chest"] = "Mystic Rugged Armor Kit";
        enchantStats['healingpower'] += 6;
      }

      if (enchantSetting === "Full") {
        enchants["Wrist"] = "Healing Power";
        enchantStats['healingpower'] += 24;
      }
      else if (enchantSetting === "Budget") {
        // Apply partial enchants if needed
        enchants["Wrist"] = "Lesser Healing Power";
        enchantStats['healingpower'] += 16;
      }


      enchants["Hands"] = "Mystic Rugged Armor Kit";
      enchantStats['healingpower'] += 6;

      enchants["Legs"] = "Lesser Arcanum of Voracity";
      enchantStats['spirit'] += 8;

      enchants["Feet"] = "Speed";
  }



  // =====================
  // ==== Consumables ====
  // =====================
  const consumableStats: Stats = {};
  const consumables = applyConsumables(consumableStats, playerSettings);

  // Add together the sets base stats & any enchants or gems we've added.
  compileStats(setStats, bonus_stats);
  compileStats(setStats, enchantStats);
  compileStats(setStats, consumableStats);


  let effectStats = [];
  let effectList = [...itemSet.effectList];

  // == Set Bonuses ==
  // --- Item Set Bonuses (usually tier) ---
  let usedSets: any[] = []
  for (const set in setBonuses) {
    if (setBonuses[set] > 1) {
      const itemSet: ItemEffect[] = getItemSet(set, setBonuses[set], player.getSpec())
      itemSet.forEach(setBonus => {
        if (!usedSets.includes(setBonus.name)) {
          effectList = effectList.concat(setBonus);
          usedSets.push(setBonus.name);
        }
      })
    }

  }

  for (var x = 0; x < effectList.length; x++) {
    const effect = effectList[x];
    effectStats.push(getEffectValue(effect, player, castModel, "Raid", effect.level, playerSettings, "Forever", setStats, setVariables));
  }

  const mergedEffectStats = mergeBonusStats(effectStats);
  compileStats(setStats, mergedEffectStats);
  statBreakdown.effects = mergedEffectStats;
  

  // == Scoring ==

  if (castModel.runCastModel) {
    const result = castModel.runCastModel(setStats, {...playerSettings, 
                                                              playerRace: player.race,
                                                              reporting: false,
                                                              strictSeq: false}, tierList, false);
    builtSet.metrics = result; // HPS & DPS.
    if (false /*&& getSetting(playerSettings, "metric") === "HPS + DPS"*/) hardScore = result.healing + result.damage;
    else hardScore = result.healing;
    
  }
  else {
    console.error("Invalid Scoring Detected. No scoring function.");
  }

  //addBaseStats(setStats); // Add our base stats, which are immune to DR. This includes our base 5% crit, and whatever base mastery our spec has.


  builtSet.hardScore = Math.round(1000 * hardScore) / 1000;

  builtSet.setStats = setStats;
  builtSet.enchantBreakdown = enchants;
  builtSet.report = report;
  //builtSet.statBreakdown = statBreakdown;
  
  //
  //if (player.spec() === "Discipline Priest" && contentType === "Raid") formatReport(report);
  //console.log(JSON.stringify(effectList));
  itemSet.effectList = effectList;
  
  return builtSet;
}

function mergeStat(stats: any, statName: any) {
  return stats.reduce(function (a: any, b: any) {
    if (!isNaN(b[statName])) return a + b[statName];
    else return a;
  }, 0);
}

// Merges together an array of bonus_stats.
export function mergeBonusStats(stats: any) {
  const val = {
    intellect: mergeStat(stats, "intellect"),
    haste: mergeStat(stats, "haste"),
    crit: mergeStat(stats, "crit"),
    healingpower: mergeStat(stats, "healingpower"),
    spirit: mergeStat(stats, "spirit"),
    mp5: mergeStat(stats, "mp5"),
    leech: mergeStat(stats, "leech"),
    hps: mergeStat(stats, "hps") + mergeStat(stats, "HPS"),
    dps: mergeStat(stats, "dps"),
    mana: mergeStat(stats, "mana"),
    manaPerc: mergeStat(stats, "manaPerc"),
    allyStats: mergeStat(stats, "allyStats"),
    bonusHPS: mergeStat(stats, "bonusHPS")

  };

  return val;
}


// Compiles stats & bonus stats into one array to which we can then apply DR etc.
function compileStats(stats: Stats, bonus_stats: Stats) {
  for (var stat in stats) {
    if (stat === "manaPerc") stats[stat] = (stats[stat] || 1) * (bonus_stats[stat] || 1);
    else stats[stat] += stat in bonus_stats ? bonus_stats[stat] : 0;
    stats[stat] = (stat === "hps" ? stats[stat] : Math.max(stats[stat], 0)); // Make sure we don't have negative stats. Some effects can bring us below 0, but gear can make up for it.
  }

  return stats;
}

// Add the amount of base stats each character has. 
function addBaseStats(stats: Stats) {
  stats.crit = (stats.crit || 0) + STATCONVERSION.CRIT * 5;
  stats.mastery = (stats.mastery || 0) + STATCONVERSION.MASTERY * 8;

  return stats;
}

const deepCopyFunction = (inObject: any): any => {
  let outObject: any, value: any, key: string;

  if (typeof inObject !== "object" || inObject === null) {
    return inObject; // Return the value if inObject is not an object
  }

  // Create an array or object to hold the values
  outObject = Array.isArray(inObject) ? [] : {};

  for (key in inObject) {
    value = inObject[key];

    // Recursively (deep) copy for nested objects, including arrays
    outObject[key] = deepCopyFunction(value);
  }

  return outObject;
};
