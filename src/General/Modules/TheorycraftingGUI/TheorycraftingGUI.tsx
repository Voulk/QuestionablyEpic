
import { useState } from "react";
import ControlPanel from "./ControlPanel";
import SpellBreakdown, { SpellRow } from "./SpellBreakdownPanel";
import { Box } from "@mui/material";
import TCPanel from "./TCPanel";
import StatScalingChart from "./StatScalingPanel";
import { useSelector } from "react-redux";
import { RootState } from "Redux/Reducers/RootReducer";
import { buildBestDistChart, buildStatWeights, buildStatWeightsForever, buildTCStatChart } from "General/Modules/Player/ClassDefaults/Generic/RampTestSuite"
import SequenceDataTable from "../SequenceGenerator/SequenceDataTable";
import ModelInformationTabs from "./ModelInformationTabs";
import { TalentNodeData } from "./ForeverTalentPanel/ForeverTalentTypes";

import { getSelectedTalentsFromString } from "General/Modules/Player/ClassDefaults/Generic/TalentStrings/TalentDecoder"
import { CONSTANTS } from "General/Engine/CONSTANTS";
import BestInSlotPanel from "./BestDistributionPanel";
import { Stats } from "globalTypes";
import { importTalents } from "./ForeverTalentPanel/ForeverTalentSerialization";

import ForeverDruidTalentData  from "General/Modules/Player/ClassDefaults/Forever/Druid/ForeverDruidTalentData.json"

export default function TheorycraftingGUI(props) {
    const player = props.player;
    const selectedSpec = player.getSpec();
    const contentType = useSelector((state: RootState) => state.contentType);
    const gameType = useSelector((state: RootState) => state.gameType);
    const profiles = player.getAllModels(contentType);

    const [activeResult, setActiveResult] = useState({healing: 1, damage: 1,
        spellBreakdowns: {
            healingBreakdown: [
            /*{ spellName: "Healing Wave",    cpm: 4.21, overhealing: 0.18, hps: 12450, percentHealing: "34.2%", icon: "spell_nature_healingwavelesser" },
            { spellName: "Chain Heal",      cpm: 2.87, overhealing: 0.31, hps: 9870,  percentHealing: "27.1%", icon: "inv_1115_shaman_chainheal" },
            { spellName: "Riptide",         cpm: 6.10, overhealing: 0.09, hps: 7320,  percentHealing: "20.1%", icon: "spell_nature_riptide" },
            { spellName: "Healing Stream",  cpm: 1.00, overhealing: 0.22, hps: 4100,  percentHealing: "11.3%", icon: "inv_spear_04" },
            { spellName: "Healing Tide Totem",    cpm: 0.33, overhealing: 0.05, hps: 2680,  percentHealing: "7.3%", icon: "ability_shaman_healingtide"  },*/
            ],
            damageBreakdown: []
        }
    });
    const [statChart, setStatChart] = useState([]);
    const [currentWeights, setCurrentWeights] = useState({ haste: 0.2, crit: 0.2, mastery: 0.2, versatility: 0.2, intellect: 1 });

    const [stats, setStats] = useState<Stats>(gameType === "Forever" ? {
        spellpower: 600,
        healingpower: 800,
        intellect: 300,
        spirit: 250,
        mp5: 100,
        crit: 200,
        haste: 100,
    } : {
        intellect: 3400,
        haste: 500,
        crit: 1200,
        mastery: 1200,
        versatility: 100,
    });
    const [bestStatCombo, setbestStatCombo] = useState({haste: 1, crit: 1, mastery: 1, versatility: 1});
    const [selectedProfile, setSelectedProfile] = useState(profiles[0]);
    const [talentString, setTalentString] = useState(profiles[0].talents);
    const [foreverTalents, setForeverTalents] = useState<TalentNodeData[]>(() =>
        importTalents(ForeverDruidTalentData as TalentNodeData[], profiles[0].talents ?? "") ?? (ForeverDruidTalentData as TalentNodeData[]));
    const talentsSelected = gameType === "Retail" ?  getSelectedTalentsFromString(selectedProfile.talents, selectedSpec) : foreverTalents;
    
    const params = {
        filler: {
            hw: 0, ch: 1
        },
        asc: {
            hw: 0, ch: 1
        },
        downtime: 0
    }

    const playerData = {
        spec: player.spec,
        heroTree: selectedProfile.heroTree || "Missing Hero Tree",
        profileName: selectedProfile.modelName,
        stats: stats,
        masteryEffectiveness: 0.3,
        tierSets: [/*"Preservation Evoker S2-2", "Preservation Evoker S2-4",*/ "Restoration Shaman S2-2", "Restoration Shaman S2-4"],
        params: params,
    }

    const runProfile = () => {
        const result = selectedProfile.runCastModel(stats, playerData, {}, true);
        //const statResults = buildTCStatChart(selectedProfile.runCastModel, playerData)
        setActiveResult(result);
        /*setStatChart(statResults);
        if (gameType === "Forever") setCurrentWeights(buildStatWeightsForever(playerData, selectedProfile.runCastModel, {}))
        else setCurrentWeights(buildStatWeights(playerData, selectedProfile.runCastModel, {}))*/
    }

    const rows: SpellRow[] = [];

    
    return (
    <Box
      sx={{
        width: { xs: "90%", sm: "85%", md: "80%", lg: "60%" },
        margin: "0 auto",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
      }}
    >
        <div style={{ height: 5 }} />
      {/* Control panel spans full width as a header bar */}
      <ControlPanel
            stats={stats}
            setStats={setStats}
            profiles={profiles}
            selectedProfile={selectedProfile}
            onProfileChange={setSelectedProfile}
            onRunProfile={runProfile}
            gameType={gameType}
        />
 
      {/* Charts flow vertically below */}
      <ModelInformationTabs
            activeResult={activeResult}
            selectedTalents={talentsSelected}
            onTalentsChange={setForeverTalents}
            className={String(selectedSpec).replace(" Forever", "").split(" ").pop()}
            gameType={gameType}
                        defaultTalentString={typeof (selectedProfile as any).defaultTalents === "string" ? (selectedProfile as any).defaultTalents : undefined}
        />

      {gameType === "Retail" ? <StatScalingChart data={statChart} currentWeights={currentWeights} /> : null}
 
      {/* Future panels go here */}
      {gameType === "Retail" ? <BestInSlotPanel stats={bestStatCombo} onRun={() => buildBestDistChart(selectedProfile.runCastModel, playerData).then(result => {
        setbestStatCombo(result);
      })} /> : null}

      {/* <SequenceDataTable data={""} spec={selectedSpec} stats={stats} talents={talentsSelected} /> */}

      <div style={{ height: 100 }} />
    </Box>
    )
}