import { getTrinketValue, getTrinketParam } from "Retail/Engine/EffectFormulas/Generic/Trinkets/TrinketEffectFormulas"
import { getCritPercentage, getManaRegen, getAdditionalManaEffects, getMastery, getEnemyArmor } from "General/Modules/Player/ClassDefaults/Generic/ClassicBase";
import { getHaste } from "General/Modules/Player/ClassDefaults/Generic/RampBase";
import { STATCONVERSIONFOREVER } from "General/Engine/STAT"
import { getSetting } from "Retail/Engine/EffectFormulas/EffectUtilities";
import { applyForeverDruidTalents } from "General/Modules/Player/ClassDefaults/Forever/Druid/ForeverDruidTalentFunctions";



// Returns the players current haste percentage. 
export const getHasteClassic = (stats, hasteBuff = 1.05) => {
    return (1 + stats.haste / 425 / 100) * hasteBuff;
}

export const applyConsumables = (stats) => {
    // Lesser Mana Oil
    stats.mp5 += 10;
    stats.healingpower += 24

    // Food
    stats.spirit += 20;

    
}

export const applyRaidBuffs = (stats) => {
    const statBonuses = {};
    // Arcane Int
    stats.intellect += 31;


    // Mark of the Wild
    stats.intellect += 16;
    stats.spirit += 16;

    // Wisdom
    stats.mp5 += 40

    // Divine Spirit
    stats.spirit += 40

    // Crit Aura
    stats.crit += STATCONVERSIONFOREVER.CRIT * 3;

    // Kings
    statBonuses.spirit = 0.1
    statBonuses.intellect = 0.1
    

    return statBonuses;
}

export const applyForeverTalents = (spec, spellDB, talentTree, state) => {
    if (spec === "Restoration Druid Forever") {
        applyForeverDruidTalents(spellDB, talentTree, state);
    }
}

export const hasTier = (playerData, tier) => {
    return playerData.tier.includes(tier);
}

export const splitSpellCPM = (castProfile, spellName, splitPerc) => {
    // Split a spell's CPM into two entries.
    const originalEntry = getSpellEntry(castProfile, spellName);
    const clone = JSON.parse(JSON.stringify(originalEntry));

    clone.cpm = originalEntry.cpm * (1 - splitPerc);
    originalEntry.cpm = originalEntry.cpm * splitPerc;
    
    castProfile.push(clone);
}

export const getManaPool = (stats, spec) => {
    return stats.intellect * 15
}

// Converts Spirit to MP5
export const getRawSpiritRegen = (stats, spec) => {
    return stats.spirit * 0.64 + 40;
}

export const convertStatPercentagesForever = (statProfile, statBonuses, race = "") => {
    const isTwoHander = statProfile.isTwoHanded ?? false;
    const stats = {
        spellpower: (statProfile.spellpower || 0) + (statBonuses.spellpower || 0), // The first 10 intellect points don't convert to spellpower.
        healingpower: (statProfile.healingpower || 0) + (statBonuses.healingpower || 0),
        crit: 1 + (statProfile.crit / 14 / 100 || 0) + (statProfile.intellect / 59 / 100),// + getCritPercentage(statProfile, spec),
        haste: 1, //getHasteClassic({statProfile, haste: statProfile.haste}, hasteBuff),
        intellect: statProfile.intellect * (1 + (statBonuses.intellect || 0)),
        spirit: statProfile.spirit * (1 + (statBonuses.spirit || 0)),
        mp5: statProfile.mp5,
        weaponDamage: 0,//statProfile.averageDamage / statProfile.weaponSwingSpeed * (isTwoHander ? 0.5 : (0.898882 * 0.75)),
        weaponDamageMelee: 0,// statProfile.averageDamage / statProfile.weaponSwingSpeed * (isTwoHander ? 1 : 1),
        weaponSwingSpeed: 0,// statProfile.weaponSwingSpeed,
        attackpower: 0,//(statProfile.intellect + statProfile.spellpower - 10) * 2,
        armorReduction: 0.7,

        critMultDPS: 1.5 + (statBonuses.critMult || 0), //statProfile.critMultDPS,
        critMultHPS: 1.5 + (statBonuses.critMultHPS || 0), //statProfile.critMultHPS + 1, // Yes it works differently to DPS crits. 
        genericHealingMult: 1 + (statBonuses.genericHealingMult || 0),
        genericDamageMult: 1 + (statBonuses.genericDamageMult || 0)
    }

    getClassicRaceBonuses(stats, race);
    return stats;
}

const getClassicRaceBonuses = (statPerc, race) => {
    if (race === "Pandaren") {
        // Handled before raid buffs.
    }
    else if (race === "Worgen") {
        statPerc.crit += 0.01; // 1% crit
    }
    else if (race === "Orc") {
        // We probably rework this eventually to be 
        statPerc.spellpower += (282 * 1.1);
        statPerc.attackpower += (282 * 1.1 * 2);
    }
    else if (race === "Human") {
        statPerc.spirit *= 1.03; // 3% spirit
    }
}

export const runProfileSpellForever = (spellName, fullSpell, statPercentages, spec, settings, flags = {}) => {
    const throughput = {damage: 0, healing: 0};

    fullSpell.forEach(spell => {
        if (spell.spellType === "heal" || spell.buffType === "heal") {
            throughput.healing += runForeverSpell(spellName, spell, statPercentages, spec, settings, flags = {});
        }
        else if (spell.spellType === "damage" || spell.buffType === "damage") {

            throughput.damage += runForeverSpell(spellName, spell, statPercentages, spec, settings, flags = {});

        }
    })

    return throughput;
}

// Classic
export const runForeverSpell = (spellName, spell, statPercentages, spec, settings, flags = {}) => {
    let targetCount = 1;
    // (getSetting(settings, "classicMetaGem") === "Burning Primal Diamond")

    let spellCritBonus = (spell.statMods && spell.statMods.crit) ? spell.statMods.crit : 0; 
    let adjCritChance = ((spell.secondaries && spell.secondaries.includes("crit")) ? (statPercentages.crit + spellCritBonus) : 1)-1; 
    const isDamageSpell = spell.type === "damage" || spell.buffType === "damage";
    const critSize = isDamageSpell ? statPercentages.critMultDPS : statPercentages.critMultHPS; 
    if (spec.includes("Discipline Priest")) adjCritChance = 0; // We'll handle Disc crits separately since they are a nightmare.
    const critMult = ((1-adjCritChance) + adjCritChance * critSize)

    const genericMult = isDamageSpell ? (statPercentages.genericDamageMult || 1) : (statPercentages.genericHealingMult || 1);

    //const additiveScaling = (spell.additiveScaling || 0) + 1
    
     
    let spellOutput = 0;
    if (spellName === "Melee") {
        // Melee attacks are a bit special and don't share penalties with our special melee-based spells. 
        spellOutput = (statPercentages.weaponDamageMelee + statPercentages.attackpower / 14 * statPercentages.weaponSwingSpeed)
                        * critMult * genericMult * targetCount;
    }
    else if (spell.weaponScaling) {
        // Some monk spells scale with weapon damage instead of regular spell power. We hate these.
        
        spellOutput = (statPercentages.weaponDamage + statPercentages.attackpower / 14) * spell.weaponScaling
                        * critMult * genericMult * targetCount;
    }
    else if (isDamageSpell) {
        spellOutput = (spell.flat + spell.coeff * statPercentages.spellpower) *
                        critMult * genericMult * targetCount;
    }
    else if (spell.specialLabel && spell.specialLabel === "Bloom") {
        spellOutput = statPercentages.spirit * critMult * genericMult * targetCount;
        
    }
    else {
        // Most other spells follow a uniform formula.
        spellOutput = (spell.flat + spell.coeff * statPercentages.healingpower) * // Spell "base" healing
                            critMult * // Multiply by secondary stats & any generic multipliers. 
                            genericMult *
                            targetCount
    }

    if (spell.type === "heal" || spell.buffType === "heal") {
        spellOutput *= (1 - spell.expectedOverheal)
        targetCount = spell.targets ? spell.targets : 1;
    }
    else if (spell.type === "damage" || spell.buffType === "damage") {
        if (spell.damageType === "physical") spellOutput *= getEnemyArmor(statPercentages.armorReduction);
        
        targetCount = settings.enemyTargets ? Math.min(settings.enemyTargets, (spell.maxTargets || 1)) : (spell.targets ? spell.targets : 1);
    }

    
    spellOutput *= targetCount;

    // Handle HoT
    if (spell.spellType === "buff" && (spell.buffType === "damage" || spell.buffType === "heal")) {
      //const haste = ('hasteScaling' in spell.tickData && spell.tickData.hasteScaling === false) ? 1 : (statPercentages.haste);
      let tickCount = Math.round(spell.buffDuration / spell.tickData.tickRate);

      if (spell.tickData.tickOnCast) tickCount += 1;
      if (flags["RampingHoTEffect"]) spellOutput = spellOutput * (1 + flags["RampingHoTEffect"] / 2 * (tickCount + 1));
      
      // Take care of any HoTs that don't have obvious breakpoints.
      // Examples include Lifebloom where you're always keeping 3 stacks active, or Efflorescence which is so long that breakpoints are irrelevant.
      if (spell.tickData.rolling) spellOutput = spellOutput * (spell.buffDuration / spell.tickData.tickRate);
      else spellOutput = spellOutput * tickCount;
    }

    return spellOutput;
}