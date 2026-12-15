import { getManaPool, getManaRegen, getAdditionalManaEffects, applyRaidBuffs } from './ClassicBase';
import { applyDiminishingReturns } from 'General/Engine/ItemUtilities';

// Run Spell Combos
// playerData = { spec, baseSpells, baseSettings, baseTalents, stats }
export function runSpellComboSuite(playerData, comboList, runCastSequence) {
    const simData = runSuite(playerData, comboList, runCastSequence, "Sequence");  

    return simData;
}


// Run APL
export function runAPLSuites(playerData, aplProfile, runCastSequence) {
    const simData = runSuite(playerData, aplProfile, runCastSequence, "APL");  

    return simData;

}

// Run APL
export function runCastProfileSuites(playerData, runCastProfile) {
    const simData = runSuite(playerData, {talents: []}, runCastProfile, "CastProfile");  

    return simData;

}

export function runStatSuites(playerData, aplList, runCastSequence) {
        // Weights
        const stats = ['intellect', 'crit', 'mastery', 'haste', 'versatility'];

        const baseline = runSuite(playerData, aplList, runCastSequence, "APL").avgHPS;
        
        const results = {};
        stats.forEach(stat => {

            let playerStats = JSON.parse(JSON.stringify(playerData.stats));
            playerStats[stat] = playerStats[stat] + 2400;
            const newPlayerData = {...playerData, stats: playerStats};
            const result = runSuite(newPlayerData, aplList, runCastSequence, "APL").avgHPS;
            results[stat] = result;
        });
        const weights = {}

        stats.forEach(stat => {
            weights[stat] = Math.round(1000*(results[stat] - baseline) / (results['intellect'] - baseline))/1000;
        });

        console.log(weights); 
        return weights;
}

export function runClassicStatSuite(profile, metric = "healing") {
    // Weights
    const stats = [ 'spellpower', 'intellect', 'crit', 'mastery', 'haste', 'spirit', 'mp5', 'hps', 'critMultHPS', 'critMultDPS'];
    const fightLength = 420;

    const activeStats = {
        intellect: 33000,
        spirit: 12000,
        spellpower: 15000,
        haste: 8000,
        crit: 8000,
        mastery: 8000,
        stamina: 5000,
        averageDamage: 821,
        weaponSwingSpeed: 2.6,
        isTwohanded: false,
        mp5: 0,
        critMultDPS: 2,
        critMultHPS: 1,
        hps: 0,
    }

    const scoreFunction = profile.scoreSet;

    let playerStats = JSON.parse(JSON.stringify(activeStats));
    applyRaidBuffs({}, playerStats);
    const testSettings = {reporting: true, hasteBuff: {value: "Haste Aura"}, classicMetaGem: {value: "Courageous Primal Diamond"}, druidLevelSixtyTalent: {value: "Soul of the Forest" }};

    const baseline = profile.initializeSet(testSettings);
    const baselineHPS = scoreFunction(baseline, playerStats, testSettings, ["Monk T16-2", "Monk T16-4"])[metric];


    const results = {};
    stats.forEach(stat => {
        const initSet = profile.initializeSet(testSettings);

        // Change result to be casts agnostic.
        let playerStats = JSON.parse(JSON.stringify(activeStats));
        if (stat.includes("critMult")) playerStats[stat] = playerStats[stat] + 0.01;
        else playerStats[stat] = playerStats[stat] + 1;
        applyRaidBuffs({}, playerStats);

        //const newPlayerData = {...playerData, stats: playerStats};
        const result = scoreFunction(initSet, playerStats, testSettings, ["Monk T16-2", "Monk T16-4"])
        results[stat] = result[metric];
    });
    const weights = {}



    stats.forEach(stat => {
        if (stat.includes("critMult")) weights[stat] = Math.round((results[stat] - baselineHPS) / 60);
        else weights[stat] = Math.round(1000*(results[stat] - baselineHPS)/(results['spellpower'] - baselineHPS))/1000;
    });

    /*
    const intRegen = getManaRegen({...playerData.stats, 'intellect': playerData.stats['intellect'] + 10}, playerData.spec) * 12 * 7;
    const intManaPool = getManaPool({...playerData.stats, 'intellect': playerData.stats['intellect'] + 10}, playerData.spec) - baselinePool;
    weights['intellect'] += Math.round(1000*((intRegen - baselineMana + intManaPool) * baselineHPM) / fightLength / (results['spellpower'] - baselineHPS))/1000;


    // Compute Mana averages

    const spiritRegen = getManaRegen({...playerData.stats, 'spirit': playerData.stats['spirit'] + 10}, playerData.spec) * 12 * 7;
    console.log("Gained X mana from spirit" + (spiritRegen - baselineMana) + " and 1 mana = " + baselineHPM + " healing");
    weights['spirit'] = Math.round(1000*((spiritRegen - baselineMana) * baselineHPM) / fightLength / (results['spellpower'] - baselineHPS))/1000;
    //weights['spirit'] = Math.round(1000*((spiritRegen - baselineMana) * baselineHPM) / fightLength / 10)/1000;
    weights['mp5'] = Math.round(1000*(10 * baselineHPM / 5) / (results['spellpower'] - baselineHPS))/1000;
    */

    // To return:
    // A baseline profile (to use for haste weights and mana)
    // Weights for Crit, Mastery and spellpower.
    // To form a set score we'll do the following:
    // - Filler HPM: Filler Spell + (SP x SP weight) + (...crit / mast x crit / mast weight) / fillerCost
    // - Crit / mast / sp valuation is just a simple effective HPW x stat
    return {weights: weights, baselineHPS: baselineHPS};
}

// The stat differential suite takes the stat profile stored on the APL and varies them by +-1000 and then stores the result. 
// We'll do this in stages of 100 but you can change it to 50 if you want more specificity.
export function runStatDifferentialSuite(playerData, aplList, runCastSequence) {
    const stats = [/*'crit', 'mastery', 'haste', */'haste'];
    const baseline = runSuite(playerData, aplList, runCastSequence, "APL").avgHPS;
    let counter = 0;
    const diffRange = Array.from({ length: 11 }, (_, index) => -500 + index * 100);

    stats.forEach(stat => {
        const results = [];
        diffRange.forEach(diff => {
            let playerStats = JSON.parse(JSON.stringify(playerData.stats));
            playerStats[stat] = playerStats[stat] + diff;

            const newPlayerData = {...playerData, stats: playerStats};

            const result = runSuite(newPlayerData, aplList, runCastSequence, "APL")//.avgHPS;
            const resultHPS = result.avgHPS;
            const runTime = result.elapsedTime;
            //results[stat] = result;
            results.push(Math.round(resultHPS - baseline));
            counter += 1;

            console.log("Run averaged: " + runTime + "ms (max: " + result.maxTime + "ms)");
            if (counter % 10 === 0) console.log("Counted: " + counter);
            //console.log(stat + " (" + diff + "): " + (result - baseline));
        })
        console.log(stat);
        console.log(results)

    })
}



// A small meta suite to run an APL at different durations.
// Note that we're mostly interested in runtime here, not HPS. We can use it to identify any issues that's causing our APL to run slowly.
export function runTimeSuite(playerData, aplList, runCastSequence) {
    const sequenceLengths = [40, 60, 80, 100, 120, 140, 160, 180];

    sequenceLengths.forEach(length => {
        const newPlayerData = {...playerData, settings: {...playerData.settings, seqLength: length}};

        const result = runSuite(newPlayerData, aplList, runCastSequence, "APL").elapsedTime;
        console.log(length + " t: " + result + "ms")
    })
    
}

// Runs suite over multiple profiles and prints the performance of each.
function runComparisonSuites(playerData, profiles, runCastSequence) {

    profiles.forEach(profile => {
        const newPlayerData = {...playerData};

        const result = runSuite(newPlayerData, profile, runCastSequence, "APL").elapsedTime;
        console.log(profile.tag + " hps: " + result.avgHPS + "ms");
    })
}

function runSuite(playerData, profile, runCastSequence, type) {
    const iterations = 1; //2600;
    let hps = []; 
    let hpm = [];
    let elapsedTime = [];

    const simData = {
        avgHPS: 0,
        maxHPS: 0,
        minHPS: 0,
        avgHPM: 0,
        elapsedTime: 0,
        sampleReport: {},
    }
    // Handle profile talents.
    if (profile.talents.length > 0) {
        profile.talents.forEach(talent => {
            playerData.talents[talent].points = playerData.talents[talent].maxPoints;
        });
    }

    for (let i = 0; i < iterations; i++) {
        let result = null;
        if (type === "APL") result = runCastSequence(["Rest"], JSON.parse(JSON.stringify(playerData.stats)), playerData.settings, playerData.talents, profile.apl);
        else if (type === "Sequence") result = runCastSequence(profile.seq, JSON.parse(JSON.stringify(playerData.stats)), playerData.settings, playerData.talents);
        else if (type === "CastProfile") result = runCastSequence(playerData);
        else console.error("Invalid type passed to runSuite()");
        //console.log(result);
        hps.push(result.hps);
        hpm.push(result.hpm);
        elapsedTime.push(result.elapsedTime);


    }

    // After our iterations, complete one last run but with reporting modes on. We don't want these on for everything because it increases runtime by a lot but it's 
    // fine for a single run. We can use this as an example report, and it'll help us identify any problems with rotation or even the sim itself.
    let singleReport = null;
    const adjSettings = {...playerData.settings, reporting: true, advancedReporting: true};
    if (type === "APL") singleReport = runCastSequence(["Rest"], JSON.parse(JSON.stringify(playerData.stats)), adjSettings, playerData.talents, profile.apl);
    else if (type === "Sequence") singleReport = runCastSequence(profile.seq, JSON.parse(JSON.stringify(playerData.stats)), adjSettings, playerData.talents);
   // else if (type === "CastProfile") singleReport = runCastSequence(playerData);
    
    simData.minHPS = Math.min(...hps)
    simData.maxHPS = Math.max(...hps)
    simData.avgHPS = hps.reduce((acc, current) => acc + current, 0) / iterations;
    simData.avgHPM = Math.round(100*(hpm.reduce((acc, current) => acc + current, 0) / iterations))/100;
    simData.elapsedTime = Math.round(1000*elapsedTime.reduce((acc, current) => acc + current, 0) / iterations)/1000;
    simData.maxTime = Math.round(1000*Math.max(...elapsedTime))/1000;

    if (singleReport && singleReport.advancedReport) simData.buffUptimes = calculateBuffUptime(singleReport.advancedReport);
    simData.sampleReport = singleReport;
    return simData;
}


// If running on Advanced mode, buffs are polled every 1000ms.
// We can thus calculate the uptime of each buff by counting the number of times it appears in the array of buffs and dividing by our runtime. 
// Things it can't currently do: 
// -- Won't Tell you how many stacks of a buff you had. Will tell you how many you had out on average.
// -- Won't give you a 100% precise uptime. If you need more precision then reduce buff polling time.
function calculateBuffUptime(data) {
    const buffCounts = {};
    // Iterate over the advanced report array.
    data.forEach(entry => {
      // Iterate over buffs in each entry
      entry.buffs.forEach(buff => {
        // Count occurrences of each buff
        buffCounts[buff] = (buffCounts[buff] || 0) + 1;
      });
    });
  
    // Calculate uptime for each buff given the number of times it appears.
    const totalEntries = data.length;
    const buffUptimes = {};
  
    for (const buff in buffCounts) {
      const occurrences = buffCounts[buff];
      const uptime = Math.round((occurrences / totalEntries) * 10000)/100; // Percentage uptime
      buffUptimes[buff] = uptime;
    }

    return buffUptimes;
}

export const runCastProfileSuite = (playerData, incCastProfile, runCastSequence, reporting = false) => {
    const castProfile = JSON.parse(JSON.stringify(incCastProfile));
    const totalCastTime = castProfile.reduce((acc, spell) => acc + (spell.castOverride ? spell.castOverride : Math.max(spell.castTime, 1.5)) * spell.cpm, 0);
    let fillerHPM = 0;
    castProfile.forEach(cast => {
        const data = runSpellComboSuite(playerData, {seq: [cast.spell], talents: {}}, runCastSequence)
        cast.cpm = cast.cpm /** (playerData.stats.haste / 128 / 100 + 1)*/;
        cast.hpc = data.sampleReport.totalHealing;
        cast.cost = cast.freeCast ? 0 : data.sampleReport.manaSpent;
        cast.healing = cast.hpc * cast.cpm;

        if (cast.fillerSpell) fillerHPM = cast.hpc / cast.cost;
    });


    const costPerMinute = castProfile.reduce((acc, spell) => acc + spell.cost * spell.cpm, 0);
    const totalHealing = castProfile.reduce((acc, spell) => acc + spell.healing, 0);

    // We don't want to run this every iteration since it adds expense.
    if (reporting) {
    // Over a fight
    const fightLength = 420;
    // Our stats are already buffed in the main profile, but that doesn't help us here where we're independently calculating our mana so we'll apply them again.
    const buffedStats = applyRaidBuffs({}, {...playerData.stats});

    const manaPool = getManaPool(buffedStats, playerData.spec) * 1.06;
    const regenPer5 = (getManaRegen(buffedStats, playerData.spec) + getAdditionalManaEffects(buffedStats, playerData.spec.replace(" Classic", "")).additionalMP5);
    const usagePer5 = costPerMinute / 12;

    console.log(regenPer5, " " , usagePer5, " ", manaPool);
    console.log("Time to oom: " + Math.round(manaPool / (usagePer5 - regenPer5) * 5) + "s");
    console.log("Profile HPS: " + totalHealing / 60);
    console.log("Time spent casting" + totalCastTime);
    console.log("Total Healing" + totalHealing);

    const healingBreakdown = {}
    castProfile.forEach(spell => {
        healingBreakdown[spell.spell] = (healingBreakdown[spell.spell] || 0) + Math.round(spell.healing / totalHealing * 10000) / 100;
    })
    console.log(healingBreakdown);
    }


    return {
        totalHealing: totalHealing,
        avgHPS: totalHealing / totalCastTime,
        avgHPM: totalHealing / costPerMinute,
        manaSpend: costPerMinute,
        fillerHPM: fillerHPM,
        sampleProfile: castProfile,
    }
}


export const buildStatChart = (playerData, testSettings, scoringFunction, statName) => {
    
    const baseStat = 200;
    const activeStats = {
        intellect: 2400,
        haste: baseStat,
        crit: baseStat,
        mastery: baseStat,
        versatility: baseStat,
        stamina: 19000,
        critMult: 2,
    };


    const results = [];
    for (let i = 0; i < 500; i += 10) {
        const newPlayerStats = {...activeStats, [statName]: baseStat + i};
        const score = scoringFunction(newPlayerStats, playerData, testSettings).healing;
        results.push(Math.round(score));
    }
    //console.log("==" + stat + "==")
    console.log(statName);
    console.log(JSON.stringify(results));
    //['haste'].forEach(stat => {

    //});
}

export const buildStatWeights = (playerData, scoringFunction, testSettings ) => {
        const stats = ['intellect', 'crit', 'haste', 'mastery', 'versatility', 'leech'];

    const activeStats = {
        intellect: 3200,
        haste: 800,
        crit: 800,
        mastery: 200,
        versatility: 800,
        stamina: 19000,
        leech: 0,
        critMult: 2,
    };
    
        const iterations = 1;
        let baseline = 0;
        
        for (let i = 0; i < iterations; i++) {

            baseline += scoringFunction(activeStats, playerData, testSettings).healing;
        }

        baseline = baseline / iterations;
       
        const results = {};
        stats.forEach(stat => {
            let statHealing = 0;
            let playerStats = JSON.parse(JSON.stringify(activeStats));
            playerStats[stat] = playerStats[stat] + 150;
            const newPlayerData = {...playerData, stats: playerStats};
            for (let i = 0; i < iterations; i++) {

                statHealing += scoringFunction(playerStats, newPlayerData, testSettings).healing;
                
            }
            results[stat] = statHealing / iterations;

        });
        const weights = {}

        stats.forEach(stat => {
            weights[stat] = Math.round(1000*(results[stat] - baseline) / (results['intellect'] - baseline))/1000;
        });
        console.log(weights); 

    return weights;

}

export const buildStatWeightsForever = (playerData, scoringFunction, testSettings ) => {
    const stats = ['healingpower', 'intellect', 'crit', 'haste', 'spirit', 'mp5'];

    const activeStats = {
        healingpower: 700,
        crit: 24,
        intellect: 250,
        haste: 0,
        spirit: 300,
        mp5: 40,
        spellpower: 0,
        critMult: 1.5,
    };
    
        const iterations = 1;
        let baseline = 0;
        
        for (let i = 0; i < iterations; i++) {

            baseline += scoringFunction(activeStats, playerData, testSettings).healing;
        }

        baseline = baseline / iterations;
       
        const results = {};
        stats.forEach(stat => {
            let statHealing = 0;
            let playerStats = JSON.parse(JSON.stringify(activeStats));
            playerStats[stat] = playerStats[stat] + 30;
            const newPlayerData = {...playerData, stats: playerStats};
            for (let i = 0; i < iterations; i++) {

                statHealing += scoringFunction(playerStats, newPlayerData, testSettings).healing;
                
            }
            results[stat] = statHealing / iterations;

        });
        const weights = {}

        stats.forEach(stat => {
            weights[stat] = Math.round(1000*(results[stat] - baseline) / (results['healingpower'] - baseline))/1000;
        });
        console.log(weights); 
        console.log(results);
        console.log(baseline);

    return weights;

}

export async function buildBestDistChart(scoreSet, playerData) {
    const totalPoints = 3000;
    const step = 40;
    const units = totalPoints / step;   
    let maxScore = 0;
    let evaluated = 0;
    let bestCombo = null;
    const yieldEvery = 500;

    outer: for (let hasteUnits = 0; hasteUnits <= units; hasteUnits++) {
    for (let critUnits = 0; critUnits <= units - hasteUnits; critUnits++) {
      for (let masteryUnits = 0; masteryUnits <= units - hasteUnits - critUnits; masteryUnits++) {
        const versatilityUnits = units - hasteUnits - critUnits - masteryUnits;
 
        const combo = {
          haste: hasteUnits * step,
          crit: critUnits * step,
          mastery: masteryUnits * step,
          versatility: versatilityUnits * step,
        };
 
                    
        let playerStats = {...combo, intellect: 3200};
        playerStats = applyDiminishingReturns(playerStats)
        const result = scoreSet(playerStats, playerData);
        const score = result.healing;
        evaluated++;
 
        if (score > maxScore) {
          maxScore = score;
          bestCombo = combo;
        }

        // Yield periodically so a long search doesn't block the UI thread
        if (evaluated % yieldEvery === 0) {
          //onProgress?.(evaluated, totalCombinations, { stats: best!, score: bestScore });
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      }
    }
  }

  console.log("Evaluated " + evaluated + " combinations. Best combo: ", bestCombo, " with score: ", maxScore);

  return bestCombo;

}

export const buildTCStatChart = (scoreSet, playerData) => {
    const statResults = []
    const baseStats = {
        intellect: 3200,
        haste: 0,
        crit: 0,
        mastery: 0,
        versatility: 0,
    }

    const stepSize = 120;
    const steps = 10;

    for (let i = 0; i <= steps; i++) {
        const res = {}
        Object.keys(baseStats).forEach(stat => {
            res.amount = i * stepSize;
            const playerStats = {...baseStats, [stat]: baseStats[stat] + i * stepSize};
            const result = scoreSet(playerStats, playerData);
            res[stat] = result.healing;
        });
        statResults.push(res);

    }

    console.log(statResults);

    return statResults;

}

