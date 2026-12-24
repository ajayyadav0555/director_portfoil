
import mongoose from "mongoose";

const workSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        category: {
            type: String,
            required: true,
            enum: [
                "Web and App",
                "On-set",
                "Virtual",
                "Strategy and Content",
                "Social",
            ],
        },

        type: {
            type: String,
            trim: true,
            default: "",
        },

        description: {
            type: String,
            trim: true,
            default: "",
        },

        alt: {
            type: String,
            trim: true,
            default: "",
        },

        href: {
            type: String,
            trim: true,
            default: "/work",
        },

        image: {
            type: String,
            required: true,
        },

        publicId: {
            type: String,
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

const Work = mongoose.model("Work", workSchema);

export default Work;
