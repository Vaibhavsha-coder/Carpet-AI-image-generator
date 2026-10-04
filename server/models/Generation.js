import mongoose from "mongoose";

const generationSchema = new mongoose.Schema(
  {
    originalName: String,
    category: String,
    prompt: String,
    imageUrl: String,
  },
  { timestamps: true }
);

export default mongoose.model("Generation", generationSchema);