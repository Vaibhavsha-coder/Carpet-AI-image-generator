import fs from "fs";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import Generation from "../models/Generation.js";
import { categories } from "../utils/prompts.js";

// when true, we skip Gemini completely and return fake images
const FAKE_MODE = process.env.FAKE_MODE === "true";

// only create the Gemini client when we really need it
const ai = FAKE_MODE ? null : new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash-image";

// small helper: waits a bit so the loading button looks real
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// makes one image for one category
const generateOne = async (file, categoryKey) => {
  const category = categories[categoryKey];
  if (!category) throw new Error(`Unknown category: ${categoryKey}`);
  // ---------- FAKE MODE: no Gemini, no money ----------
  if (FAKE_MODE) {
    await sleep(1500); // pretend the AI is thinking

    const ext = path.extname(file.originalname) || ".png";
    const fileName = `${Date.now()}-${categoryKey}${ext}`;

    // copy the uploaded carpet into outputs/ as our "generated" image
    fs.copyFileSync(file.path, path.join("outputs", fileName));

    const imageUrl = `/outputs/${fileName}`;

    await Generation.create({
      originalName: file.originalname,
      category: categoryKey,
      prompt: category.prompt,
      imageUrl,
    });

    return { category: categoryKey, label: `${category.label} (fake)`, imageUrl };
  }
  // ---------- end of fake mode ----------
  // Gemini wants the uploaded image as a base64 string
  const imageBase64 = fs.readFileSync(file.path).toString("base64");

  // the actual API call: text prompt + carpet image together
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [
      { text: category.prompt },
      { inlineData: { mimeType: file.mimetype, data: imageBase64 } },
    ],
  });

  // the reply can have text parts and image parts mixed, so find the image
  const parts = response.candidates?.[0]?.content?.parts || [];
  const imagePart = parts.find((p) => p.inlineData);

  if (!imagePart) {
    // no image usually means the request was blocked or the model only replied with text
    const reason = parts.find((p) => p.text)?.text || "Gemini did not return an image";
    throw new Error(`${category.label}: ${reason}`);
  }

  // save the base64 image as a file
  const fileName = `${Date.now()}-${categoryKey}.png`;
  const buffer = Buffer.from(imagePart.inlineData.data, "base64");
  fs.writeFileSync(path.join("outputs", fileName), buffer);

  const imageUrl = `/outputs/${fileName}`;

  await Generation.create({
    originalName: file.originalname,
    category: categoryKey,
    prompt: category.prompt,
    imageUrl,
  });

  return { category: categoryKey, label: category.label, imageUrl };
};

export const getCategories = (req, res) => {
  const list = Object.entries(categories).map(([key, value]) => ({
    key,
    label: value.label,
  }));
  res.json(list);
};

// turns scary long errors into one short sentence
//const friendlyError = (err) => {
 // const msg = err?.message || "";
 // if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
  //  return "Gemini image quota is 0 for this model. Turn on billing or try again later.";
  //}
  //return msg.slice(0, 200);
//};

export const generateImages = async (req, res) => {
  const file = req.file;

  try {
    if (!file) {
      return res.status(400).json({ message: "Please upload a carpet image" });
    }

    const selected = JSON.parse(req.body.categories || "[]");
    if (selected.length === 0) {
      return res.status(400).json({ message: "Select at least one category" });
    }
    if (selected.length > 4) {
      return res.status(400).json({ message: "Max 4 categories at a time" });
    }

    // allSettled: if one image fails, the others still come back
    const outcomes = await Promise.allSettled(
      selected.map((key) => generateOne(file, key))
    );

    const images = outcomes
      .filter((o) => o.status === "fulfilled")
      .map((o) => o.value);
    const errors = outcomes
      .filter((o) => o.status === "rejected")
      .map((o) => o.reason.message);

    res.json({ images, errors });
  } catch (err) {
    console.error("Generate error:", err);
    res.status(500).json({ message: err.message || "Something went wrong" });
  } finally {
    if (file) fs.unlink(file.path, () => {}); // delete the temp upload
  }
};