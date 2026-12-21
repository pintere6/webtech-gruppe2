const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

const pool = require("./db");

app.use("/", require("./routes/users"));
app.use("/", require("./routes/services"));
app.use("/", require("./routes/tickets"));
app.use("/", require("./routes/worklogs_ratings"));
app.use("/", require("./routes/recommendations"));

app.listen(3000, () => {
  console.log("Server läuft auf http://localhost:3000");
});