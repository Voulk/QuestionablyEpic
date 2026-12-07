// Lightsmith Holy Paladin: a calibrated cast model.
// Top players play Lightsmith in Mythic+ (760 of 760 top runs with visible talents) and when they play for damage in raids
// (997 of the top 1000 Heroic damage parses, 80 of the Mythic top 10s). Herald of the Sun is the raid healing build.
//
// Each spell group g gives output per minute = K_g * intellect * crit factor * versatility * (mastery factor, heals) * (haste, if hasted).
// K_g comes from the logs (LightsmithCalibration.json). It holds casts per minute, the spell coefficient, talents and overheal together,
// so a stat change moves the score the way it moves these players' output. Leave-one-out check: M+ healing 0.98 of real (0.88-1.13),
// raid damage 0.95 (0.78-1.31). Items (trinkets, potions, runes) are left to QE's item code.
import { STATCONVERSION } from "General/Engine/STAT";
import calibration from "./LightsmithCalibration.json";

type Mode = "Dungeon" | "RaidDamage";

export const lightsmithStatFactors = (stats: any) => {
    const crit = 0.05 + (stats.crit || 0) / STATCONVERSION.CRIT / 100 + 0.04;
    return {
        int: (stats.intellect || 0) * 1.03,
        crit: 1 + crit,
        vers: 1 + (stats.versatility || 0) / STATCONVERSION.VERSATILITY / 100 + 0.03,
        mast: 1 + ((stats.mastery || 0) / STATCONVERSION.MASTERY / 100 + 0.08 + 0.02) * STATCONVERSION.MASTERYMULT["Holy Paladin"] * 0.91, // measured in 8 M+ logs: Lightsmith fights in melee, targets 8 yd away
        haste: 1 + (stats.haste || 0) / STATCONVERSION.HASTE / 100,
    };
};

export function scoreLightsmithSet(stats: any, playerData: any, settings: any = {}, contentType: string = "Dungeon") {
    const mode: Mode = (playerData && playerData.lightsmithMode) || (contentType === "Raid" ? "RaidDamage" : "Dungeon");
    const f = lightsmithStatFactors(stats);
    const healingBreakdown: Record<string, number> = {};
    const damageBreakdown: Record<string, number> = {};
    (calibration as any).modes[mode].groups.forEach((g: any) => {
        let m = f.int * f.crit * f.vers;
        if (g.kind === "heal") m *= f.mast; // shields and beacon copies ("absorb") get no Lightbringer bonus
        if (g.hasted) m *= f.haste;
        const perMinute = g.K * m;
        if (g.kind === "heal" || g.kind === "absorb") healingBreakdown[g.spell] = (healingBreakdown[g.spell] || 0) + perMinute;
        else damageBreakdown[g.spell] = (damageBreakdown[g.spell] || 0) + perMinute;
    });
    const healing = Object.values(healingBreakdown).reduce((a, b) => a + b, 0) / 60;
    const damage = Object.values(damageBreakdown).reduce((a, b) => a + b, 0) / 60;
    // Raid damage play is scored on damage. In M+ Lightsmith plays for damage as well as healing (top runs carry 329 mastery against
    // about 1000 of each other stat), so Dungeon is scored on both, at QE's dungeon rate (CONSTANTS.dpsValue). Top Gear reads scoreBy.
    return { healing, damage, scoreBy: mode === "RaidDamage" ? "damage" : "healing+damage", healingBreakdown, damageBreakdown };
}
