import { randomUUID } from "crypto";
import cloudinary from "../config/cloudinary.js";
import Home from "../models/home.js";

// Number of items each list on the home page needs.
const SIZES = { projects: 6, cards: 4, set: 6, spiral: 8 };

// Only files in these places may be deleted. "home-approach-" covers videos uploaded earlier.
const canDelete = (publicId) =>
    typeof publicId === "string" && (publicId.startsWith("portfolio/") || publicId.startsWith("home-approach-"));

// Every public id used anywhere in a home document.
const idsIn = (home) =>
    new Set(
        [...Object.keys(SIZES).flatMap((key) => home?.[key] ?? []), home?.approach]
            .map((item) => item?.publicId)
            .filter(Boolean)
    );

// Cloudinary needs the file type to delete it, so try image first, then video.
const destroy = async (publicId) => {
    for (const resource_type of ["image", "video"]) {
        const { result } = await cloudinary.uploader.destroy(publicId, { resource_type, invalidate: true });
        if (result === "ok") return;
    }
};

// A failed delete is logged but never fails the request.
const destroyAll = async (publicIds) => {
    const results = await Promise.allSettled(publicIds.filter(canDelete).map(destroy));
    results.filter((r) => r.status === "rejected").forEach((r) => console.error("Cloudinary delete error:", r.reason));
};

export const getHome = async (req, res) => {
    try {
        console.log("recheag get req")
        const home = await Home.findOne().lean();
        return res.status(200).json({ success: true, home });
    } catch (error) {
        console.error("Get home error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const updateHome = async (req, res) => {
    try {
        const body = req.body ?? {};
        const complete = Object.entries(SIZES).every(([key, size]) => Array.isArray(body[key]) && body[key].length === size);
        if (!complete || !body.approach?.url) {
            return res.status(400).json({ success: false, message: "Some home page sections are missing" });
        }

        const { projects, cards, approach, set, spiral } = body;

        // Returns the document as it was before this update.
        const previous = await Home.findOneAndUpdate(
            {},
            { projects, cards, approach, set, spiral },
            { new: false, upsert: true, runValidators: true }
        ).lean();
        const home = await Home.findOne().lean();

        // Saved successfully, so remove the files that are no longer used.
        const stillUsed = idsIn(home);
        await destroyAll([...idsIn(previous)].filter((id) => !stillUsed.has(id)));

        return res.status(200).json({ success: true, home });
    } catch (error) {
        console.error("Update home error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const uploadMedia = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ success: false, message: "Image or video is required" });
        }

        const isVideo = req.file.mimetype.startsWith("video/");
        if (!isVideo && req.file.size > 5 * 1024 * 1024) {
            return res.status(400).json({ success: false, message: "Image must be less than 5 MB" });
        }

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                { public_id: `portfolio/home/${randomUUID()}`, resource_type: isVideo ? "video" : "image" },
                (error, uploaded) => (error ? reject(error) : resolve(uploaded))
            );
            stream.end(req.file.buffer);
        });

        return res.status(200).json({
            success: true,
            image: { url: result.secure_url, publicId: result.public_id },
        });
    } catch (error) {
        console.error("Home upload error:", error);
        return res.status(500).json({ success: false, message: "Upload failed" });
    }
};

// Used to clean up new uploads when a save fails.
export const deleteMedia = async (req, res) => {
    try {
        const publicId = req.body?.publicId;
        if (!canDelete(publicId)) {
            return res.status(403).json({ success: false, message: "Invalid public ID" });
        }

        const home = await Home.findOne().lean();
        if (idsIn(home).has(publicId)) {
            return res.status(409).json({ success: false, message: "This file is in use on the home page" });
        }

        await destroy(publicId);
        return res.status(200).json({ success: true });
    } catch (error) {
        console.error("Home delete error:", error);
        return res.status(500).json({ success: false, message: "Delete failed" });
    }
};