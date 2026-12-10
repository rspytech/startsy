// Login check used by most endpoints. Reads the access token from the Authorization header,
// verifies it with ACCESS_TOKEN_SECRET, loads the matching user and puts it on req.user.
// If the token is missing or invalid the request is refused with 401 (the answer no longer
// includes the internal error text, which told attackers why a forged token failed).

import jwt from "jsonwebtoken";
import { User } from "../models/user.model.js";

const verifyUser = async (req, res, next) => {
    try {
        // "Bearer" may appear twice: sign-up hands out "Bearer <token>" and the app adds another "Bearer ".
        const token = String(req.headers.authorization || "")
            .replaceAll(/Bearer/gi, "")
            .trim();

        const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, { algorithms: ["HS256"] });

        const user = await User.findOne({ _id: decodedToken._id });

        if (!user) {
            return res.status(400).json({
                message: "Invalid decoded token",
            });
        }

        req.user = user;

        next();
    } catch (error) {
        return res.status(401).json({
            message: "Invalid user. Authentication Failed!",
        });
    }
};

export { verifyUser };
