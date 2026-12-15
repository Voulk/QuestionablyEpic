import { processItem } from "./ForeverImportEngine";

import Player from "General/Modules/Player/Player";

const settings = {};

describe("Test Suffix Items", () => {
    const player = new Player("Voulk", "Restoration Druid Forever", 99, "NA", "Stonemaul", "Night Elf");

    test("Standard 730 Pre-Squish Tier Item", () => {
    const importLine = "back=,id=15681,bonus_id=12735"

    const item = processItem(importLine, player, settings)
    expect(item.stats.healingpower).toEqual(31)
    
    });

})