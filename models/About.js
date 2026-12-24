
// import mongoose from "mongoose";

// const aboutSchema = new mongoose.Schema(
//     {
//         profileImage: {
//             type: String,
//             default: "/images/img1.png",
//         },

//         gallery: {
//             moodboard: {
//                 type: String,
//                 default: "/images/img1.png",
//             },

//             behindTheSet: {
//                 type: String,
//                 default: "/images/img2.png",
//             },
//         },
//     },
//     { timestamps: true }
// );

// const About =
//     mongoose.models.About ||
//     mongoose.model("About", aboutSchema);

// export default About;


import mongoose from "mongoose";

const imageSchema = new mongoose.Schema(
    {
        url: {
            type: String,
            default: "",
        },
        publicId: {
            type: String,
            default: "",
        },
    },
    { _id: false }
);

const aboutSchema = new mongoose.Schema(
    {
        profileImage: {
            type: imageSchema,
            default: () => ({
                url: "/images/img1.png",
                publicId: "",
            }),
        },

        gallery: {
            moodboard: {
                type: imageSchema,
                default: () => ({
                    url: "/images/img1.png",
                    publicId: "",
                }),
            },

            behindTheSet: {
                type: imageSchema,
                default: () => ({
                    url: "/images/img2.png",
                    publicId: "",
                }),
            },
        },
    },
    { timestamps: true }
);

const About =
    mongoose.models.About ||
    mongoose.model("About", aboutSchema);

export default About;