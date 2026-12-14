
export function getItemSet(id: number, pieces: number) {
  let effects = [];
  let temp = itemSets.filter(function (set) {
    return set.id === id;
  });

  if (temp.length > 0) {
    for (const [bonus, effectid] of Object.entries(temp[0].setBonuses)) {
      //console.log("Getting bonuss" + bonus + ". ID: " + effectid + ". Pieces: " + pieces);
      if (pieces >= Number(bonus)) effects.push({type: "set bonus", name: effectid});//{type: 'set bonus', name: effectid, class: temp[0].class});
    }
    console.log(JSON.stringify(effects));
    return effects;
  }
  else return [];
}

type ItemSetData = {
  id: number;
  class: string;
  setBonuses: { [key: number]: string };
} 

export const itemSets: ItemSetData[] = [
  // 
{
    id: 1667,
    class: "Restoration Druid",
    setBonuses: { // T0.5 set
      2: "Druid T05-2", 
      3: "Druid T05-3",
      4: "Druid T05-4",
      5: "Druid T05-5",
      6: "Druid T05-6", 
    },
  },
  {
    id: 2112,
    class: "Restoration Druid",
    setBonuses: { // T0.5 set
      2: "Druid T1-2", 
      3: "Druid T1-3",
      4: "Druid T1-4",
      5: "Druid T1-5",
    },
  },
];
