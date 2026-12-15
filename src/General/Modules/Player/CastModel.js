import { createModifiersFromModifierFlags } from "typescript";
import SPEC from "../../Engine/SPECS";
import { druidDefaultSpecialQueries, druidDefaultSpellData, druidDefaultStatWeights } from "./ClassDefaults/RestoDruid/DruidHealingFocus";
import { druidBalancedSpecialQueries, druidBalancedSpellData, druidBalancedStatWeights } from "./ClassDefaults/RestoDruid/DruidBalancedFocus";

import { paladinACSpecialQueries, paladinACSpellData, paladinACStatWeights } from "./ClassDefaults/HolyPaladin/Archive/PaladinAvengingCrusader";
import { paladinDefaultSpecialQueries, paladinDefaultSpellData, paladinDefaultStatWeights } from "./ClassDefaults/HolyPaladin/HolyPaladinDefaults";

import { shamanDefaultSpecialQueries, shamanDefaultSpellData, shamanDefaultStatWeights } from "./ClassDefaults/RestoShaman/RestoShamanDefaults";
import { holyPriestDefaultSpecialQueries, holyPriestDefaultSpellData, holyPriestDefaultStatWeights } from "./ClassDefaults/HolyPriest/HolyPriestDefaults";
import { chronoDefaultSpecialQueries, chronoDefaultSpellData, chronoDefaultStatWeights } from "./ClassDefaults/PreservationEvoker/ChronowardenEvokerDefaults";
import { evokerDefaultSpecialQueries, evokerDefaultSpellData, evokerDefaultStatWeights, runFlameshaperCastModel } from "./ClassDefaults/PreservationEvoker/FlameshaperEvokerDefaults";
import { discPriestDefaultSpecialQueries, discPriestDefaultSpellData, discPriestDefaultStatWeights } from "./ClassDefaults/DisciplinePriest/DiscPriestVoidweaver";
import { discPriestOracleSpecialQueries, discPriestOracleStatWeights, runOracleCastModel, modelOracleOnUseTrinket } from "./ClassDefaults/DisciplinePriest/DiscPriestOracle";
import { restoShamanProfile, scoreShamanSet } from "./ClassDefaults/RestoShaman/RestoShamanProfile";
import { scoreEvokerSet } from "./ClassDefaults/PreservationEvoker/PreservationEvokerProfile";
import { scoreDruidSet } from "./ClassDefaults/RestoDruid/RestoDruidProfile";
import { monkModels } from "./ClassDefaults/MistweaverMonk/MonkModels";

import { holyPriestDefaults } from "General/Modules/Player/ClassDefaults/Classic/Priest/HolyPriestClassic"
import { discPriestDefaults } from "General/Modules/Player/ClassDefaults/Classic/Priest/DisciplinePriestClassic"
import { holyPaladinDefaults } from "General/Modules/Player/ClassDefaults/Classic/Paladin/HolyPaladinClassic"
import { restoDruidDefaults } from "General/Modules/Player/ClassDefaults/Classic/Druid/RestoDruidClassic"
import { mistweaverMonkDefaults } from "./ClassDefaults/Classic/Monk/MistweaverMonkClassic";
import { restoShamanDefaults } from "./ClassDefaults/Classic/Shaman/RestoShamanClassic";
import { foreverDruidProfile } from "./ClassDefaults/Forever/Druid/ForeverDruidProfile";



import { getRampData, genStatWeights } from "General/Modules/Player/ClassDefaults/DisciplinePriest/DiscPriestUtilities";


class CastModel {
  constructor(spec, contentType, modelID, arrID) {
    this.contentType = contentType;
    this.arrayID = arrID;
    this.modelType = {"Raid": "", "Dungeon": ""};
    this.setDefaults(spec, contentType, modelID);
    
  }

  spellList = {};
  specialQueries = {};
  fightInfo = {};
  contentType = "";
  reportID = "";
  bossName = "";
  statWeights = {};
  modelName = "";
  arrayID = 0;
  baseStatWeights = {}
  modelType = {"Raid": "Default", "Dungeon": "Default"};
  runCastModel = null;
  talents = []; // A list of enabled talents

  setSpellList = (spellListing) => {
    this.spellList = spellListing;
  };

  setFightInfo = (info) => {
    this.fightInfo = info;
  };

  getSpellData = (spellName, tag) => {
    if (spellName in this.spellList && tag in this.spellList[spellName]) {
      return this.spellList[spellName][tag];
    } else {
      return 0;
    }
  };

  getFightInfo = (tag) => {
    if (tag in this.fightInfo) {
      return this.fightInfo[tag];
    } else {
      return 0;
    }
  };

  getSpecialQuery = (tag, CDFlag = "") => {
    if (CDFlag === "cooldownMult" && "cooldownMult" in this.specialQueries) return this.specialQueries["cooldownMult"][tag];
    else if (CDFlag === "rampID" && "rampData" in this.specialQueries) return this.specialQueries["rampData"][tag];
    else if (tag in this.specialQueries) return this.specialQueries[tag];
    else return 0;
  };

  setDefaults = (spec, contentType, modelID) => {
    this.fightInfo = {
      hps: 350000,
      rawhps: 155000,
      dps: 2000,
      fightLength: 400,
      reportID: "Default",
      bossName: "Default",
    };

    let spellList = {};
    let specialQueries = {};
    if (spec === SPEC.RESTODRUID) {
      if (modelID === "Healing Focused") {
        this.modelName = "Healing Focused";
        this.modelType["Raid"] = "Default"; 
        this.modelType["Dungeon"] = "Default";
        this.heroTree = "Wildstalker"
        this.runCastModel = scoreDruidSet;
        spellList = druidDefaultSpellData(contentType);
        specialQueries = druidDefaultSpecialQueries(contentType);
        this.baseStatWeights = druidDefaultStatWeights(contentType);
        this.fightInfo.dps = (contentType === "Raid" ? 30000 : 90000);
      }
      /*else if (modelID === "Balanced") {
        this.modelName = "Balanced";
        spellList = druidBalancedSpellData(contentType);
        specialQueries = druidBalancedSpecialQueries(contentType);
        this.baseStatWeights = druidBalancedStatWeights(contentType);
        this.fightInfo.dps = (contentType === "Raid" ? 7000 : 180000);

      }*/

    } else if (spec === SPEC.HOLYPALADIN) {
      if (modelID === "Herald of the Sun") {
        this.modelName = "Herald of the Sun";
        this.modelType["Raid"] = "Default"; 
        this.modelType["Dungeon"] = "Default";
        spellList = paladinDefaultSpellData(contentType);
        specialQueries = paladinDefaultSpecialQueries(contentType);
        this.baseStatWeights = paladinDefaultStatWeights("Raid");
      }
      else if (modelID === "Lightsmith") {
        //this.modelName = "Lightsmith";
        //spellList = paladinACSpellData(contentType);
        //specialQueries = paladinACSpecialQueries(contentType);
        //this.baseStatWeights = paladinACStatWeights("Raid");
        //this.fightInfo.dps = 15000;
      }
      else if (modelID === "Default") { // Dungeon
        this.modelName = "Default";
        this.modelType["Raid"] = "Default"; 
        this.modelType["Dungeon"] = "Default";
        spellList = paladinDefaultSpellData(contentType);
        specialQueries = paladinDefaultSpecialQueries(contentType);
        this.baseStatWeights = paladinDefaultStatWeights(contentType);
      }
    } else if (spec === SPEC.RESTOSHAMAN) {
      if (modelID === "Default") {
        this.modelName = "Default";
        this.modelType["Raid"] = "CastModel";
        this.modelType["Dungeon"] = "Default";
        this.heroTree = "Default";
        this.runCastModel = scoreShamanSet;
        this.talents = restoShamanProfile.defaultTalents;
        spellList = shamanDefaultSpellData(contentType);
        specialQueries = shamanDefaultSpecialQueries(contentType);
        this.baseStatWeights = shamanDefaultStatWeights(contentType);

      } else if (modelID === "Totemic") {
        this.modelName = "Totemic"
        this.heroTree = "Totemic";
        this.modelType["Raid"] = "CastModel";
        this.modelType["Dungeon"] = "Default";
        this.talents = restoShamanProfile.defaultTalents;
        this.runCastModel = scoreShamanSet;
        spellList = shamanDefaultSpellData(contentType);
        specialQueries = shamanDefaultSpecialQueries(contentType);
        this.baseStatWeights = shamanDefaultStatWeights(contentType);
      } else if (modelID === "Farseer") {
        this.modelName = "Farseer"
        this.heroTree = "Farseer";
        this.modelType["Raid"] = "CastModel";
        this.modelType["Dungeon"] = "Default";
        this.talents = restoShamanProfile.farseerTalents;
        this.runCastModel = scoreShamanSet;
        spellList = shamanDefaultSpellData(contentType);
        specialQueries = shamanDefaultSpecialQueries(contentType);
        this.baseStatWeights = shamanDefaultStatWeights(contentType);
      }
      else {
        this.modelName = "Default";
        spellList = shamanDefaultSpellData(contentType);
        specialQueries = shamanDefaultSpecialQueries(contentType);
        this.baseStatWeights = shamanDefaultStatWeights(contentType);
        this.fightInfo.dps = (contentType === "Raid" ? 6000 : 28000);
      }
      // --- Mistweaver Monk
    } else if (spec === SPEC.MISTWEAVERMONK) {

      const monkModel = monkModels[modelID];
      if (monkModel) {
        this.modelName = monkModel.modelName || modelID;
        this.heroTree = monkModel.heroTree;
        this.modelType[contentType] = monkModel.modelType;
        this.talents = monkModel.talents;
        this.runCastModel = monkModel.runCastModel;
        spellList = monkModel.spellData(contentType);
        specialQueries = monkModel.specialQueries(contentType);
        this.baseStatWeights = monkModel.statWeights(contentType);
        if (monkModel.onUseTrinket) this.modelOnUseTrinket = monkModel.onUseTrinket;
      }

    } else if (spec === SPEC.DISCPRIEST) {
        if (modelID === "Oracle") {
          this.modelName = "Default";
          this.modelType["Raid"] = "Default";
          this.modelType["Dungeon"] = "Default";
          this.runCastModel = runOracleCastModel;
          this.modelOnUseTrinket = modelOracleOnUseTrinket;
          spellList = {};
          specialQueries = discPriestDefaultSpecialQueries(contentType);
          this.baseStatWeights = discPriestDefaultStatWeights(contentType);
        }
        /*
        else {
          this.modelName = "Voidweaver";
          spellList = discPriestDefaultSpellData(contentType);
          specialQueries = discPriestDefaultSpecialQueries(contentType);
          this.baseStatWeights = discPriestDefaultStatWeights(contentType);
          this.fightInfo.dps = (contentType === "Raid" ? 200000 : 400000);
        }*/

    } else if (spec === SPEC.HOLYPRIEST) {
      this.modelName = "Default";
      this.modelType["Raid"] = "Default"; 
      this.modelType["Dungeon"] = "Default";
      spellList = holyPriestDefaultSpellData(contentType);
      specialQueries = holyPriestDefaultSpecialQueries(contentType);
      this.baseStatWeights = holyPriestDefaultStatWeights(contentType);
    } 
    else if (spec === SPEC.PRESEVOKER) {
      if (modelID === "Flameshaper" || modelID === "Default") {
        // TODO
        this.modelName = "Flameshaper";
        this.modelType["Raid"] = "CastModel";
        this.modelType["Dungeon"] = "Default";
        this.runCastModel = scoreEvokerSet;
        this.heroTree = "Flameshaper";

        // Dont worry about the naming convention here
        spellList = chronoDefaultSpellData(contentType);
        specialQueries = chronoDefaultSpecialQueries(contentType);
        this.baseStatWeights = chronoDefaultStatWeights(contentType);
      }
      /*else if (modelID === "Flameshaper") {
        // TODO
        this.modelName = "Flameshaper";
        this.modelType["Raid"] = "CastModel";
        this.modelType["Dungeon"] = "Default";
        this.runCastModel = scoreEvokerSet;
        this.heroTree = "Flameshaper";
        spellList = evokerDefaultSpellData(contentType);
        specialQueries = evokerDefaultSpecialQueries(contentType);
        this.baseStatWeights = evokerDefaultStatWeights(contentType);
      }*/

    } 
    
    // Classic Profiles
    else if (spec === "Restoration Druid Classic") {
      this.modelName = "Default";
      this.profile = restoDruidDefaults;
      this.baseStatWeights = this.profile.defaultStatWeights;
      this.fightInfo.hps = 260000;
    } 
    else if (spec === "Holy Priest Classic") {
      this.modelName = "Default";
      this.profile = holyPriestDefaults;
      this.baseStatWeights = this.profile.defaultStatWeights;
      this.fightInfo.hps = 200000;
    } 
    else if (spec === "Holy Paladin Classic") {
      this.modelName = "Default (Beta)";
      this.profile = holyPaladinDefaults;
      this.baseStatWeights = this.profile.defaultStatWeights;
      this.fightInfo.hps = 200000;
    } 
    else if (spec === "Discipline Priest Classic") {
      this.modelName = "Default";
      this.profile = discPriestDefaults;
      this.baseStatWeights = this.profile.defaultStatWeights;
      this.fightInfo.hps = 200000;
    } 
    else if (spec === "Restoration Shaman Classic") {
      this.modelName = "Default (Beta)";
      this.profile = restoShamanDefaults;
      this.baseStatWeights = this.profile.defaultStatWeights;
      this.fightInfo.hps = 200000;
    } 
    else if (spec === "Mistweaver Monk Classic") {
      this.modelName = "Default";
      this.profile = mistweaverMonkDefaults;
      this.baseStatWeights = this.profile.defaultStatWeights;
      this.fightInfo.hps = 200000;
    } 
    else if (spec === "Restoration Druid Forever") {
      this.modelName = "Default";
      this.profile = foreverDruidProfile;
      this.talents = this.profile.defaultTalents || [];
      this.runCastModel = this.profile.scoreSet
      this.baseStatWeights = this.profile.defaultStatWeights;
      this.fightInfo.hps = 900;
    }
    else if (spec === "Holy Paladin Forever") {
      /*this.modelName = "Default";
      this.profile = foreverDruidProfile;
      this.talents = this.profile.defaultTalents || [];
      this.runCastModel = this.profile.scoreSet
      this.baseStatWeights = this.profile.defaultStatWeights;
      this.fightInfo.hps = 900;*/
    }
    else if (spec.includes("Forever")) {
      this.modelName = "Default";
      this.profile = null;
      this.talents = this.profile?.talents ?? [];
      this.baseStatWeights = {};
      this.fightInfo.hps = 10000;
    }
    else {
      spellList = {};
      specialQueries = {};
    }

    this.setSpellList(spellList);
    this.specialQueries = specialQueries;

  };

  getBaseStatWeights = () => {
    return this.baseStatWeights;
  }

  setStatWeights = (newWeights) => {
    this.baseStatWeights = newWeights;
  };

  setRampInfo = (stats, trinkets) => {
    this.specialQueries.rampData = getRampData(stats, trinkets, this.modelName);

  }

}

export default CastModel;
