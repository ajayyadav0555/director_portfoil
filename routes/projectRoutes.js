import express from "express";
import multer from "multer";

import {
    getProjects,
    createProject,
    updateProject,
    deleteProject,
} from "../controllers/projects.controller.js";

const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 1,
    },
    fileFilter: (req, file, done) => {
        if (!file.mimetype.startsWith("image/")) {
            return done(new Error("Only image files are allowed"));
        }

        done(null, true);
    },
}).single("image");

const receiveImage = (req, res, next) => {
    upload(req, res, (error) => {
        if (!error) return next();

        const message =
            error.code === "LIMIT_FILE_SIZE"
                ? "Image must be less than 5 MB"
                : error.message;

        return res.status(400).json({
            success: false,
            message,
        });
    });
};

router.get("/", getProjects);
router.post("/", receiveImage, createProject);
router.put("/:id", receiveImage, updateProject);
router.delete("/:id", deleteProject);

export default router;