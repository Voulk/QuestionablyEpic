import { Grid, Paper, Typography } from "@mui/material";

export default function MessageOfTheDay({ gameType = "Retail" }) {
  //prettier-ignore
  const messageOfTheDay: string[] = gameType === "Retail" ?
   [
    "QE is updated for 12.1."
  ] : gameType === "Classic" ?
  [
    "The Siege of Orgrimmar update is now live. Please report any bugs you find to the QE Live Discord.",
  ] : [
    "QE Forever is now live for Resto Druid in an Alpha state. Please report any bugs to the QE discord. Some portions might still be missing and you should treat everything as preliminary."
  ]
;
  if (messageOfTheDay.length === 0) return;
  return (
    
  <div style={{ position: "relative", paddingTop: "12px" }}>
    <div
      style={{
        position: "absolute",
        top: "0.2em",
        left: 16,
        backgroundColor: "#424242", 
        padding: "0 4px",
        fontWeight: "bold",
        color: "#EFB73E",
        fontSize: "0.9rem",
        textTransform: "uppercase",
        letterSpacing: "0.5px",
      }}
    >
      The Latest
    </div>

    <Paper
      elevation={0}
      style={{
        border: "1.5px solid goldenrod",
        borderRadius: "5px",
        padding: "16px 20px"
      }}
        
    >
      <Grid container spacing={1}>
        {messageOfTheDay.map((key, i) => (
          <Grid item xs={12} key={i}>
            <Typography style={{ lineHeight: 1.5 }} align="left" variant="body1">
              {key}
            </Typography>
          </Grid>
        ))}
      </Grid>
    </Paper>
  </div>
  );
}
