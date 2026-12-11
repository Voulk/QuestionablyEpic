import { bonus_IDs } from "../../../Retail/Engine/BonusIDs";
import { curveDB } from "../../../Retail/Engine/ItemCurves";
import { compileStats, checkDefaultSocket, calcStatsAtLevel, getItemProp, getItem, getItemAllocations, scoreItem, correctCasing, getValidWeaponTypes, getValidArmorTypes, getValidWeaponTypesBySpec, calcStatsAtLevelForever } from "../../Engine/ItemUtilities";
import Item from "../Item";
import Player from "General/Modules/Player/Player";
import { CONSTANTS } from "General/Engine/CONSTANTS";
import { getTitanDiscName } from "Retail/Engine/EffectFormulas/Generic/PatchEffectItems/TitanDiscBeltData"
import { contentTypes, PlayerChars, PlayerSettings } from "globalTypes";
import foreverBonusIDs from "Retail/Engine/ForeverBonusIDs.json";
import itemNameDescription from "Retail/Engine/ForeverItemNameDescription.json";

/**
 * This entire page is a bit of a disaster, owing mostly to how bizarrely some things are implemented in game. 
 * Make sure you add test cases for any items that are a bit strange or that use a new system.
 * 
 */

const statIDs: {[key: number]: string} = {
    5: "intellect",
    6: "spirit",
    32: "crit",
    41: "healingpower",
    42: "spellpower",
    43: "mp5",
};

function getPlayerServerName(lines: string[]) {
  let serverName = ""
  lines.forEach((line: string)  => {
    if (line.includes("server=")) {
      serverName = line.split("=")[1].replace("_", " ");
      serverName = serverName.toLowerCase()
        .split(' ')
        .map((s) => s.charAt(0).toUpperCase() + s.substring(1))
        .join(' ');
    }
  })
  return serverName;
}


function getPlayerServerRegion(lines: string[]) {
  let serverRegion = ""
  lines.forEach((line: string)  => {
    if (line.includes("region=")) {
        serverRegion = (line.split("=")[1] || "").toUpperCase();
    }
  })

  return serverRegion;
}

function getPlayerRace(lines: string[]) {
  let playerRace = ""
  lines.forEach((line: string)  => {
    if (line.includes("race=")) {
      playerRace = (line.split("=")[1].replace("_", " "));
      playerRace = playerRace.toLowerCase()
      .split(' ')
      .map((s) => s.charAt(0).toUpperCase() + s.substring(1))
      .join(' ');
    }
  })
  return playerRace;
}



export function runSimCForever(simCInput: string, player: Player, contentType: contentTypes, setErrorMessage: any, snackHandler: any,
                            closeDialog: () => void, clearSimCInput: (simcMessage: string) => void, playerSettings: PlayerSettings,
                            allPlayers: PlayerChars) {
  let lines = simCInput.split("\n");

  // Check that the SimC string is valid.
  if (checkSimCValid(lines.slice(0, 8), lines.length, player.getSpec(), setErrorMessage)) {
    player.clearActiveItems();

    /* Loop through our SimC string. 
        We're looking for the following:
        - The items ID which we'll cross reference with our ItemDB.
        - The items slot which is always found at the start of the line.
        - The items bonus ID's which we'll use to calculate it's item level, whether it has a socket and what tertiaries might be attached.
            - Bonus IDs can also identify a Timewalking item.

        We should take care that we never use the Name tags in the string.
    */

    const linkedItems = lines.indexOf("### Linked gear") !== -1 ? lines.indexOf("### Linked gear") : lines.length;
    const vaultItems = lines.indexOf("### Weekly Reward Choices") !== -1 ? lines.indexOf("### Weekly Reward Choices") : linkedItems;

    if (lines[0].includes("#") && !lines[0].includes("Warcraft Logs")) {
      const playerName = lines[0].split("-")[0].replace("#", "").trim();

      if (playerName) {
        player.charName = playerName;
        player.realm = getPlayerServerName(lines) || "";
        player.region = getPlayerServerRegion(lines) || "";
        //player.race = getPlayerRace(lines) || "";
      }
    }
    
    processAllLines(player, contentType, lines, linkedItems, vaultItems, playerSettings);

    player.savedPTRString = simCInput;

    allPlayers.updatePlayerChar(player);
    allPlayers.saveAllChar();

    snackHandler();
    closeDialog();
    clearSimCInput("");
  }
}

export function processAllLines(player: Player, contentType: contentTypes, lines: string[], linkedItems: number, vaultItems: number, playerSettings: PlayerSettings) {
  for (var i = 8; i < lines.length; i++) {
    let line = lines[i];
    let type = i > vaultItems && i < linkedItems ? "Vault" : "Regular";
    // If our line doesn't include an item ID, skip it.
    if (line.includes("id=")) {
      if (line.includes("unknown")) {
        // There aren't currently any tokens in the game and haven't been since Nathria.
        // this code is left in in case we need to res it in future.
        //processToken(line, player, contentType, type);
      } else {
        try {
          const item = processItem(line, player, playerSettings);
          if (item) player.addActiveItem(item);
        }
        catch (e) {
          console.error("Error processing SimC line: " + line);
          console.error(e);
        }

      }
    }
  }

  // Filter low level items. This is honestly just for people who store 1000 items in their bags. 
  // Step 1: Find the highest level per slot
  const maxLevels = player.activeItems.reduce((acc, item) => {
    acc[item.slot] = Math.max(acc[item.slot] ?? 0, item.level);
    return acc;
  }, {});

  // Step 2: Filter items that are within 40 levels of that max
  /*player.activeItems = player.activeItems.filter(item => 
    (item.level >= maxLevels[item.slot] - 70 || item.slot === "Trinket" || item.slot === "Finger")
  );
*/

  player.updatePlayerStats();
  
}

// A simC string is valid if it fulfills the following conditions:
// - The class in the string matches the currently selected player character.
// - The level in the string is 60 (50 also available pre-release).
// - The version of the SimC addon is reasonably up to date. This is currently not active so automatically passes.
// - The string length is less than our specified maximum. This is a loose requirement that's mostly designed around preventing user error like copy pasting their string twice.
function checkSimCValid(simCHeader: string[], length: number, playerClass: string, setErrorMessage: (errorMessage: string) => void) {
  // console.log("Checking SimC Valid");
  let checks: {
    class: boolean;
    version: boolean;
    level: boolean;
    length: boolean;
    gameType: boolean;
  } = {
    class: false,
    version: true, // Note that version is not actually checked right now. There's generally just not a lot of need unless there are breaking addon changes.
    level: true,
    length: length < 1000, // This really only prevents abuse cases since 600 is a very long regular SimC string.
    gameType: true,
  };
  let errorMessage = "";

  for (var i = 0; i < simCHeader.length; i++) {
    let line = simCHeader[i];

    // Check that the player class matches. This is actually quite a common error since people swap characters but don't swap in QE Live.
    if (line !== "" && playerClass.toLowerCase().includes(line.split("=")[0].toLowerCase())) checks.class = true;
    else if (line.split("=")[0] === "level" && (line.split("=")[1] === "60")) checks.level = true;
    if (line.includes("QE Live Gear Importer")) checks.gameType = false;
  }

  if (!checks.class) errorMessage += "You're currently a " + playerClass + " but this SimC string is for a different spec.";
  if (!checks.level) errorMessage += "QE Live is designed for level 60 characters. ";
  if (!checks.length) errorMessage += "Your SimC string is a bit long. Make sure you haven't pasted it in twice!";
  if (!checks.gameType) errorMessage += "This is a Cataclysm string but you have a War Within character selected!";

  setErrorMessage(errorMessage);
  return checks.class && checks.version && checks.level && checks.length && checks.gameType;
}



export function processItem(line: string, player: Player, playerSettings: PlayerSettings) {
  // Split string.
  interface ProtoItem {
    id: number;
    slot: string;
    upgradeTrack: string;
    upgradeRank: number;
    level: number;
    uniqueTag: string;
    itemEquipped: boolean;
    sockets: number;
    quality: number;
    missiveStats: string[];
    effect?: ItemEffect | null;
    itemConversion?: number;
    redirectedBaseStats?: number;
  }

  let protoItem: ProtoItem = {
    id: -1,
    slot: "",
    upgradeTrack: "",
    upgradeRank: 0,
    level: 0,
    uniqueTag: "",
    itemEquipped: !line.includes("#"),
    quality: 0,
    missiveStats: [],
  }

  let infoArray = line.split(",");
  let itemBonusIDs: string[] = [];
  let itemBonusStats = {}; // Bonus_stats that don't naturally come on the item. Crafting and "of the X" items are the primary example.
  let gemID: string[] = []; // This is used to construct a gem string but doesn't affect any stats on the item.
  let gemString: string = ""; // Gem string. Just used for tooltips.
  let bonusIDS = "";
  let enchantID = 0;
  let itemSuffix = 0;
  let dropLevel = -1;
  let levelOverride = 0;
  let bonusIDData = [];

  let specialAllocations: {[key: string]: number} = {};
  
  // Build out our item information.
  // WoW bonus IDs are very messy, and so this is somewhat messy too but documentation is added to make things clearer where possible. 
  for (var j = 0; j < infoArray.length; j++) {
    let info = infoArray[j];

    if (j === 0) {
      // Do nothing.
    }
    else if (info.includes("bonus_id=") && !(info.includes("gem_bonus_id="))) {
      itemBonusIDs = info.split("=")[1].split("/");
      bonusIDS = itemBonusIDs.join(":");
    } 
    else if (info.includes("enchant_id=")) enchantID = parseInt(info.split("=")[1]);
    else if (info.includes("id=") && !(info.includes("gem_bonus_id="))) protoItem.id = parseInt(info.split("=")[1]);
    else if (info.includes("drop_level=")) dropLevel = parseInt(info.split("=")[1]);
    else if (info.includes("ilevel=") || info.includes("ilvl=")) levelOverride = parseInt(info.split("=")[1]);
  }

  // Grab the items base level from our item database.
  protoItem.slot = getItemProp(protoItem.id, "slot", "Forever");
  protoItem.level = getItemProp(protoItem.id, "itemLevel", "Forever");
  protoItem.quality = getItemProp(protoItem.id, "quality", "Forever");
  //console.log(itemID + ": " + itemSlot + ". Item Level:" + itemLevel + ". Bonus: " + itemBonusIDs);
  // Process our bonus ID's so that we can establish the items level and sockets / tertiaries.
  for (var k = 0; k < itemBonusIDs.length; k++) {
    let bonus_id = itemBonusIDs[k].toString();
    let idPayload = foreverBonusIDs[bonus_id];
    if (idPayload !== undefined) {

      idPayload.forEach(entry => {
        if (entry.Type === 5) { // Suffix
          itemSuffix = itemNameDescription[entry.Value_0.toString()]?.Description_lang || "";
        }
        else if (entry.Type === 2) { // Increases stat allocation
            const buffedStat = statIDs[entry.Value_0]
            specialAllocations[buffedStat] = entry.Value_1
        }
        else if (entry.Type === 3) { // Sets item quality

        }
      })
    }

  }

  
  const acceptableArmorTypes = getValidArmorTypes(player.spec);
  const acceptableWeaponTypes = getValidWeaponTypesBySpec(player.spec);
  const itemData = getItem(protoItem.id, "Forever")
  const isSuitable = (itemData.slot === "Back" ||
          (itemData.itemClass === 4 && acceptableArmorTypes.includes(itemData.itemSubClass)) ||
          itemData.slot === "Holdable" ||
          itemData.slot === "Offhand" ||
          (itemData.itemClass === 2 && acceptableWeaponTypes.includes(itemData.itemSubClass)))
  
  
  // Add the new item to our characters item collection.
  // Note that we're also verifying that the item is at least level 50 and that it exists in our item database.
  if (protoItem.level > 40 && protoItem.id !== 0 && getItem(protoItem.id, "Forever") !== "" && isSuitable) {



    let itemAllocations = getItemProp(protoItem.id, "stats", "Forever");
    itemAllocations = Object.keys(specialAllocations).length > 0 ? compileStats(itemAllocations, specialAllocations) : itemAllocations;

    let item = new Item(protoItem.id, "", protoItem.slot, 0, "", 0, protoItem.level, bonusIDS, "Forever", 0);
    // Make some further changes to our item based on where it's located and if it's equipped.

    item.isEquipped = protoItem.itemEquipped;

    item.active = protoItem.itemEquipped;


    if (itemSuffix) item.suffix = itemSuffix;
    item.stats = calcStatsAtLevelForever(item.level, protoItem.slot, itemAllocations, protoItem.quality);

    // Add stats to our item based on its item allocations.
    //item.stats = calcStatsAtLevelForever(item.level, protoItem.slot, itemAllocations, protoItem.rarity);

    // Special effects.
    item.effect = getItemProp(protoItem.id, "effect", "Forever");

    if (protoItem.uniqueTag !== "") item.uniqueEquip = [protoItem.uniqueTag];

    item.quality = protoItem.quality !== 0 ? protoItem.quality : (getItemProp(protoItem.id, "quality", "Forever") || 4);
    item.softScore = 0 //scoreItem(item, player, contentType, "Retail", playerSettings);
    return item;  
  } else {
    return null;
  }
}
