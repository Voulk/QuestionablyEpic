
import { getHaste, hasTalent } from "General/Modules/Player/ClassDefaults/Generic/RampBase"
import { applyRaidBuffs, applyTalents, completeCastProfile, convertStatPercentages, getSpellCritChance, getSpellThroughput, getTimeUsed, printHealingBreakdownWithCPM } from "../Generic/ProfileUtilities";
import { PALADINCONSTANTS } from "General/Modules/Player/ClassDefaults/HolyPaladin/HolyPaladinRamps";

import { printHealingBreakdown, getSpellEntry } from "General/Modules/Player/ClassDefaults/Generic/ProfileUtilities";
import { defaultTalents, paladinTalents } from "./HolyPaladinTalents";
import specSpellDB from "./HolyPaladinSpellDB.json";
import { runSpellScript } from "../Generic/SpellScripts";

export const holyPaladinProfile = {
    spec: "Holy Paladin",
    name: "Holy Paladin",
    scoreSet: scorePaladinSet,
    defaultStatProfile: { 
        // Our stats we want to run through the profile. 
        // You can change and play with these as much as you want.
        // All user-facing operations will set their own anyway like in Top Gear.
        intellect: 2000,
        haste: 550,
        crit: 550,
        mastery: 550,
        versatility: 550,
        stamina: 19000,
        critMult: 2,
    },
    defaultStatWeights: {
        // Used in the trinket chart and for Quick Compare. Not used in Top Gear.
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
}

// Calibration from 60 top Mythic raid kills (6 per boss, Herald of the Sun with Beacon of Virtue, Warcraft Logs, 7 Dec 2026).
// Herald of the Sun is 1992 of the top 2000 Mythic and Heroic healing parses; Beacon of Virtue 974 of the top 1000.
export const HPAL_CALIBRATION = {
    unexplainedHealingMult: 1.0,      // measured factor left after every modeled effect; 1.0 once mastery range counts the beacon
    masteryEffectiveness: 0.88,       // Lightbringer from positions in 8 logs, distance to the paladin or a beacon holder (Beacon of the
                                      // Lightbringer, 100% of top players): 7.5 yd median. Full within 10 yd, none at 40 yd (assumed shape).
    fightLength: 5.3,                 // minutes, median (3.9 to 10.1)
    judgmentEfficiency: 0.2,          // 2.3 Judgment casts a minute in the logs, not 90% of the cooldown
    spenderUsage: {"Eternal Flame": 0.83, "Light of Dawn": 0.17, "Word of Glory": 0}, // 12.5 and 2.5 casts a minute
    filler: {"Flash of Light": 1.0, "Holy Light": 0.0},  // 10 and 0.1 casts a minute
    virtueTransfer: 0.595,            // Beacon of Virtue effective healing / effective healing of beacon-eligible spells (median)
    saviorTransfer: 0.072,            // Beacon of the Savior (heal and absorb) / the same base (median)
    infusionChargesPerHolyShock: 0.64, // Infusion of Light charges used per Holy Shock cast: 0.71 in the logs, minus the 12.1 4pc Judgment share
    flashOnBeaconShare: 0.14,          // Flash of Light heals that land on a beaconed ally (Moment of Compassion)
    holyShockTargetMissingHealth: 0.30, // Holy Shock targets miss 30% health before the heal (mean of 60 logs); drives Reclamation
    // Talents with no QE code, measured: per minute = K * intellect * crit * versatility * healing mult (* mastery for heals).
    // About 13% of real healing. talent null: not in QE's talent list, K is the average over all 60 players.
    passive: [
        {spell: "Pillar of Lights", talent: "Pillars of Light", kind: "heal", K: 120.793},
        {spell: "Overflowing Light", talent: "Overflowing Light", kind: "absorb", K: 143.27849},
        {spell: "Glistening Radiance", talent: "Glistening Radiance", kind: "absorb", K: 65.93188},
        {spell: "Lightbearer", talent: "Lightbearer", kind: "heal", K: 29.07781},
        {spell: "Armory of Light", talent: "Armory of Light", kind: "absorb", K: 23.68205},
        {spell: "Saved by the Light", talent: "Saved by the Light", kind: "absorb", K: 30.25883},
        {spell: "Brought to Light", talent: null, kind: "heal", K: 26.72294},
        {spell: "Selfless Healer", talent: "Selfless Healer", kind: "heal", K: 25.60221}
    ] as {spell: string, talent: string | null, kind: string, K: number}[],
    overheal: {"Holy Shock": 0.363, "Eternal Flame": 0.281, "Word of Glory": 0.281, "Flash of Light": 0.396, "Holy Light": 0.314,
               "Light of Dawn": 0.425, "Dawnlight": 0.427, "Sun's Avatar": 0.375, "Sun Sear": 0.405} as Record<string, number>,
};

const getCPM = (profile, spellName: string) => {
    const filterSpell = profile.filter(spell => spell.spell === spellName)
    let cpm = 0;
    for (let i = 0; i < filterSpell.length; i++) cpm += filterSpell[i].cpm || 0;

    return cpm;
}

const getSpenderCPM = (castProfile : CastProfile) => {
    const noAutos = castProfile.filter(spell => !spell.autoSpell);
    return (getCPM(noAutos, "Eternal Flame") + getCPM(noAutos, "Light of Dawn") + getCPM(noAutos, "Word of Glory"))
}



const getBeaconHealing = (beacon: string, healingVal: number, spellName: string) => {
        let beaconHealing = 0;
        let beaconMult = 1;
        if (PALADINCONSTANTS.beaconAoEList.includes(spellName)) beaconMult = 0.5;
        else if (PALADINCONSTANTS.beaconExclusionList.includes(spellName)) beaconMult = 0;
    
        // Beacons
        if (beacon === "Beacon of Light") beaconHealing = healingVal * 0.15 * (1 - PALADINCONSTANTS.beaconOverhealing) * beaconMult;
        else if (beacon === "Beacon of Faith") beaconHealing = healingVal * 0.105 * 2 * (1 - PALADINCONSTANTS.beaconOverhealing) * beaconMult;
        else if (beacon === "Beacon of the Savior") beaconHealing = healingVal * HPAL_CALIBRATION.saviorTransfer * beaconMult; // measured, already net of overheal
        else if (beacon === "Beacon of Virtue") beaconHealing = healingVal * HPAL_CALIBRATION.virtueTransfer * beaconMult;
        //else if (state.beacon === "Beacon of Virtue") beaconHealing = (checkBuffActive(state.activeBuffs, "Beacon of Virtue") ? healingVal * 0.1 * 5 * (1 - PALADINCONSTANTS.beaconOverhealing) * beaconMult : 0);
        
        return beaconHealing;
}


// Paladin will spend 50% of its in-combat time casting Holy Shock or Judgment base casts.
// It has a total of 40 total GCDs to spend per minute. This amount scales with haste but some of our GCD choices do not.
export function scorePaladinSet(stats: Stats, playerData: any, settings: PlayerSettings = {}) {
    const spec = "Holy Paladin"; // We'll pass this to a few functions so it's easier to just define it.
    const fightLength = HPAL_CALIBRATION.fightLength;
    const spellDB = JSON.parse(JSON.stringify(specSpellDB));
    let initialState = {statBonuses: applyRaidBuffs(settings), talents: paladinTalents, heroTree: playerData.heroTree, settings: settings};
    const reportingData: any = {};

    const damageBreakdown: Record<string, number> = {};
    const healingBreakdown: Record<string, number> = {};
    const castBreakdown: Record<string, number> = {};
    const beaconChoice: string = "Beacon of Virtue";

    
    // Apply Talents
    const talents = initialState.talents;
    defaultTalents(initialState.talents, "default", playerData.heroTree, playerData.talentList);
    applyTalents(initialState, spellDB, initialState.statBonuses);

    if (playerData.tierSets.includes("Holy Paladin S1-2")) {
        spellDB["Holy Shock"][0].coeff *= 1.15;
    }


    // Measured overheal per spell (replaces the flat 20%).
    Object.entries(HPAL_CALIBRATION.overheal).forEach(([name, oh]) => {
        if (spellDB[name]) spellDB[name].forEach((slice: any) => { if ("expectedOverheal" in slice) slice.expectedOverheal = oh; });
    });

    // Apply Stats
    const state = { fightLength: fightLength, spec: spec, statPercentages: convertStatPercentages(stats, initialState.statBonuses, spec, 
                    HPAL_CALIBRATION.masteryEffectiveness), settings: settings, talents: paladinTalents};

    // Handle wings
    const wingsUptime = spellDB["Avenging Wrath"][0].buffDuration / spellDB["Avenging Wrath"][0].cooldownData!.cooldown;
    state.statPercentages.genericHealingMult *= HPAL_CALIBRATION.unexplainedHealingMult;
    state.statPercentages.genericHealingMult *= (1 + wingsUptime * 0.20) // Avenging Wrath 31884 effect #1: +20% (live 12.1.7)
    state.statPercentages.crit += (wingsUptime * 0.15)
    

    let castProfile: CastProfile = [
      //{spell: "Tranquility", cpm: 0.3},
        {spell: "Holy Shock", efficiency: 0.9, hastedCPM: true },
        {spell: "Judgment", efficiency: HPAL_CALIBRATION.judgmentEfficiency, hastedCPM: true  },
        {spell: "Divine Toll", efficiency: 0.95 },
        // Beacon of the Savior's absorb is inside HPAL_CALIBRATION.saviorTransfer (measured), so it is not added a second time here.
        {spell: "Avenging Wrath", efficiency: 1, autoSpell: true },

        {spell: "Eternal Flame", cpm: 0 }, // Filled later
        {spell: "Light of Dawn", cpm: 0 }, // Filled later

      
    ]

    const spenderUsage = {
        "Light of Dawn": HPAL_CALIBRATION.spenderUsage["Light of Dawn"],
        "Eternal Flame": HPAL_CALIBRATION.spenderUsage["Eternal Flame"],
        "Word of Glory": 0,
    };

    completeCastProfile(castProfile, spellDB, state.statPercentages);
    const spellCosts = Object.fromEntries(Object.keys(spellDB).map((s: string) => [s, spellDB[s][0].cost * 250000 / 100]));


    // Dawnlight
    if (playerData.heroTree === "Herald of the Sun") {
        const dawnlightCPM = getCPM(castProfile, "Divine Toll") * 2;
        castProfile.push({spell: "Dawnlight", cpm: dawnlightCPM, castTimeOverride: 0})

        // Suns Avatar
        // Every 0.5s it ticks on X allies.
        const sunsAvatarAlliesPerTick = 4;
        const sunsAvatarUptime = dawnlightCPM * 8; // TODO: use spell data.

        castProfile.push({spell: "Sun's Avatar", cpm: sunsAvatarAlliesPerTick * sunsAvatarUptime, autoSpell: true})
    }


    // Hand of Divinity
    if (hasTalent(talents, "Hand of Divinity")) {
        castProfile.push({spell: "Holy Light", cpm: getCPM(castProfile, "Avenging Wrath") * 2, manaOverride: 0.5, castTimeOverride: 1.5 })
    }


    // Second Sunrise - Holy Shock
    if (hasTalent(talents, "Second Sunrise")) {
        castProfile.push({spell: "Holy Shock", cpm: getCPM(castProfile, "Holy Shock"), mult: 0.15, autoSpell: true});
    }

    // Handle Divine Toll
    // Could potentially be re-organized.
    // "Divine Toll" is not in the talent list, so hasTalent was always false and its shocks never counted.
    // 100% of top players cast it (1.7 a minute; its shocks are 23% of Holy Shock healing in the logs).
    if (getCPM(castProfile, "Divine Toll") > 0) {
        castProfile.push({spell: "Holy Shock", cpm: getCPM(castProfile, "Divine Toll") * spellDB["Divine Toll"][0].targets, mult: 0.6, autoSpell: true, label: "Holy Shock (Divine Toll)" })
    }
    

    // Free Holy shocks from Glorious Dawn
    getSpellEntry(castProfile, "Holy Shock", 0).cpm *= 1.12;

    // Imbued Infusions
    // Issue: Does not fully account for Holy Shock itself giving more infusions, or Second Sunrise. 
    if (hasTalent(talents, "Imbued Infusions")) {
        const extraCasts = (getCPM(castProfile, "Holy Shock") * 0.1 * (hasTalent(talents, "Inflorescence of the Sunwell") ? 2 : 1)) / (spellDB["Holy Shock"][0].cooldownData!.cooldown / state.statPercentages.haste);
        getSpellEntry(castProfile, "Holy Shock", 0).cpm += extraCasts;
        getSpellEntry(castProfile, "Holy Shock", 1).cpm += extraCasts;
        reportingData.infusionCastsPerMinute = extraCasts;
    }


    // Infusions
    // Inflorescence of the Sunwell doubles the procs. The doubled value was reported but not scored. Logs: 5.0 procs a minute.
    // Measured: top players use 9.5 charges a minute and 95% of their Flash of Light casts are infused (Inflorescence gives 2 charges a proc).
    const infusionsPerMinute = getSpellEntry(castProfile, "Holy Shock", 0).cpm * HPAL_CALIBRATION.infusionChargesPerHolyShock
        * (hasTalent(talents, "Inflorescence of the Sunwell") ? 1 : 0.5)
        + (playerData.tierSets.includes("Holy Paladin S2-4") ? getCPM(castProfile, "Judgment") * 0.2 * 2 : 0); // 12.1 4pc: Judgment 20% chance, 2 charges
    reportingData.infusionsPerMinute = infusionsPerMinute;
    // Infusion of Light: Flash of Light +200% (54149 #1); 12.1 2pc adds +100% (1296656)
    // Divine Revelations: infused Flash of Light +20%.
    const infusedMult = (playerData.tierSets.includes("Holy Paladin S2-2") ? 4 : 3) * (hasTalent(talents, "Divine Revelations") ? 1.2 : 1);
    castProfile.push({spell: "Flash of Light", cpm: infusionsPerMinute, mult: infusedMult, label: "Flash of Light (Infusion)", castTimeOverride: 0})


    // == Holy Power Spenders ==
    const holyPowerPerMinute = getSpellEntry(castProfile, "Holy Shock", 0).cpm + getCPM(castProfile, "Divine Toll") * 5 + 
                                    getCPM(castProfile, "Flash of Light")+ getCPM(castProfile, "Holy Light")  + getCPM(castProfile, "Judgment");
    const averageSpenderCPM = holyPowerPerMinute / 3;
    
    // Handle Empyrean Legacy
    // Judgment crits per minute + 10% spenders if Awakening is talented
    // Consider Lightsmith too.
    if (hasTalent(talents, "Empyrean Legacy")) {
        let judgmentCritsPerMin = getSpellCritChance(spellDB["Judgment"][0], state.statPercentages) * getCPM(castProfile, "Judgment");

        if (hasTalent(talents, "Awakening")) {
            judgmentCritsPerMin += (averageSpenderCPM * 0.1) + getCPM(castProfile, "Avenging Wrath");
        }

        //castProfile.push({spell: "Eternal Flame", cpm: judgmentCritsPerMin, autoSpell: true, label: "Eternal Flame (Empyrean Legacy)" })
        reportingData.empyreanLegacyProcsPerMinute = judgmentCritsPerMin;
    }
    
    getSpellEntry(castProfile, "Eternal Flame").cpm = averageSpenderCPM * spenderUsage["Eternal Flame"];
    getSpellEntry(castProfile, "Light of Dawn").cpm = averageSpenderCPM * spenderUsage["Light of Dawn"];


    // Divine Purpose
    if (hasTalent(talents, "Divine Purpose")) {
        // 15% chance on spender to get +1 free spender at +15% strength.
        // If we are Herald we also get one of these whenever we press divine toll.
        let dpPerMin = getSpenderCPM(castProfile) * 0.1725;
        if (hasTalent(talents, "Aurora")) dpPerMin += getCPM(castProfile, "Divine Toll"); 
        reportingData.divinePurposeProcsPerMinute = dpPerMin;

        // Free spenders follow the measured spender split, like paid ones.
        castProfile.push({spell: "Light of Dawn", cpm: dpPerMin * HPAL_CALIBRATION.spenderUsage["Light of Dawn"], mult: 1.15, label: `Light of Dawn (Divine Purpose)`})
        castProfile.push({spell: "Eternal Flame", cpm: dpPerMin * HPAL_CALIBRATION.spenderUsage["Eternal Flame"], mult: 1.15, label: `Eternal Flame (Divine Purpose)`})

    }

    if (hasTalent(talents, "Second Sunrise")) {
        castProfile.push({spell: "Light of Dawn", cpm: getCPM(castProfile, "Light of Dawn"), mult: 0.15, autoSpell: true});
    }

    reportingData.holyPowerPerMinute = holyPowerPerMinute;


    // Sunsear
    if (hasTalent(talents, "Sun Sear")) {
        const holyShockCritChance =  getSpellCritChance(spellDB["Holy Shock"][0], state.statPercentages);
        const lightOfDawnCritChance = getSpellCritChance(spellDB["Light of Dawn"][0], state.statPercentages);
        
        castProfile.push({spell: "Sun Sear",
                            cpm: getCPM(castProfile, "Holy Shock") * holyShockCritChance +
                                 getCPM(castProfile, "Light of Dawn") * lightOfDawnCritChance * spellDB["Light of Dawn"][0].targets,
                                 autoSpell: true
        })

    }

    reportingData.hastePerc = state.statPercentages.haste
    reportingData.statBon = initialState.statBonuses

    // Fillers
    const manaPool = 250000;
    const regen = manaPool * 0.04 * 12;

    const manaAvailable = manaPool / fightLength + regen;
    reportingData.manaAvailable = manaAvailable;

    const baselineCostPerMinute = castProfile.reduce((acc, spell) => acc + (spell.autoSpell ? 0 : (spellCosts[spell.spell] * spell.cpm! * (spell.manaOverride || 1))), 0);
    reportingData.baselineCostPerMinute = baselineCostPerMinute;

    /*castProfile.forEach(spellEntry => {
        console.log(`${spellEntry.spell}: CPM ${spellEntry.cpm}, Cost per cast: ${spellCosts[spellEntry.spell] * (spellEntry.manaOverride || 1)}
        Total Cost per minute: ${spellEntry.autoSpell? 0 : spellCosts[spellEntry.spell] * spellEntry.cpm! * (spellEntry.manaOverride || 1)}
        at a discount of ${((1 - (spellEntry.manaOverride || 1)) * 100)}%`);
    })*/

    const fillerMana = manaAvailable - baselineCostPerMinute;
    reportingData.fillerManaPerMinute = fillerMana;

    // Calculate Time Available
    const timeAvailable = 60 - getTimeUsed(castProfile, spellDB, state.statPercentages.haste);
    reportingData.timeAvailable = timeAvailable;

    // Filler bundle is a 4 : 1 split of HL : FoL, with the associated HoPo spend.
    // We will lose some slight efficiency from the lack of LoD tie-ins. 
    // Filler bundle: Flash of Light and Holy Light in the measured split, plus the Holy Power spender every third cast.
    const fl = HPAL_CALIBRATION.filler["Flash of Light"], hl = HPAL_CALIBRATION.filler["Holy Light"];
    const su = HPAL_CALIBRATION.spenderUsage;
    const fillerCost = spellCosts["Flash of Light"] * fl + spellCosts["Holy Light"] * hl + (spellCosts["Light of Dawn"] * su["Light of Dawn"] + spellCosts["Eternal Flame"] * su["Eternal Flame"]) / 3;
    const fillerTime = ((spellDB["Flash of Light"][0].castTime) * fl + (spellDB["Holy Light"][0].castTime) * hl + 1.5 / 3) / state.statPercentages.haste;
    const fillerCPMMana = fillerMana / fillerCost;
    const fillerCPMTime = timeAvailable / fillerTime;
    const fillerCPM = Math.min(fillerCPMMana, fillerCPMTime); //
    reportingData.fillerCPMMana = fillerCPMMana;
    reportingData.fillerCPMTime = fillerCPMTime;

    castProfile.push({spell: "Holy Light", cpm: fillerCPM * hl })
    castProfile.push({spell: "Flash of Light", cpm: fillerCPM * fl })
    castProfile.push({spell: "Light of Dawn", cpm: fillerCPM / 3 * su["Light of Dawn"] })
    castProfile.push({spell: "Eternal Flame", cpm: fillerCPM / 3 * su["Eternal Flame"] })



    // Run healing
    castProfile.forEach(spellProfile => {
        const fullSpell = spellDB[spellProfile.spell];
        const spellName = spellProfile.spell;
        const spellFlags = spellProfile.flags || {};

        fullSpell.forEach((slice: SpellData) => {
            let spellOutput = 0;

            if (slice.customScript) {
                spellOutput = runSpellScript(slice.customScript, state, slice);
            }
            else if (slice.spellType === "heal" || (slice.spellType === "buff" && slice.buffType === "heal")) {
                spellOutput = getSpellThroughput(slice, state.statPercentages, state.spec, state.settings, spellFlags)
            }


            const effectiveCPM = spellProfile.fillerSpell ? 0 : spellProfile.cpm!;

            const totalOutput = (spellOutput * effectiveCPM * (spellProfile.mult || 1));
            if (totalOutput > 0) {
                const label = spellProfile.label || spellName;

                castBreakdown[label] = (castBreakdown[label] ?? 0) + (effectiveCPM);
                healingBreakdown[label] = (healingBreakdown[label] ?? 0) + (totalOutput);


                // Handle Beacons including any bonus multipliers.
                const beaconOutput = totalOutput * (playerData.tierSets.includes("Holy Paladin S1-4") && spellName === "Holy Shock" ? 1.2 : 1);
                const beaconHealing = getBeaconHealing(beaconChoice, beaconOutput, spellName);
                healingBreakdown["Beacon of Light"] = (healingBreakdown["Beacon of Light"] ?? 0) + (beaconHealing);

                const saviorHealing = getBeaconHealing("Beacon of the Savior", beaconOutput, spellName);
                healingBreakdown["Beacon of the Savior"] = (healingBreakdown["Beacon of the Savior"] ?? 0) + (saviorHealing);
            }

        })

    })
    // Measured passive talents (see HPAL_CALIBRATION.passive).
    const sp: any = state.statPercentages;
    HPAL_CALIBRATION.passive.forEach(p => {
        if (p.talent && !hasTalent(talents, p.talent)) return;
        const m = sp.intellect * sp.crit * sp.versatility * sp.genericHealingMult * (p.kind === "heal" ? (1 + sp.mastery) : 1);
        healingBreakdown[p.spell] = (healingBreakdown[p.spell] ?? 0) + p.K * m;
    });

    const totalHealing = Object.values(healingBreakdown).reduce((sum: number, val: number) => sum + val, 0);
    //printHealingBreakdown(healingBreakdown, totalHealing);

    //console.log(reportingData)
    //printHealingBreakdownWithCPM(healingBreakdown, totalHealing, castProfile);

    return { damage: 0 / 60, healing: totalHealing / 60, healingBreakdown, castBreakdown, statPercentages: state.statPercentages }
}