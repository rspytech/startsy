import { isAdminUser } from "../config/admins.js";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const userSchema = new mongoose.Schema(
    {
        googleId: {
            /* For google log in */ type: String,
        },
        isProfileComplete: {
            type: Boolean,
            default: false,
        },
        userName: {
            type: String,
        },
        email: {
            type: String,
            lowercase: true,
        },
        contactInfo: {
            type: String,
        },
        password: {
            type: String,
            required: true,
            select: false, // never sent out; login code asks for it with .select("+password")
        },
        role: {
            type: String,
            enum: ["Admin", "Investor", "Founder", "Freelancer", "CommunityMember", "General", "Job seeker"],
            default: "CommunityMember",
        },
        profilePhoto: {
            type: String,
        },
        /* To connect from user model to the specific userType model */
        roleId: {
            type: mongoose.Schema.Types.ObjectId,
            // refPath: 'role',
            ref: "General",
        },
        communityList: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Community",
            },
        ],
        followers: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        following: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User",
            },
        ],
        newslettersPosted: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Newsletter",
            },
        ],
        bannerImage: {
            type: String,
        },
        refreshToken: {
            type: String,
            select: false, // never sent out; /api/refreshToken asks for it explicitly
        },
        isInvestorVerified: {
            type: Boolean,
            default: false,
        },
        investorRejected: {
            type: Boolean,
            default: false,
        },
        notificationToken: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

userSchema.pre("save", async function (next) {
    if (!this.isModified("password")) return next();
    this.password = await bcrypt.hash(this.password, 10);
    next();
});

userSchema.methods.isPasswordCorrect = async function (password) {
    return await bcrypt.compare(password, this.password);
};

userSchema.methods.generateAccessToken = function () {
    return jwt.sign(
        {
            _id: this._id,
            userName: this.userName,
            role: this.role,
            status: this.isProfileComplete,
            isInvestorVerified: this.isInvestorVerified,
            investorRejected: this.investorRejected,
            isAdmin: isAdminUser(this), // shows the web app's admin button; the server re-checks on every admin page
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
        }
    );
};

userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        {
            _id: this._id,
        },
        process.env.REFRESH_TOKEN_SECRET,
        {
            expiresIn: process.env.REFRESH_TOKEN_EXPIRY,
        }
    );
};

// Index: lets the database jump straight to matching rows instead of reading the whole collection.
userSchema.index({ email: 1 });
userSchema.index({ userName: 1 });

export const User = new mongoose.model("User", userSchema);
