import React from "react";
import makeStyles from "@mui/styles/makeStyles";
import { Card, CardContent, CardActionArea, Typography, Grid, Divider, Tooltip } from "@mui/material";
import { getTranslatedItemName, buildStatStringSlim, getItemIcon, getItemProp, getGemProp, getGemIcon } from "../../Engine/ItemUtilities";
import { buildPrimGems } from "../../Engine/InterfaceUtilities";
import { reforgeIDs } from "Databases/ReforgeDB";
import "./MiniItemCard.css";
import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";

import WowheadTooltip from "General/Modules/GeneralComponents/WowheadTooltip";
import { getTitanDiscName } from "Retail/Engine/EffectFormulas/Generic/PatchEffectItems/TitanDiscBeltData"
import CatalyzedFromIndicator from "General/Modules/GeneralComponents/CatalyzedFromIndicator";


const useStyles = makeStyles({
  root: {
    minWidth: 210,
    borderColor: "grey",
    borderRadius: "5px",
  },
  catalyst: {
    borderColor: "plum",
    backgroundColor: "#5c4755",
    borderStyle: "dashed",
    borderWidth: "1px",
    minWidth: 210,
  },
  vault: {
    borderColor: "#0288d1",
    backgroundColor: "#3E4651",
    minWidth: 210,
    borderStyle: "dashed",
  },
  exclusive: {
    borderColor: "#CC7102",
    backgroundColor: "#685A4A",
    minWidth: 210,
    borderStyle: "dashed",
  },
  notequipped: {
    borderColor: "#CECE02",
    backgroundColor: "#3E4651",
    minWidth: 210,
    borderStyle: "dashed",
    borderWidth: "1px",
  },
});

function capitalizeFirstLetter(string) {
  return string.charAt(0).toUpperCase() + string.slice(1);
}

export default function ItemCardReport(props) {
  const classes = useStyles();
  const item = props.item;
  const enchants = props.enchants;
  const { t, i18n } = useTranslation();
  const gameType = props.gameType;
  //const gameType = useSelector((state) => state.gameType);
  const currentLanguage = i18n.language;
  let statString = buildStatStringSlim(item.stats || {}, item.effect, currentLanguage);
  if (item.flags.includes("DelveBelt")) {
    statString = getTitanDiscName(item.selectedOptions[0]) //item.customOptions.find(option => option.id === item.selectedOptions).label;
  }
  else if (item.id === 190958) {
    // Soleahs
    //statString = "Haste Version"// item.selectedOptions[0] || "";
  }
  const itemLevel = item.level || item.ilvl;
  const isLegendary = false; // "effect" in item && (item.effect.type === "spec legendary" || item.effect.type === "unity");
  const wowheadDom = (gameType === "Classic" ? "mop-classic" : currentLanguage) ;
  let gemString = gameType === "Classic" ? "&gems=" + item.socketedGems.join(':') : "&gems=" + item.gemString;
  const socketImage = getGemIcon(enchants["Gems"], gameType);
  const tier = item.setID !== "" && item.slot !== "Trinket" ? <div style={{ fontSize: 10, lineHeight: 1, color: "yellow" }}>{t("Tier")}</div> : null;
  const tertiary = "leech" in item && item.leech >= 0 ? <div style={{ fontSize: 10, lineHeight: 1, color: "lime" }}>{t('Leech')}</div> : null;
  const isEmbellishment = item.effect && item.effect.type === "embellishment";
  const embellishmentLabel = isEmbellishment ? <div style={{ fontSize: 10, lineHeight: 1, color: "lightblue" }}>{t('Embellishment')}</div> : null;
  const catalyzedID = item.catalyzedID || null;
  const isCatalyzed = /*Boolean(catalyzedID) ||*/ item.isCatalystItem;
  const catalyst = isCatalyzed ? <div style={{ fontSize: 10, lineHeight: 1, color: "plum" }}>{t("Catalyst")}</div> : null;
  // TODO: Items should track their own quality, and this function shouldn't be in ItemCard.
  
  let reforgeText = null;
  let reforgeID = null;
  if (gameType === "Classic" && item.flags.filter(flag => flag.includes("Reforged")).length > 0) {
    const reforge = item.flags.filter(flag => flag.includes("Reforged"))[0];

    reforgeText = /*gameType === "Classic" && item.flags && item.flags.includes("reforge") ?*/ <div style={{ fontSize: 12, color: "orange" }}>{item.flags.filter(flag => flag.includes("Reforged"))[0]}</div> /*: null;*/
    reforgeID = reforgeIDs[reforge];
  }

  

  const itemQuality = (itemLevel, itemID) => {
    if (gameType !== "Retail") {
      const quality = getItemProp(itemID, "quality", gameType);
      if (quality === 5) return "#ff8000";
      else if (quality === 4) return "#a73fee";
      else if (quality === 3) return "#328CE3";
      else if (quality === 2) return "#1eff00";
      else return "#ffffff";
    } else {
      if (itemID === 235499) return "#e6cc80"; // Artifact
      else if (isLegendary || itemID === 204177) return "#ff8000";
      else if (itemLevel >= 70) return "#a73fee";
      else if (itemLevel >= 50) return "#328CE3";
      else return "#1eff00";
    }
  };

  let itemName = "";
  let isVault = item.vaultItem;
  let isExclusive = item.exclusiveItem;

  let socket = [];

  /*if (item.id === 203460) {
    const gemCombo = props.primGems;
    const gemData = buildPrimGems(gemCombo);
    socket = gemData.socket;
    gemString = gemData.string;
  } */
  if (item.id === 228411) {
    const gemData = buildPrimGems(item.selectedOptions);
    socket = gemData.socket;
    gemString = gemData.string;
  }
  /*else if (item.socket) {
    let socketCount = item.socket;

    if (props.firstSlot) {
      // This is our first gem and we can socket int here.
      socket.push(
        <div style={{ display: "inline", marginRight: "5px" }}>
          <Tooltip title={capitalizeFirstLetter(getGemProp(enchants["Gems"][0], "name"))} arrow>
            <img src={getGemIcon(enchants["Gems"][0])} width={15} height={15} style={{ verticalAlign: "middle" }} alt="Socket" />
          </Tooltip>
        </div>,
      );
      socketCount -= 1;
    }
    for (let i = 0; i < socketCount; i++) {
      socket.push(
        <div style={{ display: "inline", marginRight: "5px" }}>
          <Tooltip title={capitalizeFirstLetter(getGemProp(enchants["Gems"][1], "name"))} arrow>
            <img src={getGemIcon(enchants["Gems"][1])} width={15} height={15} style={{ verticalAlign: "middle" }} alt="Socket" />
          </Tooltip>
        </div>,
      );
    }
    socket = <div style={{ verticalAlign: "middle" }}>{socket}</div>;
  }*/
  else if (item.socketedGems) {
    item.socketedGems.forEach(gem => {
      socket.push(
      <div style={{ display: "inline", marginRight: "5px" }}>
        <Tooltip title={capitalizeFirstLetter(getGemProp(gem, "name"))} arrow>
          <img src={getGemIcon(gem, gameType)} width={15} height={15} style={{ verticalAlign: "middle" }} alt="Socket" />
        </Tooltip>
    </div>);
    })
    gemString = "&gems=" + item.socketedGems.join(':');
  }
  /*
  const socket = item.socket ? (
    <div style={{ display: "inline" }}>
      <Tooltip title={capitalizeFirstLetter(getGemProp(enchants["Gems"], "name"))} arrow>
        <img src={socketImage} width={15} height={15} style={{ verticalAlign: "middle" }} alt="Socket" />
      </Tooltip>
    </div>
  ) : null; */

  const enchantCheck = (item) => {
    if (item.slot in enchants) {
      let typo = (
        <Typography variant="subtitle2" wrap="nowrap" display="block" align="left" style={{ fontSize: "12px", color: "#36ed21", paddingRight: 4 }}>
          {enchants[item.slot]}
        </Typography>
      );
      return typo;
    }
    return null;
  };

  if (item.offhandID > 0) {
    itemName = getTranslatedItemName(item.id, currentLanguage, "", gameType) + " & " + getTranslatedItemName(item.offhandID, currentLanguage, "", gameType);
  } else {
    if (isLegendary) itemName = item.effect.name;
    else itemName = getTranslatedItemName(item.id, currentLanguage, "", gameType);
  }

   if (item.suffix) itemName += " " + item.suffix;

  return (
    <Grid item xs={12}>
      <Card
        className={isExclusive? classes.exclusive : isVault ? classes.vault : (!item.isEquipped && gameType === "Retail" && item.slot != "CombinedWeapon") ? classes.notequipped : catalyst ? classes.catalyst : classes.root}
        elevation={0}
        style={{ backgroundColor: "rgba(34, 34, 34, 0.26)" }}
      >
        <CardActionArea disabled={false}>
          <Grid container display="inline-flex" wrap="nowrap" justifyContent="space-between">
            <Grid item xs="auto">
              <CardContent
                style={{
                  padding: "2px 2px 0.4px 2px",
                  display: "inline-flex",
                }}
              >
                <div className="container-ItemCards">
                  <WowheadTooltip type="item" id={item.id} catalyzedID={item.catalyzedID} craftedStats={item.craftedStats} level={item.level} bonusIDS={item.bonusIDS} forg={reforgeID ? reforgeID : 0} gameType={gameType} gems={gemString}>
                    <img
                      alt="img"
                      width={44}
                      height={44}
                      src={getItemIcon(item.id, gameType)}
                      style={{
                        borderRadius: 4,
                        borderWidth: "1px",
                        borderStyle: "solid",
                        borderColor: itemQuality(itemLevel, item.id),
                      }}
                    />
                  </WowheadTooltip>
                  <div style={{ position: "absolute", bottom: "4px", right: "4px", fontWeight: "bold", fontSize: "14px", textShadow: "1px 1px 4px black" }}> {item.level} </div>
                </div>
              </CardContent>
            </Grid>
            <CardContent style={{ padding: 0, width: "100%" }}>
              <Grid item container direction="column" justifyContent="space-around" xs="auto">
                <Grid container item wrap="nowrap" justifyContent="space-between" alignItems="center" style={{ width: "100%" }}>
                  <Grid item xs={12} display="inline">
                    <Typography variant="subtitle2" wrap="nowrap" display="block" align="left" style={{ marginLeft: 4, padding: "1px 0px" }}>
                      <div style={{ color: itemQuality(itemLevel, item.id), lineHeight: "normal" }}>{itemName}</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                        {tertiary}
                        {isExclusive ? <div style={{ fontSize: 10, lineHeight: 1, color: "#CC7102" }}>{t("itemTags.exclusive")}</div> : ""}
                        {tertiary && isVault ? <div style={{ fontSize: 10, lineHeight: 1, marginLeft: 4, marginRight: 4 }}>{"/"}</div> : ""}
                        {isVault ? <div style={{ fontSize: 10, lineHeight: 1, color: "aqua" }}>{t("itemTags.greatvault")}</div> : ""}
                        {(tertiary && tier) || (isVault && tier) ? <div style={{ fontSize: 10, lineHeight: 1, marginLeft: 4, marginRight: 4 }}>{"/"}</div> : ""}
                        {tier}
                        {(tertiary && catalyst) || (isVault && catalyst) || (tier && catalyst) ? <div style={{ fontSize: 10, lineHeight: 1, marginLeft: 4, marginRight: 4 }}>{"/"}</div> : ""}
                        {catalyst}
                        {embellishmentLabel}
                      </div>
                    </Typography>
                  </Grid>
                </Grid>
                <Divider />
                <Grid item container xs={12} display="inline-flex" direction="row" justifyContent="space-between" alignItems="center" wrap="nowrap" style={{ marginTop: 2 }}>
                  <Grid item xs>
                    <div style={{ display: "inline-flex", marginLeft: 4, height: 18, verticalAlign: "middle", alignItems: "center" }}>
                      <Typography variant="subtitle2" display="block" align="left" style={{ fontSize: "12px", lineHeight: "normal" }}>
                        {socket} {/*statString*/} {reforgeText}
                      </Typography>
                    </div>
                  </Grid>
                  <Grid item style={{ display: "inline-flex", alignItems: "center", gap: 2, paddingRight: 4 }}>
                    <CatalyzedFromIndicator catalyzedID={catalyzedID} gameType={gameType} />
                    {enchantCheck(item)}
                  </Grid>
                </Grid>
              </Grid>
            </CardContent>
          </Grid>
        </CardActionArea>
      </Card>
    </Grid>
  );
}
