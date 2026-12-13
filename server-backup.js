const express = require("express");
const app = express();

app.use(express.json());
app.use(express.static("public"));

app.get("/api/status", (req, res) => {
  res.json({
    name: "RAEES AI",
    status: "ONLINE",
    message: "Your personal assistant is ready."
  });
});

app.listen(3000, "0.0.0.0", () => {
  console.log("RAEES AI running on port 3000");
});

