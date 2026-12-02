// Uploads images/videos to Cloudinary (cloud file storage) and returns the stored file's details.
// Uses the CLOUDINARY_* settings.

import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

export const uploadOnCloudinary = async (buffer) => {
    // Throwaway test server only (scripts/test-server.mjs): no real upload.
    if (process.env.NODE_ENV === "test") return { secure_url: "https://res.cloudinary.com/demo/image/upload/sample.jpg", resource_type: "image", width: 864, height: 576 };
    return new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ resource_type: "auto" }, (error, result) => {
            if (error) {
                reject(error);
            } else {
                resolve(result);
            }
        });
        stream.end(buffer); // Pass the buffer to the Cloudinary stream
    });
};
