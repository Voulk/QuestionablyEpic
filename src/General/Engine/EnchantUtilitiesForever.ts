// TODO

import { Stats } from "globalTypes";
import { getSetting } from "Retail/Engine/EffectFormulas/EffectUtilities";
import { STATCONVERSIONFOREVER } from "./STAT";


export const applyConsumables = (stats: Stats, playerSettings: any) => {
    const consumables = [];
    const consumeSetting = getSetting(playerSettings, "includeConsumablesForever");

    if (consumeSetting !== "None") {
        // Lesser Mana Oil
        consumables.push("Lesser Mana Oil")
        stats.mp5 = (stats.mp5 ?? 0) + 10;
        stats.healingpower = (stats.healingpower ?? 0) + 24

        // Food
        consumables.push("..")
        stats.spirit = (stats.spirit ?? 0) + 20;
    }



    if (consumeSetting === "Full") {
        // Elixirs
        // Mageblood Elixir
        consumables.push("Mageblood Elixir");
        stats.mp5 = (stats.mp5 ?? 0) + 20;

        consumables.push("Greater Cleric's Elixir");
        stats.healingpower = (stats.healingpower ?? 0) + 40;

        consumables.push("Elixir of Sages");
        stats.crit = (stats.crit ?? 0) + STATCONVERSIONFOREVER.CRIT * 2;
    }


    return consumables;
    
}