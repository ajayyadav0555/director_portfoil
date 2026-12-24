import { randomUUID } from "crypto";
import cloudinary from "../config/cloudinary.js";
import Work from "../models/Projects.js";

// Only project images inside this folder can be deleted.
const canDelete = (publicId) =>
    typeof publicId === "string" &&
    publicId.startsWith("portfolio/projects/");

// Upload image to Cloudinary.
const uploadToCloudinary = async (file) => {
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            {
                folder: "portfolio/projects",
                public_id: randomUUID(),
                resource_type: "image",
            },
            (error, uploaded) => {
                if (error) reject(error);
                else resolve(uploaded);
            }
        );

        stream.end(file.buffer);
    });
};

// Delete image from Cloudinary.
const destroyImage = async (publicId) => {
    if (!canDelete(publicId)) return;

    const result = await cloudinary.uploader.destroy(publicId, {
        resource_type: "image",
        invalidate: true,
    });

    if (result.result !== "ok" && result.result !== "not found") {
        throw new Error(`Cloudinary delete failed: ${publicId}`);
    }
};

// Format MongoDB document for frontend.
const formatProject = (project) => {
    if (!project) return null;

    return {
        ...project,
        id: project._id.toString(),
    };
};

// GET /api/work?page=1&limit=9&category=Web%20and%20App
export const getProjects = async (req, res) => {
    try {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(
            50,
            Math.max(1, Number.parseInt(req.query.limit, 10) || 9)
        );

        const skip = (page - 1) * limit;
        const category = req.query.category;

        const filter = {};

        if (category && category !== "All") {
            filter.category = category;
        }

        const [projects, total] = await Promise.all([
            Work.find(filter)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),

            Work.countDocuments(filter),
        ]);

        return res.status(200).json({
            success: true,
            items: projects.map(formatProject),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        });
    } catch (error) {
        console.error("Get projects error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch projects",
        });
    }
};

// POST /api/work
export const createProject = async (req, res) => {
    let uploadedImage;

    try {
        const {
            title,
            category,
            type,
            description,
            alt,
            href,
        } = req.body;

        if (!title || !category) {
            return res.status(400).json({
                success: false,
                message: "Title and category are required",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Project image is required",
            });
        }

        if (req.file.size > 5 * 1024 * 1024) {
            return res.status(400).json({
                success: false,
                message: "Image must be less than 5 MB",
            });
        }

        uploadedImage = await uploadToCloudinary(req.file);

        const project = await Work.create({
            title,
            category,
            type,
            description,
            alt,
            href,
            image: uploadedImage.secure_url,
            publicId: uploadedImage.public_id,
        });

        return res.status(201).json({
            success: true,
            message: "Project created successfully",
            project: formatProject(project.toObject()),
        });
    } catch (error) {
        // If MongoDB save fails, clean up the newly uploaded image.
        if (uploadedImage?.public_id) {
            try {
                await destroyImage(uploadedImage.public_id);
            } catch (deleteError) {
                console.error("Cloudinary cleanup error:", deleteError);
            }
        }

        console.error("Create project error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to create project",
        });
    }
};

// PUT /api/work/:id
export const updateProject = async (req, res) => {
    let uploadedImage;

    try {
        const { id } = req.params;

        const project = await Work.findById(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found",
            });
        }

        const {
            title,
            category,
            type,
            description,
            alt,
            href,
        } = req.body;

        // Update text fields.
        if (title !== undefined) project.title = title;
        if (category !== undefined) project.category = category;
        if (type !== undefined) project.type = type;
        if (description !== undefined) project.description = description;
        if (alt !== undefined) project.alt = alt;
        if (href !== undefined) project.href = href;

        const oldPublicId = project.publicId;

        // Replace image only when a new file is provided.
        if (req.file) {
            if (req.file.size > 5 * 1024 * 1024) {
                return res.status(400).json({
                    success: false,
                    message: "Image must be less than 5 MB",
                });
            }

            uploadedImage = await uploadToCloudinary(req.file);

            project.image = uploadedImage.secure_url;
            project.publicId = uploadedImage.public_id;
        }

        // Save MongoDB document first.
        await project.save();

        // Delete the old image only after the new data is saved.
        if (
            uploadedImage &&
            oldPublicId &&
            oldPublicId !== uploadedImage.public_id
        ) {
            try {
                await destroyImage(oldPublicId);
            } catch (deleteError) {
                console.error("Old project image delete error:", deleteError);
            }
        }

        return res.status(200).json({
            success: true,
            message: "Project updated successfully",
            project: formatProject(project.toObject()),
        });
    } catch (error) {
        // If update fails, delete the newly uploaded image.
        if (uploadedImage?.public_id) {
            try {
                await destroyImage(uploadedImage.public_id);
            } catch (deleteError) {
                console.error("Cloudinary cleanup error:", deleteError);
            }
        }

        console.error("Update project error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to update project",
        });
    }
};

// DELETE /api/work/:id
export const deleteProject = async (req, res) => {
    try {
        const { id } = req.params;

        const project = await Work.findById(id);

        if (!project) {
            return res.status(404).json({
                success: false,
                message: "Project not found",
            });
        }

        // Delete MongoDB document first.
        await Work.findByIdAndDelete(id);

        // Then remove its Cloudinary image.
        try {
            await destroyImage(project.publicId);
        } catch (deleteError) {
            console.error("Project image delete error:", deleteError);
        }

        return res.status(200).json({
            success: true,
            message: "Project deleted successfully",
        });
    } catch (error) {
        console.error("Delete project error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to delete project",
        });
    }
};