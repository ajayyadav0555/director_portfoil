import mongoose from "mongoose";

const media = { url: String, publicId: String };
const list = (fields) => [{ _id: false, ...fields, ...media }];

const homeSchema = new mongoose.Schema(
    {
        projects: list({ title: String, subtitle: String }),
        cards: list({ tag: String, title: String, description: String }),
        approach: { ...media, type: { type: String, enum: ["image", "video"] } },
        set: list({ caption: String, alt: String }),
        spiral: list({ tag: String }),
    },
    { timestamps: true }
);

export default mongoose.model("Home", homeSchema);