import cloudinary from "../config/cloudinary.js";

export const uploadImage = async (req, res) => {
    let uploadedPublicId = null;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Image is required",
            });
        }

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: "portfolio",
                    resource_type: "image",
                },
                (error, uploaded) => {
                    if (error) reject(error);
                    else resolve(uploaded);
                }
            );

            stream.end(req.file.buffer);
        });

        uploadedPublicId = result.public_id;

        return res.status(200).json({
            success: true,
            image: {
                url: result.secure_url,
                publicId: result.public_id,
            },
        });
    } catch (error) {
        console.error("Image upload error:", error);

        return res.status(500).json({
            success: false,
            message: "Image upload failed",
        });
    }
};


export const deleteImage = async (req, res) => {
    try {
        const { publicId } = req.body;

        if (!publicId) {
            return res.status(400).json({
                success: false,
                message: "Public ID is required",
            });
        }

        // Restrict deletion to this application's image folder.
        if (!publicId.startsWith("portfolio/")) {
            return res.status(403).json({
                success: false,
                message: "Invalid image public ID",
            });
        }

        const result = await cloudinary.uploader.destroy(
            publicId,
            { resource_type: "image" }
        );

        if (result.result !== "ok" && result.result !== "not found") {
            return res.status(500).json({
                success: false,
                message: "Could not delete image",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Image deleted successfully",
        });
    } catch (error) {
        console.error("Image deletion error:", error);

        return res.status(500).json({
            success: false,
            message: "Image deletion failed",
        });
    }
};