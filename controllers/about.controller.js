
import About from "../models/About.js";
import cloudinary from "../config/cloudinary.js";

// GET ABOUT
export const getAbout = async (req, res) => {
    try {
        let about = await About.findOne();

        if (!about) {
            about = await About.create({});
        }

        return res.status(200).json({
            success: true,
            about,
        });
    } catch (error) {
        console.error("getAbout error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};


// UPDATE ABOUT
export const updateAbout = async (req, res) => {
    try {
        const { profileImage, gallery } = req.body;

        const updateData = {};

        if (profileImage !== undefined) {
            updateData.profileImage = profileImage;
        }

        if (gallery !== undefined) {
            if (
                typeof gallery !== "object" ||
                gallery === null ||
                Array.isArray(gallery)
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Gallery must be an object",
                });
            }

            if (gallery.moodboard !== undefined) {
                updateData["gallery.moodboard"] = gallery.moodboard;
            }

            if (gallery.behindTheSet !== undefined) {
                updateData["gallery.behindTheSet"] =
                    gallery.behindTheSet;
            }
        }

        // Get existing document before updating
        let about = await About.findOne();

        if (!about) {
            about = await About.create({});
        }

        // Capture previous Cloudinary public IDs
        const oldImages = {
            profileImage: about.profileImage?.publicId,
            moodboard: about.gallery?.moodboard?.publicId,
            behindTheSet: about.gallery?.behindTheSet?.publicId,
        };

        // Save new image references in MongoDB
        about.set(updateData);

        await about.save();

        // Get new Cloudinary public IDs
        const newImages = {
            profileImage: about.profileImage?.publicId,
            moodboard: about.gallery?.moodboard?.publicId,
            behindTheSet: about.gallery?.behindTheSet?.publicId,
        };

        // Delete replaced images from Cloudinary
        const imagesToDelete = [
            [oldImages.profileImage, newImages.profileImage],
            [oldImages.moodboard, newImages.moodboard],
            [oldImages.behindTheSet, newImages.behindTheSet],
        ];

        for (const [oldPublicId, newPublicId] of imagesToDelete) {
            if (
                oldPublicId &&
                oldPublicId !== newPublicId &&
                oldPublicId.startsWith("portfolio/")
            ) {
                try {
                    const result = await cloudinary.uploader.destroy(
                        oldPublicId,
                        { resource_type: "image" }
                    );

                    console.log(
                        `Old image deletion (${oldPublicId}):`,
                        result.result
                    );
                } catch (deleteError) {
                    console.error(
                        "Cloudinary old image deletion failed:",
                        oldPublicId,
                        deleteError
                    );
                }
            }
        }

        return res.status(200).json({
            success: true,
            message: "About updated successfully",
            about,
        });

    } catch (error) {
        console.error("updateAbout error:", error);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
        });
    }
};
