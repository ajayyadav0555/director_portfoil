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
        fileSize: 50 * 1024 * 1024,
        files: 1,
    },
    fileFilter: (req, file, done) => {
        if (!/^(image|video)\//.test(file.mimetype)) {
            return done(new Error("Only images and videos are allowed"));
        }

        done(null, true);
    },
}).single("image"); // the frontend sends videos under this name too

const receiveFile = (req, res, next) => {
    upload(req, res, (error) => {
        let message = "";

        if (error) {
            message = error.code === "LIMIT_FILE_SIZE" ? "File must be less than 50 MB" : error.message;
        } else if (req.file?.mimetype.startsWith("image/") && req.file.size > 10 * 1024 * 1024) {
            message = "Image must be less than 10 MB";
        }

        if (!message) return next();

        return res.status(400).json({
            success: false,
            message,
        });
    });
};

router.get("/", getProjects);
router.post("/", receiveFile, createProject);
router.put("/:id", receiveFile, updateProject);
router.delete("/:id", deleteProject);

export default router;