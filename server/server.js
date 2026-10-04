import "dotenv/config"; // must be first so env vars are ready everywhere
import express from "express";
import cors from "cors";
import connectDB from "./config/db.js";
import generateRoutes from "./routes/generateRoutes.js";

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// lets the browser open generated images, e.g. http://localhost:5000/outputs/abc.png
app.use("/outputs", express.static("outputs"));

app.use("/api/generate", generateRoutes);

app.get("/", (req, res) => res.send("Carpet AI server is running"));

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});