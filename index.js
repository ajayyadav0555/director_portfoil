import express from "express";
import cors from "cors"
import "dotenv/config";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import contactRoutes from "./routes/contact.routes.js";
import connectDB from "./config/db.js";
import aboutRoutes from "./routes/aboutRoutes.js";
import imageRoutes from "./routes/imageRoutes.js";
import homeRoutes from "./routes/homeRoutes.js";
import projectRoutes from "./routes/projectRoutes.js";
const app = express()


app.set("trust proxy", 1);

const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:3001",
    "https://director-portfoil.vercel.app",
    process.env.FRONTEND_URL,
].filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin || allowedOrigins.includes(origin)) {
                return callback(null, true);
            }

            return callback(new Error(`CORS blocked origin: ${origin}`));
        },
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        credentials: true,
    })
);


app.disable("x-powered-by");
app.use(
    cors({
        origin: allowedOrigins,
        methods: ["POST", "GET"],
        allowedHeaders: ["Content-Type"],
        // credentials: true,
    })
)


app.use(helmet());

app.use(express.json({ limit: "10kb" }));

await connectDB();

const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 20,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many requests. Please try again later.",
    },
});

app.get("/health", (req, res) => {
    res.send("health")
})

app.use("/api/about", aboutRoutes);

app.use("/api/images", imageRoutes);
app.use("/api/projects", projectRoutes);

app.use(
    "/api/contact",
    contactLimiter,
    contactRoutes
);

app.use("/api/home", homeRoutes);



app.use((err, req, res, next) => {
    if (res.headersSent) {
        return next(err);
    }

    if (err instanceof SyntaxError && err.status === 400) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON.",
        });
    }

    return res.status(500).json({
        success: false,
        message: "Internal server error.",
    });
});

const PORT = process.env.PORT || 4001;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});