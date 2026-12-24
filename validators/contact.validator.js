
import { z } from "zod";

const workOptions = [
    "web",
    "onset",
    "virtual",
    "dna",
    "writing",
    "social",
    "unsure",
];

const durationOptions = [
    "month",
    "1-3",
    "later",
    "flex",
];

export const contactValidator = z.object({
    name: z.string()
        .trim()
        .min(2, "Name must be at least 2 characters.")
        .max(80),

    brand: z.string()
        .trim()
        .min(1, "Brand name is required.")
        .max(150),

    email: z.string()
        .trim()
        .email("Please enter a valid email address.")
        .max(254),

    number: z.string()
        .trim()
        .max(25)
        .refine((value) => {
            if (!value) return true;

            if (!/^\+?[0-9\s\-()]+$/.test(value)) {
                return false;
            }

            const digits = value.replace(/\D/g, "");

            return digits.length >= 7 && digits.length <= 15;
        }, "Please enter a valid WhatsApp number."),

    work: z.array(z.enum(workOptions))
        .min(1, "Please select at least one service.")
        .max(workOptions.length),

    duration: z.enum(durationOptions),

    brandNote: z.string()
        .trim()
        .min(10, "Please share at least 10 characters.")
        .max(3000),

    consent: z.literal(true),
}).strict();
