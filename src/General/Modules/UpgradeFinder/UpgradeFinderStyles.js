import makeStyles from "@mui/styles/makeStyles";

const commonTabStyles = {
  textShadow: "3px 3px 4px black",
  backgroundRepeat: "no-repeat",
  backgroundSize: "100% 100%",
  color: "#fff",
  backgroundPosition: "center",
  fontSize: "1.1rem",
  position: "relative",
  overflow: "hidden",
  transition: "filter 160ms ease, opacity 160ms ease",
  opacity: 0.82,
  "&:not(:last-of-type)::after": {
    content: '""',
    position: "absolute",
    top: 8,
    bottom: 8,
    right: 0,
    width: 1,
    background: "rgba(255, 255, 255, 0.28)",
    boxShadow: "0 0 0 1px rgba(0, 0, 0, 0.16)",
    pointerEvents: "none",
  },
  "&.Mui-selected": {
    opacity: 1,
    filter: "saturate(1.08) brightness(1.05)",
  },
  "&:hover": {
    opacity: 0.94,
    filter: "brightness(1.04)",
  },
};

const commonHeadertyles = {
  margin: "auto",
  display: "block",
  justifyContent: "center",
};

export const UpgradeFinderStyles = makeStyles((theme) => ({
  root: {
    justifyContent: "center",
    display: "block",
    marginLeft: "auto",
    marginRight: "auto",
    flexGrow: 1,
    maxWidth: "70%",
  },
  panel: {
    flexGrow: 1,
    backgroundColor: "#323232",
    display: "flex",
    borderRadius: "0px 0px 4px 4px",
  },
  tabs: {
    borderRight: `1px solid ${theme.palette.divider}`,
  },
  reportTabShell: {
    background: "linear-gradient(180deg, rgba(12, 14, 18, 0.96) 0%, rgba(22, 25, 32, 0.92) 100%)",
    borderRadius: "12px 12px 0 0",
    border: "1px solid rgba(255, 255, 255, 0.12)",
    overflow: "hidden",
  },
  reportTabs: {
    borderRadius: "12px 12px 0 0",
  },
  raidHeaderStyle: {
    backgroundImage: `url(${require("Images/Bosses/VenomousAbyssRaid.jpg")})`,
    ...commonTabStyles,
  },
  classicRaidHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Classic/RaidHeader.jpg")})`,
    ...commonTabStyles,
    borderRadius: "4px 0px 0px 4px",
  },
  mythicPlusHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Bosses/DungeonsIconSeasonTwo.png")})`,
    ...commonTabStyles,
  },
  dungeonBCPlusHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Classic/DungeonHeader.jpg")})`,
    ...commonTabStyles,
  },
  pvpHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Bosses/PVPHeader.png")})`,
    ...commonTabStyles,
  },
  pvpBCHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Classic/PVP/PVPHeader.jpg")})`,
    ...commonTabStyles,
  },
  worldBossHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Bosses/WorldBosses.png")})`,
    ...commonTabStyles,
  },
  slotsHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Bosses/AllSlots.png")})`,
    ...commonTabStyles,
    borderRadius: "0px 4px 4px 0px",
  },
  delvesHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Bosses/PanelDelves.png")})`,
    ...commonTabStyles,
    borderRadius: "0px 4px 4px 0px",
  },
  craftedHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Bosses/PanelCrafts.png")})`,
    ...commonTabStyles,
    borderRadius: "0px 4px 4px 0px",
  },
  slotsBCHeaderStyle: {
    backgroundImage: `url(${require("../../../Images/Classic/SlotsHeader.jpg")})`,
    ...commonTabStyles,
    borderRadius: "0px 4px 4px 0px",
  },

  header: {
    [theme.breakpoints.down("md")]: {
      ...commonHeadertyles,
      width: "90%",
      marginTop: 44,
    },
    [theme.breakpoints.up("sm")]: {
      ...commonHeadertyles,
      width: "85%",
      marginTop: 24,
    },
    [theme.breakpoints.up("md")]: {
      ...commonHeadertyles,
      // marginTop: 32,
      width: "85%",
    },
    [theme.breakpoints.up("lg")]: {
      ...commonHeadertyles,
      // marginTop: 32,
      width: "70%",
    },
  },
}));
