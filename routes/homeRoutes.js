import express from "express";
import multer from "multer";
import { getHome, updateHome, uploadMedia, deleteMedia } from "../controllers/home.controller.js";

// Mount with: app.use("/home", homeRoutes)
const router = express.Router();

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 50 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, done) =>
        /^(image|video)\//.test(file.mimetype) ? done(null, true) : done(new Error("Only images and videos are allowed")),
}).single("media");

// Turns multer errors into a readable message.
const receiveFile = (req, res, next) =>
    upload(req, res, (error) => {
        if (!error) return next();
        const message = error.code === "LIMIT_FILE_SIZE" ? "File must be less than 50 MB" : error.message;
        return res.status(400).json({ success: false, message });
    });

router.get("/", getHome); // public: the website reads this

// Add your login middleware to these three, e.g. router.put("/", requireAuth, updateHome)
router.put("/", updateHome);
router.post("/media", receiveFile, uploadMedia);
router.delete("/media", deleteMedia);

export default router;