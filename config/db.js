
import mongoose from "mongoose";
import "dotenv/config";

const MONGODB_URI = process.env.MONGO_URI;

if (!MONGODB_URI) {
    throw new Error("Please add your Mongo URI to .env");
}


const connectDB = async () => {
    try {
        const connection = await mongoose.connect(MONGODB_URI);

        console.log(
            `MongoDB connected: ${connection.connection.host}`
        );

    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

export default connectDB;
