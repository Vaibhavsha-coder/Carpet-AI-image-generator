import express from "express";
import upload from "../middleware/upload.js";
import { generateImages, getCategories } from "../controllers/generateController.js";

const router = express.Router();

router.get("/categories", getCategories);
router.post("/", upload.single("carpet"), generateImages);

export default router;