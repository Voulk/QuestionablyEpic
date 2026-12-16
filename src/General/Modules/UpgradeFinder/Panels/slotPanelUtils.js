const EXCLUDED_INSTANCES = [748, 749, 750, 751, 321, 752];

const SLOT_LIST = [
  { slot: "Head", label: "head" },
  { slot: "Neck", label: "neck" },
  { slot: "Shoulder", label: "shoulder" },
  { slot: "Back", label: "back" },
  { slot: "Chest", label: "chest" },
  { slot: "Wrist", label: "wrists" },
  { slot: "Hands", label: "hands" },
  { slot: "Waist", label: "waist" },
  { slot: "Legs", label: "legs" },
  { slot: "Feet", label: "feet" },
  { slot: "Finger", label: "finger" },
  { slot: "Trinket", label: "trinket" },
  { slot: "AllMainhands", label: "weapons" },
  { slot: "Offhands", label: "offhands" },
];

const SOURCE_ORDER = ["Raid", "Dungeon", "Crafted", "Delves"];

function matchesDropType(item, itemTypesEnabled) {
  if (!item.dropType) return true;
  const dropTypes = {
    drop: itemTypesEnabled.includes("Drop"),
    bonus: itemTypesEnabled.includes("Bonus Roll"),
    max: itemTypesEnabled.includes("Upgraded"),
  };
  return dropTypes[item.dropType] !== false;
}

function isIncludedSource(item) {
  if (!("source" in item)) return false;
  if (EXCLUDED_INSTANCES.includes(item.source.instanceId)) return false;
  if (item.source.encounterId === 249) return false;
  return true;
}

function matchesSlot(item, slot) {
  if (slot === "AllMainhands") {
    return item.slot === "1H Weapon" || item.slot === "2H Weapon";
  }
  if (slot === "Offhands") {
    return item.slot === "Holdable" || item.slot === "Offhand" || item.slot === "Shield";
  }
  return item.slot === slot;
}

export function getSlotList() {
  return SLOT_LIST;
}

export function sortByScoreDescending(items) {
  return [...items].sort((a, b) => (a.score < b.score ? 1 : -1));
}

/** Positive-score upgrades that pass item-type and source exclusions. */
export function filterUpgradeItems(itemList, itemTypesEnabled = ["Drop", "Upgraded", "Bonus Roll"]) {
  return itemList.filter((item) => {
    if (!(item.score > 0)) return false;
    if (!matchesDropType(item, itemTypesEnabled)) return false;
    if (!isIncludedSource(item)) return false;
    return true;
  });
}

export function filterItemListBySlot(itemList, slot, itemTypesEnabled) {
  return itemList.filter((item) => {
    if (!matchesDropType(item, itemTypesEnabled)) return false;
    if (!isIncludedSource(item)) return false;
    return matchesSlot(item, slot);
  });
}

export function getSlotGroupKey(item) {
  if (item.slot === "1H Weapon" || item.slot === "2H Weapon") return "AllMainhands";
  if (item.slot === "Holdable" || item.slot === "Offhand" || item.slot === "Shield") return "Offhands";
  return item.slot;
}

/**
 * Build accordion groups ordered by each group's top upgrade score.
 * @param {Array} items already filtered/sorted upgrades
 * @param {Array<{key: string, label: string, iconSlot?: string}>} groupDefs
 * @param {(item) => string} getKey
 */
export function buildOrderedGroups(items, groupDefs, getKey) {
  const buckets = {};
  groupDefs.forEach((def) => {
    buckets[def.key] = [];
  });

  items.forEach((item) => {
    const key = getKey(item);
    if (buckets[key]) buckets[key].push(item);
  });

  return groupDefs
    .map((def) => {
      const groupItems = sortByScoreDescending(buckets[def.key] || []);
      const topScore = groupItems.length ? groupItems[0].score : -Infinity;
      return { ...def, items: groupItems, topScore };
    })
    .filter((group) => group.items.length > 0)
    .sort((a, b) => (a.topScore < b.topScore ? 1 : -1));
}

export function buildSlotGroups(items) {
  const defs = SLOT_LIST.map((entry) => ({
    key: entry.slot,
    labelKey: entry.label,
    iconSlot: entry.slot,
  }));
  return buildOrderedGroups(items, defs, getSlotGroupKey);
}

export function buildSourceGroups(items) {
  const present = new Set(items.map((item) => item.dropLoc).filter(Boolean));
  const keys = [
    ...SOURCE_ORDER.filter((key) => present.has(key)),
    ...[...present].filter((key) => !SOURCE_ORDER.includes(key)).sort(),
  ];
  const defs = keys.map((key) => ({ key, label: key }));
  return buildOrderedGroups(items, defs, (item) => item.dropLoc);
}
