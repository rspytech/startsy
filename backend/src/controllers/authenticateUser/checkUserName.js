import { User } from "../../models/user.model.js";
import { IGNORE_CASE } from "./registration.controller.js";

export const checkUserName = async (req, res) => {
    try {
        const { username } = req.body;
        if (!username) {
            return res.status(400).json({ message: "Username not recieved" });
        }
        const user = typeof username === "string" ? await User.findOne({ userName: username }).collation(IGNORE_CASE) : null;
        if (user) {
            return res.status(400).json({ message: "Username already taken" });
        }
        return res.status(200).json({ message: "Username is unique" });
    } catch (error) {
        console.error(error);
        return res.status(400).json({ message: "Error while fetching userName for authentication" });
    }
};
