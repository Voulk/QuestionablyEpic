import React, { useMemo, useState } from "react";
import { rootStyles } from "./PanelStyles";
import { Typography, Grid, ToggleButton, ToggleButtonGroup } from "@mui/material";
import ItemUpgradeCard from "./ItemUpgradeCard";
import "./Panels.css";
import { useTranslation } from "react-i18next";
import { getDifferentialByID } from "../../../Engine/ItemUtilities";
import AccordionDetails from "@mui/material/AccordionDetails";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { getTranslatedSlotName } from "locale/slotsLocale";
import UFAccordion from "./ufComponents/ufAccordian";
import UFAccordionSummary from "./ufComponents/ufAccordianSummary";
import makeStyles from "@mui/styles/makeStyles";
import {
  filterUpgradeItems,
  sortByScoreDescending,
  buildSlotGroups,
  buildSourceGroups,
} from "./slotPanelUtils";

const useToolbarStyles = makeStyles({
  toolbar: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 8,
    padding: "8px 10px",
    borderRadius: 10,
    background: "linear-gradient(180deg, rgba(28, 31, 38, 0.96) 0%, rgba(20, 23, 29, 0.98) 100%)",
    border: "1px solid rgba(255, 255, 255, 0.08)",
  },
  label: {
    color: "rgba(255, 255, 255, 0.78)",
    marginRight: 8,
  },
  toggleGroup: {
    background: "rgba(255, 255, 255, 0.04)",
    borderRadius: 8,
  },
  toggle: {
    color: "rgba(255, 255, 255, 0.72)",
    borderColor: "rgba(255, 255, 255, 0.12) !important",
    textTransform: "none",
    padding: "4px 12px",
    "&.Mui-selected": {
      color: "#F2BF59",
      backgroundColor: "rgba(242, 191, 89, 0.12)",
      borderColor: "rgba(242, 191, 89, 0.35) !important",
    },
    "&.Mui-selected:hover": {
      backgroundColor: "rgba(242, 191, 89, 0.18)",
    },
  },
  count: {
    color: "rgba(255, 255, 255, 0.55)",
  },
});

const iconReturn = (slot, spec) => {
  switch (spec) {
    case "Restoration Druid":
    case "Restoration Druid Classic":
      return require("Images/UpgradeFinderIcons/Leather/" + slot + ".jpg");
    case "Mistweaver Monk":
    case "Mistweaver Monk Classic":
      return require("Images/UpgradeFinderIcons/Leather/" + slot + ".jpg");
    case "Holy Paladin":
    case "Holy Paladin Classic":
      return require("Images/UpgradeFinderIcons/Plate/" + slot + ".jpg");
    case "Restoration Shaman":
    case "Preservation Evoker":
    case "Restoration Shaman Classic":
      return require("Images/UpgradeFinderIcons/Mail/" + slot + ".jpg");
    case "Holy Priest":
    case "Holy Priest Classic":
    case "Discipline Priest":
    case "Discipline Priest Classic":
      return require("Images/UpgradeFinderIcons/Cloth/" + slot + ".jpg");
    default:
      return [-1];
  }
};

function ItemGrid({ items, itemDifferentials }) {
  return (
    <Grid xs={12} container spacing={1}>
      {items.map((item, index) => (
        <ItemUpgradeCard
          key={`${item.item}-${item.level}-${item.dropType || "x"}-${index}`}
          item={item}
          itemDifferential={getDifferentialByID(itemDifferentials, item.item, item.level)}
          slotPanel={true}
        />
      ))}
    </Grid>
  );
}

function GroupAccordions({ groups, getTitle, getIcon, itemDifferentials }) {
  return groups.map((group, i) => (
    <UFAccordion
      key={(group.key || group.labelKey) + "-accordion-" + i}
      elevation={0}
      style={{ backgroundColor: "rgba(255, 255, 255, 0.12)" }}
    >
      <UFAccordionSummary
        expandIcon={<ExpandMoreIcon />}
        aria-controls={`panel-${group.key}-content`}
        id={`panel-${group.key}-header`}
        style={{ verticalAlign: "middle", ...(getIcon ? {} : { paddingLeft: 12 }) }}
      >
        {getIcon ? (
          <img
            src={getIcon(group)}
            height={30}
            width={30}
            alt=""
            style={{ borderRadius: 4, border: "1px solid rgba(255, 255, 255, 0.12)", marginRight: 8 }}
          />
        ) : null}
        <Typography align="center" variant="h6" noWrap color="primary">
          {getTitle(group)} - {group.items.length} Upgrades
        </Typography>
      </UFAccordionSummary>
      <AccordionDetails style={{ backgroundColor: "#191c23" }}>
        <ItemGrid items={group.items} itemDifferentials={itemDifferentials} />
      </AccordionDetails>
    </UFAccordion>
  ));
}

export default function SlotsContainer(props) {
  const classes = rootStyles();
  const toolbarClasses = useToolbarStyles();
  const { t, i18n } = useTranslation();
  const currentLanguage = i18n.language;
  const itemDifferentials = props.itemDifferentials;
  const spec = props.spec;
  const itemTypesEnabled = props.playerSettings?.itemTypes || ["Drop", "Upgraded", "Bonus Roll"];
  const [groupBy, setGroupBy] = useState("none");

  const upgrades = useMemo(() => {
    return sortByScoreDescending(filterUpgradeItems(itemDifferentials, itemTypesEnabled));
  }, [itemDifferentials, itemTypesEnabled]);

  const slotGroups = useMemo(() => (groupBy === "slot" ? buildSlotGroups(upgrades) : []), [groupBy, upgrades]);
  const sourceGroups = useMemo(() => (groupBy === "source" ? buildSourceGroups(upgrades) : []), [groupBy, upgrades]);

  const handleGroupBy = (_event, next) => {
    if (next !== null) setGroupBy(next);
  };

  const sourceLabel = (key) => {
    if (key === "Raid") return t("Raid");
    if (key === "Dungeon") return t("Dungeon");
    if (key === "Crafted") return t("UpgradeFinder.Crafted");
    if (key === "Delves") return t("UpgradeFinder.Delves");
    return key;
  };

  let content = null;
  if (groupBy === "slot") {
    content = (
      <GroupAccordions
        groups={slotGroups}
        itemDifferentials={itemDifferentials}
        getTitle={(group) => getTranslatedSlotName(group.labelKey, currentLanguage)}
        getIcon={(group) => iconReturn(group.iconSlot, spec)}
      />
    );
  } else if (groupBy === "source") {
    content = (
      <GroupAccordions
        groups={sourceGroups}
        itemDifferentials={itemDifferentials}
        getTitle={(group) => sourceLabel(group.key)}
      />
    );
  } else {
    content = <ItemGrid items={upgrades} itemDifferentials={itemDifferentials} />;
  }

  return (
    <div className={classes.root}>
      <div className={toolbarClasses.toolbar}>
        <Typography variant="body2" className={toolbarClasses.count}>
          {upgrades.length} {t("UpgradeFinder.UpgradesCount")}
        </Typography>
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap" }}>
          <Typography variant="body2" className={toolbarClasses.label}>
            {t("UpgradeFinder.GroupBy")}
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            value={groupBy}
            onChange={handleGroupBy}
            className={toolbarClasses.toggleGroup}
            aria-label={t("UpgradeFinder.GroupBy")}
          >
            <ToggleButton value="none" className={toolbarClasses.toggle}>
              {t("UpgradeFinder.GroupNone")}
            </ToggleButton>
            <ToggleButton value="slot" className={toolbarClasses.toggle}>
              {t("UpgradeFinder.GroupSlot")}
            </ToggleButton>
            <ToggleButton value="source" className={toolbarClasses.toggle}>
              {t("UpgradeFinder.GroupSource")}
            </ToggleButton>
          </ToggleButtonGroup>
        </div>
      </div>
      <Grid container spacing={1}>
        <Grid item xs={12}>
          {content}
        </Grid>
      </Grid>
    </div>
  );
}
