import React from "react";
import makeStyles from "@mui/styles/makeStyles";
import { Card, CardContent, Typography, Grid, Divider, IconButton, Tooltip } from "@mui/material";
import { getTranslatedItemName, buildStatString, buildStatStringSlim,  getItemIcon } from "../../Engine/ItemUtilities";
import { buildPrimGems } from "../../Engine/InterfaceUtilities";
import "./MiniItemCard.css";

import { useTranslation } from "react-i18next";
import { useSelector } from "react-redux";
import CardActionArea from "@mui/material/CardActionArea";
import ItemCardButtonWithMenu from "../GeneralComponents/ItemCardButtonWithMenu";
import { Difference } from "@mui/icons-material";
import FileCopyIcon from "@mui/icons-material/FileCopy";
import WowheadTooltip from "General/Modules/GeneralComponents/WowheadTooltip";
import Item from "../../Items/Item";
import { getTitanDiscName } from "Retail/Engine/EffectFormulas/Generic/PatchEffectItems/TitanDiscBeltData"

import socketImage from "Images/Resources/EmptySocket.png";
import blueSocket from "Images/Resources/socketBlue.png";
import redSocket from "Images/Resources/socketRed.png";
import yellowSocket from "Images/Resources/socketYellow.png";
import shaSocket from "Images/Resources/socketSha.png";


const useStyles = makeStyles({
  root: {
    minWidth: 200,
    borderRadius: 3,
    borderColor: "grey",
    borderWidth: "1px",
  },
  selected: {
    minWidth: 200,
    borderRadius: 3,
    borderColor: "Goldenrod",
    backgroundColor: "#515144",
    borderWidth: "3px",
  },
  catalyst: {
    borderColor: "plum",
    backgroundColor: "#5c4755",
    borderStyle: "dashed",
    minWidth: 200,
  },
  vault: {
    borderColor: "#0288d1",
    minWidth: 200,
    borderStyle: "dashed",
  },
  selectedVault: {
    borderColor: "Goldenrod",
    backgroundColor: "#494a3d",
    minWidth: 200,
    borderStyle: "dashed",
  },
  exclusive: {
    borderColor: "#CC7102",
    minWidth: 200,
    borderStyle: "dashed",
  },
  selectedExclusive: {
    borderColor: "Goldenrod",
    backgroundColor: "#685A4A",
    minWidth: 200,
    borderStyle: "dashed",
  },
  offspec: {
    borderColor: "red",
    backgroundColor: "#544444",
    borderStyle: "solid",
    minWidth: 250,
    height: 52,
  }
});

// This can probably be cleaned up a lot.
// It adds colored tags to the item card, separated by a / where applicable.
const getItemTags: React.FC<{ showTags: any; isVault: boolean; isExclusive: boolean; t: any }> = ({
  showTags,
  isVault,
  isExclusive,
  t,
}) => {
  const tags = [
    { key: "leech",     show: showTags.tertiary,  color: "lime",   label: t("Leech")                  },
    { key: "vault",     show: isVault,             color: "aqua",   label: t("itemTags.greatvault")    },
    { key: "exclusive", show: isExclusive,         color: "orange", label: t("itemTags.exclusive")     },
    { key: "tier",      show: showTags.tier,       color: "yellow", label: t("Tier")                   },
    { key: "catalyst",  show: showTags.catalyst,   color: "plum",   label: t("Catalyst")               },
    { key: "embellishment", show: showTags.embellishment, color: "lightblue", label: "Embellishment"   },
    { key: "effect", show: showTags.effect, color: "goldenrod", label: "Effect"   },
  ].filter((tag) => tag.show);

  return (
    <div style={{ display: "flex", gap: 4 }}>
      {tags.map((tag, index) => (
        <React.Fragment key={tag.key}>
          {index > 0 && (
            <div style={{ fontSize: 10, lineHeight: 1, marginLeft: 4, marginRight: 4 }}>/</div>
          )}
          <div style={{ fontSize: 10, lineHeight: 1, color: tag.color }}>{tag.label}</div>
        </React.Fragment>
      ))}
    </div>
  );
};

/*const GetSockets: React.FC<{ item: Item }> = ({ item}) => {
  if (!item.socket) {
    return null; // No sockets, return null or another default content
  }

  return (
    <div style={{ verticalAlign: "middle" }}>
      {Array.from({ length: item.socket }).map((_, index) => (
        <div key={index} style={{ marginRight: 4, display: "inline" }}>
          <img src={socketImage} width={15} height={15} alt={`Socket ${index + 1}`} />
        </div>
      ))}
    </div>
  );
}; */

const GetSockets: React.FC<{ item: Item, gameType: gameTypes }> = ({ item, gameType }) => {
  let socket = [];
  // Retail sockets: 1-3 Prismatic gems
  if (gameType === "Retail") {
    if (item.id === 228411) {
      const gemData = buildPrimGems(item.selectedOptions || [])
      socket = gemData.socket;

      <div style={{ verticalAlign: "middle" }}>
        {socket}
      </div>
    }
    else {
      
      return (
        <div style={{ verticalAlign: "middle" }}>
          {Array.from({ length: item.socket }).map((_, index) => (
            <div key={index} style={{ marginRight: 4, display: "inline" }}>
              <img src={socketImage} width={15} height={15} alt={`Socket ${index + 1}`} />
            </div>
          ))}
        </div>
      );
    }

  }
  else if (gameType === "Classic") {
    // We probably want some way to tell them what we actually socketed but maybe we'll use tooltip for that.
    if (item.classicSockets) {
      for (let i = 0; i < item.classicSockets.sockets.length; i++) {
        const color: string = item.classicSockets.sockets[i];

        let sock = null;
        if (color === "blue") sock = blueSocket;
        else if (color === "red") sock = redSocket;
        else if (color === "yellow") sock = yellowSocket;
        else if (color === "meta") sock = socketImage;
        else if (color === "prismatic") sock = socketImage;
        else if (color === "cogwheel") sock = socketImage;
        else if (color === "sha") sock = shaSocket;
        socket.push(
          <div style={{ marginRight: 4, display: "inline" }}>
            <img src={sock} width={15} height={15} alt="Socket" />
          </div>,
        );
      }
    }
  }

  return <div style={{ verticalAlign: "middle" }}>{socket}</div>;
}

interface ItemCardProps {
  // Define your prop types here
  itemKey: number;
  item: Item;
  upgradeItem: (item: Item, newItemLevel: number, socketFlag: boolean, vaultFlag: boolean) => void;
  embellishItem: (item: Item, embellishmenName: string) => void;
  setCustomItemOptions: (item: Item, selectedOption: number[]) => void;
  activateItem: (unique: string, active: boolean) => void;
  delete: (unique: string) => void;
  catalyze: (item: Item) => void;
  itemDescription: string;
  // ... other props
}

export default function ItemCard(props: ItemCardProps) {
  const classes = useStyles();
  const { t, i18n } = useTranslation();
  const currentLanguage = i18n.language;
  
  const itemKey: number = props.itemKey;
  const item: Item = props.item;
  const itemLevel: number = item.level;

  const gameType: gameTypes = useSelector((state: any) => state.gameType);
  let statString: string = buildStatStringSlim(item.stats, item.effect, currentLanguage, gameType);
  if (item.flags.includes("DelveBelt")) {
    //statString = getTitanDiscName(item.selectedOptions[0]);
  }
  const itemQuality = item.getQualityColor();
  const deleteActive = item.offhandID === 0;
  
  const showTags: {tier: boolean, tertiary: boolean, catalyst: boolean, reforge: boolean, embellishment: boolean, effect: boolean} = 
                  {tier: item.isTierPiece(),
                    tertiary: ("leech" in item.stats && item.stats.leech !== 0),
                    catalyst: item.isCatalystItem,
                    reforge: item.checkHasFlag("Reforged"),
                    embellishment: item.hasEmbellishment(),
                    effect: item.effect !== ""};


  // Special tags.
  /*
  const tertiary = "leech" in item.stats && item.stats.leech !== 0 ? <div style={{ fontSize: 10, lineHeight: 1, color: "lime" }}>{t("Leech")}</div> : null;
  const tier: any = item.isTierPiece() ? <div style={{ fontSize: 10, lineHeight: 1, color: "yellow" }}>{t("Tier")}</div> : null;
  const catalyst = isCatalystItem ? <div style={{ fontSize: 10, lineHeight: 1, color: "plum" }}>{t("Catalyst")}</div> : null;
  const reforge = item.checkHasFlag("Reforged") ? <div style={{ fontSize: 10, lineHeight: 1, color: "plum" }}>{t("Reforged")}</div> : null;
  */
  //let socket = [];
  const className = (item.active && item.exclusiveItem) ? 'selectedExclusive' : item.exclusiveItem ? 'exclusive' : item.flags.includes('offspecWeapon') ? 'offspec' : item.active && item.vaultItem ? 'selectedVault' : item.active ? 'selected' : item.vaultItem ? 'vault' : 'root';


  // Onyx Annulet
  // Onyx Annulet is no longer supported as part of the UI.
  // Realistically people should just farm better rings.
  /*
  if (item.id === 203460) {
    const gemCombo = props.primGems;
    const gemData = buildPrimGems(gemCombo);
    socket = gemData.socket;
    //gemString = gemData.string;
  } */
  

  const activateItemCard = () => {
    props.activateItem(item.uniqueHash, item.active);
  };

  const deleteItemCard = () => {
    props.delete(item.uniqueHash);
  };

  const catalyseItemCard = () => {
    props.catalyze(item);
  };

  let itemName = "";
  let isVault = item.vaultItem;
  let isExclusive = item.exclusiveItem;

  if (item.offhandID > 0) {
    itemName = getTranslatedItemName(item.id, currentLanguage, "", gameType) + " & " + getTranslatedItemName(item.offhandID, currentLanguage, "", gameType);
  } else {
    itemName = getTranslatedItemName(item.id, currentLanguage, "", gameType);
  }

  if (item.suffix) itemName += " " + item.suffix;

  return (
    <Grid item xs={12} sm={6} md={4} lg={4} xl={3}>
      <div style={{ position: "relative" }}>
        <div style={{ position: "absolute", right: 4, bottom: 0, zIndex: 1, padding: 0 }}>
          <Grid container display="inline-flex" wrap="nowrap" spacing={0} sx={{ verticalAlign: "middle" }}>
            <Grid item>
              <ItemCardButtonWithMenu
                key={itemKey}
                deleteActive={deleteActive}
                deleteItem={deleteItemCard}
                canBeCatalyzed={item.canBeCatalyzed()}
                catalyseItemCard={catalyseItemCard}
                itemLevel={itemLevel}
                upgradeItem={props.upgradeItem}
                embellishItem={props.embellishItem}
                item={item}
                gameType={gameType}
                setCustomItemOptions={props.setCustomItemOptions}
              />
            </Grid>
          </Grid>
        </div>
        <Card
          className={classes[className]}
          elevation={0}
          variant="outlined"
        >
          <CardActionArea onClick={activateItemCard}>
            <Grid container display="inline-flex" wrap="nowrap" justifyContent="space-between">
              <Grid item xs="auto">
                <CardContent
                  style={{
                    padding: "2px 2px 0px 2px",
                    display: "inline-flex",
                  }}
                >
                  <div className="container-MiniItemCards">
                    <WowheadTooltip type={"item"} id={item.id} level={itemLevel} bonusIDS={item.bonusIDS} catalyzedID={item.catalyzedID} craftedStats={item.craftedStats} gameType={gameType}>
                      <img
                        alt="img"
                        width={44}
                        height={44}
                        src={getItemIcon(item.id, gameType)}
                        style={{
                          borderRadius: 4,
                          borderWidth: "1px",
                          borderStyle: "solid",
                          borderColor: itemQuality,
                          zIndex:-1,
                          opacity: 0.999,
                        }}
                      />
                    </WowheadTooltip>
                    <div style={{ position: "absolute", bottom: "4px", right: "4px", fontWeight: "bold", fontSize: "14px", textShadow: "1px 1px 20px black" }}> {itemLevel} </div>
                  </div>
                </CardContent>
              </Grid>
              <Divider orientation="vertical" flexItem />
              <CardContent style={{ padding: 0, width: "100%" }}>
                <Grid item container direction="column" justifyContent="space-around" xs="auto">
                  <Grid container item wrap="nowrap" justifyContent="space-between" alignItems="center" style={{ width: "100%" }}>
                    <Grid item xs={11} display="inline">
                      <Typography variant="subtitle2" display="block" align="left" style={{ marginLeft: 4, padding: "1px 0px" }}>
                        <div
                          style={{
                            color: itemQuality,
                            lineHeight: showTags.tertiary || isVault || showTags.tier || showTags.catalyst ? "normal" : 1.57,
                            fontSize: itemName.length > 29 ? "11px" : "14px",
                            
                          }}
                        >
                          {itemName}
                        </div>
                        {getItemTags({ showTags, isVault, isExclusive, t })}
                      </Typography>
                    </Grid>
                    <Grid
                      item
                      xs={1}
                      style={{
                        display: "inline-flex",
                        justifyContent: "center",
                        visibility: "hidden",
                      }}
                    >
                      <Typography
                        variant="subtitle1"
                        display="inline"
                        align="center"
                        style={{
                          color: "#FFDF14",
                          paddingLeft: "3px",
                          paddingRight: "3px",
                        }}
                      >
                        ""
                      </Typography>
                    </Grid>
                  </Grid>
                  <Divider />
                  <Grid item container xs={12} display="inline-flex" direction="row" justifyContent="space-between" style={{ marginTop: 2 }}>
                    <Grid item xs={11}>
                      <div style={{ display: "inline-flex", marginLeft: 4, height: 15, verticalAlign: "middle" }}>
                        <GetSockets item={item} gameType={gameType} />
                        <Typography variant="subtitle2" display="block" align="left" style={{ fontSize: "12px", lineHeight: "normal" }}>
                          {statString}
                        </Typography>
                      </div>
                    </Grid>
                  </Grid>
                </Grid>
              </CardContent>
            </Grid>
          </CardActionArea>
        </Card>
      </div>
    </Grid>
  );
}
