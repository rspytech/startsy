// Photos from the phone's gallery, uploaded to the website's server (POST /uploads/image, field "image"),
// as the website does. One photo can be cropped on the phone first; several go up as they are.
import * as ImagePicker from "expo-image-picker";
import { api } from "./api";

const MAX_BYTES = 5 * 1024 * 1024;

// Opens the gallery. Returns the chosen photos (up to `max`), or [] if the person cancels.
// aspect: crop shape for a single photo, e.g. [1, 1] for a profile photo; omit for a free crop.
export async function pickImages({ max = 1, aspect, crop = true } = {}) {
    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: max > 1,
        selectionLimit: max,
        allowsEditing: crop && max === 1,
        aspect,
        quality: 0.85,
    });
    if (result.canceled) return [];
    return result.assets.slice(0, max);
}

// Uploads one picked photo and returns the server's answer ({ url } for posts, { avatarUrl } for a profile photo).
export async function uploadImage(asset, path = "/uploads/image") {
    if (asset.fileSize && asset.fileSize > MAX_BYTES) throw new Error("Images must be under 5 MB.");
    const name = asset.fileName || `photo-${Date.now()}.jpg`;
    const form = new FormData();
    form.append("image", { uri: asset.uri, name, type: asset.mimeType || "image/jpeg" });
    return api(path, { method: "POST", form });
}
