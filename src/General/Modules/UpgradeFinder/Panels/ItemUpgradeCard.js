
import makeStyles from "@mui/styles/makeStyles";
import { Card, CardContent, Typography, Grid, Divider, Stack } from "@mui/material";
import { getTranslatedItemName, getItemIcon, getItemProp } from "../../../Engine/ItemUtilities";
import "./ItemUpgrade.css";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import { encounterDB, craftedDB } from "../../../../Databases/InstanceDB";
import { getTranslatedPvP } from "locale/pvpLocale";
import WowheadTooltip from "General/Modules/GeneralComponents/WowheadTooltip";

import Tooltip from '@mui/material/Tooltip';
import IconButton from '@mui/material/IconButton';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';

const useStyles = makeStyles({
  root: {
    minWidth: 250,
    background: "linear-gradient(180deg, rgba(28, 31, 38, 0.96) 0%, rgba(20, 23, 29, 0.98) 100%)",
    border: "1px solid rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
    "&:hover": {
      transform: "translateY(-1px)",
      borderColor: "rgba(242, 191, 89, 0.35)",
      boxShadow: "0 10px 22px rgba(0, 0, 0, 0.24)",
    },
  },
  dom: {
    borderColor: "#169600",
    borderStyle: "dashed",
    minWidth: 250,
    background: "linear-gradient(180deg, rgba(23, 34, 24, 0.96) 0%, rgba(18, 22, 20, 0.98) 100%)",
    borderRadius: 12,
    transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
    "&:hover": {
      transform: "translateY(-1px)",
      boxShadow: "0 10px 22px rgba(0, 0, 0, 0.24)",
    },
  },
  downgrade: {
    minWidth: 250,
    background: "linear-gradient(180deg, rgba(34, 34, 34, 0.92) 0%, rgba(26, 26, 26, 0.94) 100%)",
    opacity: 0.72,
    borderRadius: 12,
  },
  vault: {
    borderColor: "#0288d1",
    borderStyle: "dashed",
    minWidth: 250,
    background: "linear-gradient(180deg, rgba(28, 44, 60, 0.96) 0%, rgba(22, 29, 39, 0.98) 100%)",
    borderRadius: 12,
    transition: "transform 160ms ease, box-shadow 160ms ease, border-color 160ms ease",
    "&:hover": {
      transform: "translateY(-1px)",
      boxShadow: "0 10px 22px rgba(0, 0, 0, 0.24)",
    },
  },
  infoButton: {
    color: "#d8b25a",
    padding: 6,
    marginRight: 4,
  },
  scoreBadge: {
    minWidth: 58,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    minHeight: 28,
    padding: "5px 10px",
    background: "rgba(255, 255, 255, 0.06)",
    border: "1px solid rgba(255, 255, 255, 0.08)",
  },
  sourceLine: {
    paddingTop: 6,
    lineHeight: 1.4,
    color: "rgba(255, 255, 255, 0.78)",
  },
  titleLine: {
    letterSpacing: 0.1,
  },
});

export default function ItemCard(props) {
  const classes = useStyles();
  const item = props.item;
  const { t, i18n } = useTranslation();
  const currentLanguage = i18n.language;
  const isLegendary = false; // Legendaries are currently so rare that we can just ID them when necessary. 
  const itemDifferential = item.score;
  const isTierPiece = getItemProp(item.item, "itemSetId") && item.slot !== "Trinket" && item.slot !== "Finger";
  const gameType = useSelector((state) => state.gameType);
  const wowheadDomain = (gameType === "Classic" ? "mop-classic" : currentLanguage);

  // We can probably merge a lot of these into a more central location.
  const itemTooltips = {
    225577: "Very rare. Procs on healing received, not healing done. You will benefit from the raid in general getting more of these but you don't have to prioritize it for yourself is the stats aren't good for you.",
    212452: "An underwhelming trinket option.",
    225574: "The effect isn't incredible, but it's free on top of the base item.",

    207171: "There are much better trinkets than Blossom of Amidrassil in season 4. Note that lack of intellect too.",
    207172: "Belor'relos isn't a healing trinket but it does excellent damage which makes it a competitive choice in Mythic+.",
    //207170: "",
    207168: "Pip's is still good in season 4, but falls behind some of the really top shelf stat sticks like Ominous Chromatic Essence.",
    

    208321: "Iridal comes with a free damage proc at no cost. Don't drop item level to wear it but if it's equal to your other choices then you might consider it even if it's a tiny healing downgrade.",
    137306: "Competitive trinket for healer DPS.",
    158320: "Niche use in high Mythic+ for countering single target debuffs",
    110009: "Poor for throughput but competitive in high Mythic+ to help the team survive one shots.",

    195480: "Also offers a nice DPS bonus if you have access to Fire damage (Disc Priest, Pres Evoker, Resto Shaman). Not included in the result.",
    195519: "Heavily beaten by Nasz'uro, the legendary Evoker weapon. If you don't have that yet, consider this a temporary fill in.",
    195526: "Exceptional if you have access to Fire damage (Disc Priest, Pres Evoker, Resto Shaman)",
    202614: "Rashoks is still good in Season 4, but it's mostly an ally buff trinket now. There are stronger for personal throughput.",
    204201: "Terribly high variance and the downside can be really harmful. Consider it a temporary fill in only.",
    204465: "Small value proc at the cost of a lot of stamina. I'd recommend this for farm content only.",
    203963: "Beacon isn't as good as it used to be and faces tough competition from other damage trinkets. Not one you're likely to use.",
    203714: "Niche use in high Mythic+ for countering single target burst damage.",

    242395: "A powerful trinket that spawns orbs that give you crit. The orbs float toward you but 100% collection rate is not guaranteed. Setting available.",
    237730: "An absurdly powerful weapon that gets even better when paired with the Diamantine Voidcore set. Generally speaking Mythic set > Mythic Crafted Weapon > Heroic set.",
    237728: "An absurdly powerful weapon that gets even better when paired with the Diamantine Voidcore set. Generally speaking Mythic set > Mythic Crafted Weapon > Heroic set.",
    237735: "An absurdly powerful weapon that gets even better when paired with the Diamantine Voidcore set. Generally speaking Mythic set > Mythic Crafted Weapon > Heroic set.",
    242405: "Note that there is a setting for the absorb portion but it defaults to 0. Generally gets good use on most raid fights; Mythic+ and delves are less consistent.",

    210816: "Decent average stats but very high variance which isn't ideal. There are usually other items you'd rather craft even if Alchemist Stone is your largest immediate upgrade because there are other farmable trinkets of comparable strength that are more reliable."
  }
  // Add tier set check too and report a generic message for those. 

  

  const upgradeColor = (num) => {
    if (num > 0) {
      return "#FFDF14"; // #60e421
    } else {
      return "#C16719";
    }
  };

  const itemID = item.item;
  const itemName = getTranslatedItemName(itemID, currentLanguage, "", gameType);
  const itemQuality = item.level > 100 ? "#a73fee" : "#328CE3" //item.getQualityColor();

  const sourceName = (item) => {
    // Rework this code goodness gracious
    /* ------------------------------ Dungeon Name ------------------------------ */
    if (item.source.instanceId === -1) {
      let dungeons = { ...encounterDB["-1"][gameType] };
      dungeons = Object.assign(dungeons, encounterDB[123]);

      return dungeons[item.source.encounterId];
    } else if (item.source.instanceId === 1194) {
      return encounterDB[1194][item.source.encounterId] + " (Tazavesh)";
    }
    /* ----------------------------- Raid Boss Name ----------------------------- */
    if (item.source.instanceId === 1200 && item.source.encounterId > 0) {
      return encounterDB[1200].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1273 && item.source.encounterId > 0) {
      return encounterDB[1273].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1208 && item.source.encounterId > 0) {
      return encounterDB[1208].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1207 && item.source.encounterId > 0) {
      return encounterDB[1207].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1193 && item.source.encounterId > 0) {
      return encounterDB[1193].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1195 && item.source.encounterId > 0) {
      return encounterDB[1195].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1296 && item.source.encounterId > 0) {
      return encounterDB[1296].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1302 && item.source.encounterId > 0) {
      return encounterDB[1302].bosses[item.source.encounterId];
    }

    /* ---------------- Three Midnight Season 1 Raids ---------------- */
    // Replace these with a call to instanceDB
    if (item.source.instanceId === 1307 && item.source.encounterId > 0) {
      return encounterDB[1307].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1314 && item.source.encounterId > 0) {
      return encounterDB[1314].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1308 && item.source.encounterId > 0) {
      return encounterDB[1308].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1320 && item.source.encounterId > 0) {
      return encounterDB[1320].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1317 && item.source.encounterId > 0) {
      return encounterDB[1317].bosses[item.source.encounterId];
    }
    if (item.source.instanceId === 1324 && item.source.encounterId > 0) {
      return encounterDB[1324].bosses[item.source.encounterId];
    }

    /* -------------------------- Classic Bosses ---------------------- */
    if ([745, 746].includes(item.source.instanceId)) {
      return encounterDB[item.source.instanceId].bosses[item.source.encounterId];
    }
    if ([320, 317, 330].includes(item.source.instanceId)) {
      return encounterDB[item.source.instanceId].bosses[item.source.encounterId];
    }
    /* ------------------------------ World Bosses ------------------------------ */
    if (item.source.instanceId === 1205 && item.source.encounterId > 0) {
      return encounterDB[1205][item.source.encounterId];
    }
    if (item.source.instanceId === 1278 && item.source.encounterId > 0) {
      return encounterDB[1278][item.source.encounterId];
    }
    /* ---------------------------------- Honor --------------------------------- */
    if (item.source.instanceId === -30 || item.source.encounterId === -30) {
      return getTranslatedPvP("-30", currentLanguage);
    }
    /* ----------------------- Creation Catalyst --------------------------------- */
    if (item.source.instanceId === -22) {
      return t("CreationCatalyst");
    }
    /* -------------------------------- Conquest -------------------------------- */
    if (item.source.instanceId === -31 || item.source.encounterId === -31) {
      return getTranslatedPvP("-31", currentLanguage);
    }
    /* -------------------------------- TBC Badge Gear -------------------------------- */
    if (item.source.instanceId === -4) {
      return craftedDB[item.source.encounterId];
    }
    /* ---------------------------------- Delves -------------------------------- */
    if (item.source.instanceId === -98) {
      return t("Delves");
    }
    /* ----------------------------- Catalyst ----------------------------- */
    if (item.source.instanceId === 1307 && item.source.encounterId === 999) {
      return t("Catalyst");
    }
  };

  return (
    <Grid item xs={12} sm={12} md={12} lg={6} xl={4}>
      <Card className={itemDifferential == 0 ? classes.downgrade : isTierPiece ? classes.dom : classes.root} variant="outlined">
        <Grid container display="inline-flex" wrap="nowrap" justifyContent="space-between" alignItems="stretch">
          <Grid item xs="auto">
            <CardContent
              style={{
                padding: "8px 6px 8px 8px",
                display: "inline-flex",
              }}
            >
              <WowheadTooltip type="item" id={itemID} level={item.level} bonusIDS={item.bonusIDS} gameType={gameType}>
                <div className="container-ItemCards" style={{ height: props.slotPanel ? 44 : 30 }}>
                  <img
                    alt="img"
                    width={props.slotPanel ? 42 : 28}
                    height={props.slotPanel ? 42 : 28}
                    src={getItemIcon(itemID, gameType)}
                    style={{
                      borderRadius: 4,
                      borderWidth: "1px",
                      borderStyle: "solid",
                      borderColor: itemQuality,
                    }}
                  />
                  <div className="bottom-right-ItemCards"> {item.level} </div>
                </div>
              </WowheadTooltip>
            </CardContent>
          </Grid>
          <Divider orientation="vertical" flexItem style={{ opacity: 0.18 }} />
          {itemTooltips[itemID] ? (
            <Tooltip title={itemTooltips[itemID]}>
              <IconButton className={classes.infoButton}>
                <HelpOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          ) : (
            ""
          )}
          <CardContent style={{ padding: "8px", width: "100%", alignSelf: "center" }}>
            <Grid item container display="inline" direction="column" justifyContent="space-around" xs="auto">
              <Grid container item wrap="nowrap" justifyContent="space-between" alignItems="center" style={{ width: "100%" }}>
                <Grid item xs={10} display="inline">
                  <Typography
                    variant={itemName.length > 30 || props.slotPanel ? "subtitle2" : "subtitle1"}
                    wrap="nowrap"
                    display="inline"
                    align="left"
                    className={classes.titleLine}
                    style={{ color: itemQuality, justifyContent: "center" }}
                  >
                    {itemName}
                  </Typography>
                </Grid>
                <Grid
                  item
                  xs="auto"
                  style={{
                    display: "inline-flex",
                    justifyContent: "center",
                    paddingLeft: 0,
                  }}
                >
                  <div className={classes.scoreBadge}>
                    <Typography
                      variant="subtitle2"
                      wrap="nowrap"
                      display="inline"
                      align="center"
                      style={{
                        color: upgradeColor(itemDifferential),
                        justifyContent: "center",
                        lineHeight: 1,
                      }}
                    >
                      {itemDifferential > 0 && itemDifferential < 0.2 ? "+" + Math.round(10000 * itemDifferential) / 100 + "%" : "+" + itemDifferential}
                    </Typography>
                  </div>
                </Grid>
              </Grid>
              {/* Source Location for Slot Panel */}
              {props.slotPanel ? (
                <Grid item xs={12}>
                  <Divider />
                  <Typography variant={props.slotPanel ? "subtitle2" : "subtitle1"} className={classes.sourceLine}>
                    Source: {sourceName(item)}{" "}
                  </Typography>
                </Grid>
              ) : (
                ""
              )}
            </Grid>
          </CardContent>
        </Grid>
      </Card>
    </Grid>
  );
}
