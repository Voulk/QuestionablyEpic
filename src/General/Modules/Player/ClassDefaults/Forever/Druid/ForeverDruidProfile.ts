import { CastProfile, PlayerSettings, SpellData, Stats } from "globalTypes";
import ForeverDruidTalentData from "./ForeverDruidTalentData.json";  
import { applyRaidBuffs, getManaPool, getRawSpiritRegen, runForeverSpell, runProfileSpellForever, applyForeverTalents } from "General/Modules/Player/ClassDefaults/Generic/ProfileUtilitiesForever";
import { convertStatPercentagesForever } from "../../Generic/ProfileUtilitiesForever";
import druidRawTalents from "./ForeverDruidTalentData.json";
import { compileProfileReportingData, completeCastProfile, getSpellEntry } from "../../Generic/ProfileUtilities";
import specSpellDB from "./ForeverDruidSpellDB.json";
import { importTalents } from "General/Modules/TheorycraftingGUI/ForeverTalentPanel/ForeverTalentSerialization";

export const foreverDruidProfile = {
    spec: "Restoration Druid Forever",
    name: "Restoration Druid Forever",
    scoreSet: scoreDruidSet,
    defaultStatProfile: { 
        // Our stats we want to run through the profile. 
        // You can change and play with these as much as you want.
        // All user-facing operations will set their own anyway like in Top Gear.
        healingpower: 715,
        crit: 24,
        intellect: 315,
        haste: 0,
        spirit: 250,
        mp5: 40,
        spellpower: 0,
        critMult: 1.5,
    },
    defaultStatWeights: {
        // Used in the trinket chart and for Quick Compare. Not used in Top Gear.
        healingpower: 1,
        intellect: 1,
        crit: 0.452,
        mastery: 0.2,
        versatility: 0.35,
        haste: 0.3,
        hps: 0.304, // 
    },
    specialQueries: {
        // Any special information we need to pull.
    },
    defaultTalents: "zhJPiKanLtUu8AAAtj", // ForeverDruidTalentData
}

export function scoreDruidSet(rawStats: Stats, settings: PlayerSettings = {}, tierList = [], reporting = false) {
    const fightLength = 5;
    const spellDB = JSON.parse(JSON.stringify(specSpellDB));
    const stats = JSON.parse(JSON.stringify(rawStats));

    //applyConsumables(stats);



    let initialState = {statBonuses: applyRaidBuffs(stats), talents: null, specSettings: {}};
    if (true) {
        // Insight
        initialState.statBonuses.spirit = ((1 + (initialState.statBonuses.spirit || 0)) * 1.2) - 1;
        
    }
    const reportingData: any = {};

    const damageBreakdown: Record<string, number> = {};
    const healingBreakdown: Record<string, number> = {};
    const castBreakdown: Record<string, number> = {};

    // Apply Talents
    let druidTalents = JSON.parse(JSON.stringify(druidRawTalents));

    const selectedTalents = importTalents(druidTalents, foreverDruidProfile.defaultTalents);
    applyForeverTalents("Restoration Druid Forever", spellDB, selectedTalents, initialState);


    // Apply Stats
    const state = { fightLength: 6, spec: "Restoration Druid Forever", statPercentages: convertStatPercentagesForever(stats, initialState.statBonuses, "Restoration Druid Forever"), settings: settings, talents: druidTalents};

    // Cast Profile
    // Maybe use manaOverride instead of freeCast
    let castProfile: CastProfile = [
        //{spell: "Tranquility", cpm: 0.3},
        {spell: "Wild Growth Rank 3", cpm: 2},
        {spell: "Regrowth Rank 9", cpm: 1 }, // We have two charges
    ]

    completeCastProfile(castProfile, spellDB, state.statPercentages);

    const manaPool = getManaPool(state.statPercentages, state.spec) + 2000;
    const rawSpiritRegen = getRawSpiritRegen(state.statPercentages, state.spec);
    const regen = rawSpiritRegen * 0.5 + state.statPercentages.mp5;
    const innervateRegen = ((rawSpiritRegen * 5) - rawSpiritRegen * 0.5) * (20 / 5)
    const consumableMana = (fightLength / 2) * 1800;

    const totalManaPool = manaPool + innervateRegen + consumableMana + regen * 12 * fightLength;

    console.log("Set Stats");
    console.log(JSON.stringify(state.statPercentages));

    // Filler casts
    const fillerBreakdown = {
        "Regrowth Rank 7": 0.35,
        "Regrowth Rank 9": 0.15,
        "Rejuvenation Rank 11": 0.3,
        "Rejuvenation Rank 9": 0.2
    }
    const fillerCost = Object.entries(fillerBreakdown).reduce((sum, [spell, pct]) => sum + spellDB[spell][0].cost * pct, 0);
    const fillerEntries = totalManaPool / fillerCost / fightLength;


    Object.keys(fillerBreakdown).forEach(spell => {
        const spellCPM = fillerBreakdown[spell] * fillerEntries || 0;
        if (!getSpellEntry(castProfile, spell)) {
            castProfile.push({ spell: spell, cpm: spellCPM});
        }
        else {
            getSpellEntry(castProfile, spell).cpm += spellCPM;
        }
    });

    //getSpellEntry(castProfile, "Regrowth Rank 9").cpm += (totalManaPool / fillerCost / fightLength);

    // Run Spells
    castProfile.forEach(spellProfile => {
        const fullSpell = spellDB[spellProfile.spell];
        const spellName = spellProfile.spell;
        

        fullSpell.forEach((slice: SpellData, index: number) => {
            let spellOutput = 0;
            const spellFlags = spellProfile.flags || {};

            if (slice.customScript) {
                // Custom script handling
                //spellOutput = runSpellScript(slice.customScript, state, slice);
            }
            else {
                // (spellName, fullSpell, statPercentages, spec, settings, flags = {})
                if ((spellProfile.customIndex === index) || spellProfile.customIndex === undefined) {
                    spellOutput = runForeverSpell(spellName, slice, state.statPercentages, state.spec, state.settings, spellFlags);
                }
            }


            const effectiveCPM = spellProfile.fillerSpell ? 0 : spellProfile.cpm!;


            const totalOutput = (spellOutput * effectiveCPM) * (spellProfile.mult ?? 1);

            if (totalOutput > 0) {
                const label = slice.specialLabel ? slice.specialLabel : (spellProfile.label || spellName);

                castBreakdown[label] = (castBreakdown[label] ?? 0) + (effectiveCPM);
                healingBreakdown[label] = (healingBreakdown[label] ?? 0) + (totalOutput);
            }

        })

    })

    
    const totalHealing = Object.values(healingBreakdown).reduce((sum: number, val: number) => sum + val, 0);
    const totalDamage = 0;

    const result = { damage: totalDamage / 60, healing: totalHealing / 60 + (stats.hps || 0) }

    if (reporting) {
        console.log(reportingData);
        result.spellBreakdowns = compileProfileReportingData(healingBreakdown, damageBreakdown, castProfile, spellDB, totalHealing, totalDamage)
    }


    return result //{ damage: 0 / 60, healing: totalHealing / 60 }

}