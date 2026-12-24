import mongoose from "mongoose";
import Contact from "../models/Contact.js";

const WORK = ["web", "onset", "virtual", "dna", "writing", "social", "unsure"];
const DURATIONS = ["month", "1-3", "later", "flex"];
const FIELDS = ["name", "brand", "email", "number", "work", "duration", "brandNote", "consent"];

// Stops characters like ( or * in the search box being read as regex.
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Only these fields can be written, whatever else the request sends.
const pickFields = (body = {}) =>
    Object.fromEntries(FIELDS.filter((key) => body[key] !== undefined).map((key) => [key, body[key]]));

const handleError = (res, label, error) => {
    console.log(`${label} error`, error);
    if (error.name === "ValidationError" || error.name === "CastError") {
        return res.status(400).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: "Internal server error" });
};

const badId = (res) => res.status(400).json({ success: false, message: "Invalid id" });
const notFound = (res) => res.status(404).json({ success: false, message: "Enquiry not found" });

// GET /contact?page=1&limit=25&search=&work=&duration=
export const allUsers = async (req, res) => {
    try {
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
        const { work, duration } = req.query;
        const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 100) : "";

        const filter = {};
        if (WORK.includes(work)) filter.work = work;
        if (DURATIONS.includes(duration)) filter.duration = duration;
        if (search) {
            const match = { $regex: escapeRegex(search), $options: "i" };
            filter.$or = [{ name: match }, { brand: match }, { email: match }, { number: match }];
        }

        const [users, total] = await Promise.all([
            Contact.find(filter)
                .select("-password")
                .sort({ createdAt: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            Contact.countDocuments(filter),
        ]);

        const pages = Math.max(Math.ceil(total / limit), 1);
        return res.status(200).json({ success: true, users, total, page, pages });
    } catch (error) {
        return handleError(res, "allUsers", error);
    }
};

// GET /contact/stats
export const userStats = async (req, res) => {
    try {
        const [total, soon, emails, services] = await Promise.all([
            Contact.countDocuments(),
            Contact.countDocuments({ duration: "month" }),
            Contact.aggregate([{ $group: { _id: { $toLower: "$email" } } }, { $count: "count" }]),
            Contact.aggregate([{ $unwind: "$work" }, { $group: { _id: "$work", count: { $sum: 1 } } }]),
        ]);

        return res.status(200).json({
            success: true,
            total,
            soon,
            people: emails[0]?.count ?? 0,
            byWork: Object.fromEntries(services.map((s) => [s._id, s.count])),
        });
    } catch (error) {
        return handleError(res, "userStats", error);
    }
};

// GET /contact/:id
export const getUser = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
        const user = await Contact.findById(req.params.id).select("-password");
        if (!user) return notFound(res);
        return res.status(200).json({ success: true, user });
    } catch (error) {
        return handleError(res, "getUser", error);
    }
};

// POST /contact
export const createUser = async (req, res) => {
    try {
        const user = await Contact.create(pickFields(req.body));
        return res.status(201).json({ success: true, user });
    } catch (error) {
        return handleError(res, "createUser", error);
    }
};

// PUT /contact/:id
export const updateUser = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
        const user = await Contact.findByIdAndUpdate(req.params.id, pickFields(req.body), {
            new: true,
            runValidators: true,
        }).select("-password");
        if (!user) return notFound(res);
        return res.status(200).json({ success: true, user });
    } catch (error) {
        return handleError(res, "updateUser", error);
    }
};

// DELETE /contact/:id
export const deleteUser = async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) return badId(res);
        const user = await Contact.findByIdAndDelete(req.params.id);
        if (!user) return notFound(res);
        return res.status(200).json({ success: true });
    } catch (error) {
        return handleError(res, "deleteUser", error);
    }
};