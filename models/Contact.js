
import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            minlength: 2,
            maxlength: 80,
        },

        brand: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150,
        },

        email: {
            type: String,
            required: true,
            trim: true,
            lowercase: true,
            maxlength: 254,
        },

        number: {
            type: String,
            default: "",
            trim: true,
            maxlength: 25,
        },

        work: {
            type: [{
                type: String,
                enum: [
                    "web",
                    "onset",
                    "virtual",
                    "dna",
                    "writing",
                    "social",
                    "unsure",
                ],
            }],
            required: true,
            validate: {
                validator: (value) => value.length > 0,
                message: "Please select at least one service.",
            },
        },

        duration: {
            type: String,
            required: true,
            enum: ["month", "1-3", "later", "flex"],
        },

        brandNote: {
            type: String,
            required: true,
            trim: true,
            minlength: 10,
            maxlength: 3000,
        },

        consent: {
            type: Boolean,
            required: true,
            validate: {
                validator: (value) => value === true,
                message: "Consent is required.",
            },
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

const Contact = mongoose.model("Contact", contactSchema);

export default Contact;
