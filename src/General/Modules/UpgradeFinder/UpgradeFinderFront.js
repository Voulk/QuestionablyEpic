import React, { useState, useEffect } from "react";
import makeStyles from "@mui/styles/makeStyles";
import { Paper, Grid, Typography, Button, TextField, MenuItem } from "@mui/material";
import { useTranslation } from "react-i18next";
import HelpText from "../SetupAndMenus/HelpText";
import UpgradeFinderSlider from "./Slider";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { runUpgradeFinder } from "./UpgradeFinderEngine";
import { runUpgradeFinderBC } from "./UpgradeFinderEngineClassic";
import { useHistory } from "react-router-dom";
import { useSelector } from "react-redux";
import CharacterPanel from "../CharacterPanel/CharacterPanel";
import { generateReportCode } from "General/Modules/TopGear/Engine/TopGearEngineShared";
import ReactGA from "react-ga";
import { itemLevels } from "Databases/ItemLevelsDB";
import { MPLUS_KEY_REWARDS, getMPlusKeyReward, loadUfDungeonDifficulty } from "Databases/MPlusKeyRewards";
import { trackPageView } from "Analytics";
import IconHeader from "./IconHeader";

const useStyles = makeStyles((theme) => ({
  slider: {
    width: "90%",
    margin: "0px 20px 50px 20px",
    textAlign: "center",
  },
  button: {
    width: 150,
    height: 50,
  },
  difficultyToggle: {
    height: 42,
    width: "100%",
    borderRadius: 5,
    border: "1px solid rgba(255, 255, 255, 0.16)",
    background: "linear-gradient(180deg, rgba(34, 38, 48, 0.95) 0%, rgba(26, 30, 38, 0.98) 100%)",
    color: "rgba(255, 255, 255, 0.88)",
    textTransform: "none",
    fontWeight: 600,
    letterSpacing: 0.2,
    transition: "border-color 160ms ease, background 160ms ease, transform 120ms ease",
    "&:hover": {
      background: "linear-gradient(180deg, rgba(40, 45, 56, 0.96) 0%, rgba(30, 35, 44, 0.99) 100%)",
      borderColor: "rgba(242, 191, 89, 0.3)",
      transform: "translateY(-1px)",
    },
  },
  labels: { fontSize: 12 },
  difficultyToggleSelected: {
    "&$difficultyToggle": {
      color: "#000",
      background: "linear-gradient(180deg, rgba(242, 191, 89, 0.98) 0%, rgba(214, 165, 71, 0.98) 100%)",
      borderColor: "rgba(242, 191, 89, 0.95)",
      boxShadow: "0 0 0 1px rgba(242, 191, 89, 0.25)",
    },
    "&$difficultyToggle:hover": {
      color: "#000",
      background: "linear-gradient(180deg, rgba(235, 182, 77, 0.98) 0%, rgba(202, 153, 61, 0.98) 100%)",
    },
  },
  difficultyGrid: {
    marginTop: 10,
    padding: "0px 6px 4px 6px",
  },
  header: {
    [theme.breakpoints.down("md")]: {
      justifyContent: "center",
      display: "block",
      marginLeft: "auto",
      marginRight: "auto",
      width: "95%",
      marginTop: 24,
    },
    [theme.breakpoints.up("sm")]: {
      justifyContent: "center",
      display: "block",
      marginLeft: "auto",
      marginRight: "auto",
      width: "80%",
      marginTop: 44,
    },
    [theme.breakpoints.up("md")]: {
      justifyContent: "center",
      display: "block",
      marginLeft: "auto",
      marginRight: "auto",
      width: "70%",
      marginTop: 0,
    },
    [theme.breakpoints.up("lg")]: {
      justifyContent: "center",
      display: "block",
      marginLeft: "auto",
      marginRight: "auto",
      width: "60%",
      marginTop: 0,
    },
  },
}));

/* ---------------------------------------------------------------------------------------------- */
/*                                        Retail Constants                                        */
/* ---------------------------------------------------------------------------------------------- */

/* ---------------------------------- Retail Raid Difficulties ---------------------------------- */
const raidDifficulty = ["Raid Finder", "Normal", "Heroic", "Mythic"];

/* -------------------------------------- Retail PVP Ranks -------------------------------------- */

/*const craftedItemLevels = [
  { value: 0, label: "590" },
  { value: 1, label: "606" },
  { value: 2, label: "616" },
  { value: 3, label: "622" },
  { value: 4, label: "626" },
  { value: 5, label: "636" },
]*/

const craftedItemLevels = itemLevels.crafted.map((label, index) => ({ value: index, label }));

const craftedOptions = [
  "Crit / Mastery",
  "Crit / Haste",
  "Crit / Versatility",
  "Haste / Mastery",
  "Haste / Versatility",
  "Mastery / Versatility",
]

const itemTypeOptions = ["Drop", "Upgraded", "Bonus Roll"];

const PvPRating = [
  { value: 0, label: "Unranked" },
  { value: 600, label: "Combatant I" },
  { value: 800, label: "Combatant II" },
  { value: 1000, label: "Challenger I" },
  { value: 1200, label: "Challenger II" },
  { value: 1400, label: "Rival I" },
  { value: 1600, label: "Rival II" },
  { value: 1800, label: "Duelist 2100+" },
  { value: 2000, label: "Elite 2400+" },
];


// playerSettings = Upgrade Finder specific settings. userSettings = playerSettings everywhere else.
function shortenReport(player, contentType, result, ufSettings, settings) {
  const now = new Date();
  const date = now.getUTCFullYear() + " - " + (now.getUTCMonth() + 1) + " - " + now.getUTCDate();
  const timestamp = now.toUTCString();

  const socketSetting = settings.topGearAutoGem.value || false;

  // Equipped items
  const equippedItems = player.activeItems.filter((item) => item.isEquipped);

  const report = { id: generateReportCode(), dateCreated: date, timeCreated: timestamp, playername: player.charName, realm: player.realm, region: player.region,
                    autoGem: socketSetting, spec: player.spec, contentType: contentType, results: result.differentials, ufSettings: ufSettings,
                    equippedItems: equippedItems, gameType: player.gameType };
  return report;
}

const sendReport = (shortReport) => {
  const requestOptions = {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(shortReport),
  };
  fetch("https://questionablyepic.com/api/addUpgradeReport.php", requestOptions).then((response) => console.log(response));
};

/* ---------------------------------------------------------------------------------------------- */

/*                                    Burning Crusade Constants                                   */
/* ---------------------------------------------------------------------------------------------- */

/* ---------------------------- Burning Crusade Dungeon Difficulties ---------------------------- */
// const burningCrusadeDungeonDifficulty = ["Normal", "Heroic"];



const getSessionStorageOrDefault = (key, defaultValue) => {
  const stored = sessionStorage.getItem(key);
  if (!stored) {
    return defaultValue;
  }

  return JSON.parse(stored);
};

const setSessionStorage = (key, value) => {
  sessionStorage.setItem(key, JSON.stringify(value));
}

const MAX_RAID_DIFFICULTY = 3;
const DEFAULT_RAID_DIFFICULTY = [MAX_RAID_DIFFICULTY];

/** Restore the last selected raid difficulty; session value is an array like [2] for Heroic. */
function loadUfRaidDifficulty() {
  const stored = getSessionStorageOrDefault("ufRaidDifficulty", DEFAULT_RAID_DIFFICULTY);

  if (!Array.isArray(stored) || stored.length === 0) {
    return [...DEFAULT_RAID_DIFFICULTY];
  }

  // Keep only one value in case older session data contains two selections.
  const difficulty = Math.min(Number(stored[stored.length - 1]), MAX_RAID_DIFFICULTY);
  if (!Number.isInteger(difficulty) || difficulty < 0) {
    return [...DEFAULT_RAID_DIFFICULTY];
  }

  return [difficulty];
}

export default function UpgradeFinderFront(props) {
  const classes = useStyles();
  const { t, i18n } = useTranslation();
  const currentLanguage = i18n.language;
  const contentType = useSelector((state) => state.contentType);
  const userSettings = useSelector((state) => state.playerSettings);
  const gameType = useSelector((state) => state.gameType);
  const helpBlurb = t("UpgradeFinderFront.HelpText");
  const [ufRaidDifficulty, setUfRaidDifficulty] = useState(loadUfRaidDifficulty);
  const [ufDungeonDifficulty, setUfDungeonDifficulty] = useState(() => {
    if (gameType !== "Retail") return getSessionStorageOrDefault("ufDungeonDifficulty", 1);
    return loadUfDungeonDifficulty();
  });
  const [ufPvPRank, setUfPvPRank] = useState(() => getSessionStorageOrDefault("ufPvPRank", 0));
  const [ufCraftedLevel, setUfCraftedLevel] = useState(() => Math.min(getSessionStorageOrDefault("ufCraftedLevel", 2), 2));
  const [ufCraftedStats, setUfCraftedStats] = useState(() => getSessionStorageOrDefault("ufCraftedStats", "Crit / Haste"));
  const [ufItemTypes, setUfItemTypes] = useState(() => {
    const stored = getSessionStorageOrDefault("ufItemTypes", itemTypeOptions);
    if (!Array.isArray(stored) || stored.length === 0) {
      return [...itemTypeOptions];
    }

    return itemTypeOptions.filter((option) => stored.includes(option));
  });

  const ufSettings = {
      raid: ufRaidDifficulty,
      dungeon: ufDungeonDifficulty,
      pvp: ufPvPRank,
      craftedLevel: ufCraftedLevel,
      craftedStats: ufCraftedStats,
      itemTypes: ufItemTypes
  };

  useEffect(() => {
    setSessionStorage("ufRaidDifficulty", ufRaidDifficulty);
  }, [JSON.stringify(ufRaidDifficulty)]);

  useEffect(() => {
    setSessionStorage("ufDungeonDifficulty", ufDungeonDifficulty);
  }, [ufDungeonDifficulty]);

  useEffect(() => {
    setSessionStorage("ufPvPRank", ufPvPRank);
  }, [ufPvPRank]);

  useEffect(() => {
    setSessionStorage("ufCraftedLevel", ufCraftedLevel);
  }, [ufCraftedLevel]);

  useEffect(() => {
    setSessionStorage("ufCraftedStats", ufCraftedStats);
  }, [ufCraftedStats]);

  useEffect(() => {
    setSessionStorage("ufItemTypes", ufItemTypes);
  }, [JSON.stringify(ufItemTypes)]);

  useEffect(() => {
    trackPageView(window.location.pathname + window.location.search);
  }, []);

  const setRaidDifficulty = (difficulty) => {
    setUfRaidDifficulty((current) => (current.includes(difficulty) ? current : [difficulty]));
  };

  const changeCraftedStats = (event) => {
    setUfCraftedStats(event.target.value);
  }

  const setCraftedLevel = (event, newLevel) => {
    setUfCraftedLevel(newLevel);
  }

  const setItemTypeSelection = (event, newItemTypes) => {
    if (newItemTypes) {
      setUfItemTypes(newItemTypes);
    }
  };

  const setDungeonDifficulty = (difficulty) => {
    if (difficulty <= MPLUS_KEY_REWARDS.length - 1 && difficulty >= 0) setUfDungeonDifficulty(difficulty);
  };

  const setBCDungeonDifficulty = (event, difficulty) => {
    if (difficulty === "Heroic") {
      setUfDungeonDifficulty(1);
    } else {
      setUfDungeonDifficulty(0);
    }
  };

  const setPVPDifficulty = (event, rating) => {
    let newRank = -1;
    switch (rating) {
      case 0:
        newRank = 0;
        break;

      case 600:
        newRank = 1;
        break;

      case 800:
        newRank = 2;
        break;

      case 1000:
        newRank = 3;
        break;

      case 1200:
        newRank = 4;
        break;

      case 1400:
        newRank = 5;
        break;
      case 1600:
        newRank = 6;
        break;

      case 1800:
        newRank = 7;
        break;

      case 2000:
        newRank = 8;
        break;
    }

    if (newRank <= 8 && newRank >= 0) setUfPvPRank(newRank);
  };

  const player = props.player;
  const allChars = props.allChars;
  const simcSnack = props.simcSnack;


  let history = useHistory();
  const helpText =
    gameType === "Retail"
      ? [
          "Insert a SimC string to automatically import your gear.",
          "(Optional) Use the settings panel to make further customizations.",
          "Select a raid difficulty and Mythic+ level.",
          "Hit Go at the bottom of the page.",
        ]
      : [
          "Insert a QE Import string to automatically import your gear.",
          "(Optional) Use the settings panel to set specific gem types, enchants and how much value to put on extra mana.",
          "Select a dungeon difficulty, and (optionally) a PVP rating.",
          "Hit Go at the bottom of the page.",
        ];

  const selectedMPlusKey = getMPlusKeyReward(ufDungeonDifficulty);

  const [dungeonBC, setDungeonBC] = React.useState("Heroic");

  const handleContent = (event, content) => {
    if (content !== null) {
      setDungeonBC(content);
      setBCDungeonDifficulty(event, content);
      //setUFSettings({ ...ufSettings, dungeon: parseInt(content)})
    }
  };

  const unleashUpgradeFinder = () => {
    if (gameType === "Retail") {

      const result = runUpgradeFinder(player, contentType, currentLanguage, ufSettings, userSettings);
      const shortReport = shortenReport(player, result.contentType, result, ufSettings, userSettings);
      result.id = shortReport.id;
      sendReport(shortReport);
      shortReport.new = true;
      props.setUFResult(shortReport);
      //props.setShowReport(true);
      history.push("/upgradereport/");
    }

    else if (gameType === "Classic") {
      const result = runUpgradeFinderBC(props.player, contentType, currentLanguage, ufSettings, userSettings);
      const shortReport = shortenReport(player, result.contentType, result, ufSettings, userSettings);

      result.id = shortReport.id;
      //sendReport(shortReport);
      shortReport.new = true;
      props.setUFResult(shortReport);
      //props.setShowReport(true);
      history.push("/upgradereport/");
    }

  };

  const getSimCStatus = (player) => {
    if (player.activeItems.length === 0) return "Missing";
    else if (checkCharacterValid(player, gameType) === false) return "Invalid";
    else return "Good";
  };

  const checkCharacterValid = (player, gameType) => {
    const weaponSet = player.getActiveItems("AllMainhands", false, true);
    const weapon = weaponSet.length > 0 ? weaponSet[0] : "";
    if (gameType === "Retail") {
      return (weapon.slot === "2H Weapon" && player.getEquippedItems().length === 15) || (weapon.slot === "1H Weapon" && player.getEquippedItems().length === 16);
    } else if (gameType === "Classic") {
      return (weapon.slot === "2H Weapon" && player.getEquippedItems().length === 16) || (weapon.slot === "1H Weapon" && player.getEquippedItems().length === 17);
    }
  };

  const getUpgradeFinderReady = (player) => {
    return getSimCStatus(player) === "Good" && (ufRaidDifficulty.length > 0 || gameType == "Classic");
  };

  return (
    <div className={classes.header}>
      <div style={{ height: 96 }} />
      {/*<Typography variant="h4" color="primary" align="center" style={{ padding: "10px 10px 5px 10px" }}>
        {t("UpgradeFinderFront.Header")}
  </Typography> */}

      <Grid container spacing={1}>
        {/* ---------------------------- Help Text Section --------------------------- */}
        <Grid item xs={12}>
          <HelpText blurb={helpBlurb} text={helpText} expanded={false} />
        </Grid>
        <Grid item xs={12}>
          <CharacterPanel
            player={player}
            simcSnack={simcSnack}
            allChars={allChars}
            contentType={contentType}
            singleUpdate={props.singleUpdate}
            hymnalShow={true}
            groupBuffShow={true}
            autoSocket={true}
          />
        </Grid>
        {/* ------------------------------ Raid Section ------------------------------ */}

        {gameType === "Retail" ? (
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ width: { xs: "100%", sm: "80%" }, margin: "auto" }}>
              <div style={{ padding: 8 }}>
                <Grid container justifyContent="center" spacing={1}>
                  <Grid item xs={12}>
                    <IconHeader
                      icon={require("Images/Logos/RaidLogo.jpg")}
                      alt="Raid Logo"
                      text={"Raid Difficulty"}
                      />

                    <Grid item xs={12}>
                      <Typography align="center">{t("UpgradeFinderFront.RaidDifficultyBody")}</Typography>
                    </Grid>
                  </Grid>
                </Grid>

                <Grid container justifyContent="center" spacing={1} columns={8} className={classes.difficultyGrid}>
                  {raidDifficulty.map((key, i) => (
                    <Grid item xs={2} key={i}>
                      <ToggleButton
                        classes={{
                          root: classes.difficultyToggle,
                          selected: classes.difficultyToggleSelected,
                        }}
                        value="check"
                        fullWidth
                        selected={ufRaidDifficulty.includes(i)}
                        onChange={() => {
                          setRaidDifficulty(i);
                        }}
                      >
                        {t("RaidDifficulty." + key)}
                      </ToggleButton>
                    </Grid>
                  ))}
                </Grid>
              </div>
            </Paper>
          </Grid>
        ) : (
          ""
        )}

        {/* -------------------------------------- Dungeon Settings -------------------------------------- */}

        {gameType === "Retail" ? (
          /* ---------------------------------------------------------------------------------------------- */
          /*                                  Retail Mythic Dungeon Section                                 */
          /* ---------------------------------------------------------------------------------------------- */

          <Grid item xs={12}>
            <Paper elevation={3} sx={{ textAlign: "center", width: { xs: "100%", sm: "80%" }, margin: "auto" }}>
              <div style={{ padding: 8 }}>
                <Grid container justifyContent="center" spacing={1}>
                  <Grid item xs={12}>
                    <IconHeader
                      icon={require("Images/inv_relics_hourglass.jpg")}
                      alt="M+ Logo"
                      text={"Mythic+ Key Level"}
                    />
                    <Grid item xs={12}>
                      <Typography align="center">{t("UpgradeFinderFront.MythicPlusBody")}</Typography>
                    </Grid>
                  </Grid>
                </Grid>

                <Grid container justifyContent="center" spacing={1} columns={8} className={classes.difficultyGrid}>
                  {MPLUS_KEY_REWARDS.map((key) => (
                    <Grid item xs={2} key={key.index}>
                      <ToggleButton
                        classes={{
                          root: classes.difficultyToggle,
                          selected: classes.difficultyToggleSelected,
                        }}
                        value="check"
                        fullWidth
                        selected={ufDungeonDifficulty === key.index}
                        onChange={() => {
                          setDungeonDifficulty(key.index);
                        }}
                      >
                        {key.label}
                      </ToggleButton>
                    </Grid>
                  ))}
                </Grid>

                <Typography align="center" style={{ marginTop: 12, color: "rgba(255, 255, 255, 0.78)", fontSize: "0.9rem" }}>
                  {`End of run: ${selectedMPlusKey.endIlvl} ${selectedMPlusKey.endTrack} · Vault / Bonus: ${selectedMPlusKey.vaultIlvl} ${selectedMPlusKey.vaultTrack}`}
                </Typography>
              </div>
            </Paper>
          </Grid>
        ) : (
          <Grid item xs={12}>
          <Typography color="whitesmoke" align="center" style={{ marginTop: 16 }}>
            {"Import your gear to run upgrade finder!"}
          </Typography>
          </Grid>
        )}

        {/* Crafted Items */}
        {gameType === "Retail" ? (
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ width: { xs: "100%", sm: "80%" }, margin: "auto" }}>
              <div style={{ padding: 8 }}>
                <Grid container justifyContent="center" spacing={1}>
                  <Grid item xs={12}>
                  <IconHeader
                      icon={require("Images/Logos/CraftingIcon.jpg")}
                      alt="Craft Logo"
                      text={"Crafted Gear"}
                    />
                    <Grid item xs={12}>
                      <Typography align="center">{"Pick crafted stats and item level"}</Typography>
                    </Grid>
                  </Grid>
                </Grid>

            <Grid container justifyContent="center" spacing={1} style={{ marginTop: "10px 10px 0px 10px" }}>
              {/* Add TextField component here */}
              <Grid item xs={3} style={{ textAlign: "center" }}>
                <TextField
                  select
                  label="Secondaries"
                  value={ufCraftedStats} // Provide value and onChange handler as per your requirement
                  onChange={changeCraftedStats} // Provide your handleChange function
                  variant="outlined"
                  fullWidth
                >
                  {craftedOptions.map((option => {
                    return <MenuItem key={option} value={option}>{option}</MenuItem>
                  }))}
                </TextField>
              </Grid>

            <Grid item style={{ textAlign: "center" }} xs={8}>
              <UpgradeFinderSlider
                className={classes.slider}
                style={{ color: "#af5050" }}
                value={ufCraftedLevel}
                step={null}
                valueLabelDisplay="off"
                marks={craftedItemLevels}
                max={craftedItemLevels.length - 1}
                change={setCraftedLevel}
              />
            </Grid>
          </Grid>


        </div>
      </Paper>
    </Grid> ) : null}

        {/* Item Types */}
        {gameType === "Retail" ? (
          <Grid item xs={12}>
            <Paper elevation={3} sx={{ width: { xs: "100%", sm: "80%" }, margin: "auto" }}>
              <div style={{ padding: 8 }}>
                <Grid container justifyContent="center" spacing={1}>
                  <Grid item xs={12}>
                    <IconHeader
                      icon={require("Images/Logos/DisplaySelectIcon.jpg")}
                      alt="Item Types Icon"
                      text={"Item Types"}
                    />
                    <Grid item xs={12}>
                      <Typography align="center">{"Choose which item sources are included"}</Typography>
                    </Grid>
                  </Grid>
                </Grid>

                <Grid container justifyContent="center" spacing={1} columns={12} className={classes.difficultyGrid}>
                  {itemTypeOptions.map((option) => (
                    <Grid item xs={4} key={option}>
                      <ToggleButton
                        value={option}
                        fullWidth
                        selected={ufItemTypes.includes(option)}
                        onChange={(event) => {
                          const next = event.currentTarget.value;
                          setUfItemTypes((current) =>
                            current.includes(next)
                              ? current.filter((item) => item !== next)
                              : [...current, next]
                          );
                        }}
                        classes={{
                          root: classes.difficultyToggle,
                          selected: classes.difficultyToggleSelected,
                        }}
                      >
                        {option}
                      </ToggleButton>
                    </Grid>
                  ))}
                </Grid>
              </div>
            </Paper>
          </Grid>
        ) : null}
        {/* ------------------------------- PvP Section ------------------------------ */}
        {/*<Grid item xs={12}>
          <Paper elevation={0} style={{ width: "80%", margin: "auto" }}>
            <div style={{ padding: 8 }}>
              <Grid container justifyContent="center" spacing={1}>
                <Grid item xs={12}>
                  <Typography color="primary" align="center" variant="h5">
                    {t("UpgradeFinderFront.PvPHeader")}
                  </Typography>
                  <Grid item xs={12}>
                    <Typography align="center">{t("UpgradeFinderFront.PvPBody")}</Typography>
                  </Grid>
                </Grid>
              </Grid>

              <Grid container justifyContent="center" spacing={1} style={{ marginTop: "10px 10px 0px 10px" }}>
                <Grid item style={{ textAlign: "center" }} xs={12}>
                  <UpgradeFinderSlider
                    className={classes.slider}
                    style={{ color: "#af5050" }}
                    defaultValue={0}
                    step={null}
                    valueLabelDisplay="off"
                    marks={PvPRating}
                    max={2000}
                    change={props.setPVPDifficulty}
                  />
                </Grid>
              </Grid>
            </div>
          </Paper>
        </Grid> */}
        <Grid item xs={12} style={{ marginBottom: 100 }} />
      </Grid>

      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: 0,
          right: 0,
          height: "50px",
          backgroundColor: "#424242",
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            width: "90%",
            flexDirection: "row",
            justifyContent: "space-evenly",
            alignItems: "center",
            padding: 8,
          }}
        >
          <div>
            <Button variant="contained" color="primary" align="center" style={{ height: "68%", width: "180px" }} disabled={!getUpgradeFinderReady(player)} onClick={unleashUpgradeFinder}>
              {t("TopGear.GoMsg")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
