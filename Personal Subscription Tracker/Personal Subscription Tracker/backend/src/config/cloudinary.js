import { v2 as cloudinary } from "cloudinary";
import { Readable } from "node:stream";

const credentials = () => ({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

export const isCloudinaryConfigured = () =>
    Object.values(credentials()).every((value) => typeof value === "string" && !!value.trim());

export const uploadImage = (buffer, options) => {
    cloudinary.config(credentials());

    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
            { ...options, resource_type: "image" },
            (error, result) => {
                if (error) return reject(error);
                if (!result?.secure_url || !result.public_id) {
                    return reject(new Error("Cloudinary returned an incomplete upload result."));
                }
                resolve(result);
            }
        );

        Readable.from([buffer]).pipe(stream);
    });
};

export const deleteImage = (publicId) => {
    cloudinary.config(credentials());
    return cloudinary.uploader.destroy(publicId, { resource_type: "image" });
};
