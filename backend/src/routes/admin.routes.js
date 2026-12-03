// URLs under /admin: admin login, newsletters, investor verification, reported posts,
// APK download links, user exports and statistics.
// Admin-only actions require an admin login (verifyUser + isAdmin). Public: admin login and the APK download links.
// Any logged-in user (the APK reads them): getNewsletter, getAllNewletters, leaderboard.
// /registerAdmin was removed in R1 (admins come from config/admins.js).

import express from "express";
import { isAdmin } from "../middleware/adminAuth.middleware.js";
import { verifyUser } from "../middleware/user.auth.middleware.js";
import upload from "../middleware/upload.middleware.js";

import loginAdmin from "../controllers/adminControllers/loginAdmin.js";
import { createNewsletter } from "../controllers/adminControllers/createNewsletter.js";
import { getNewsletter } from "../controllers/adminControllers/getNewsletter.js";
import { getAllNewsletters } from "../controllers/adminControllers/getAllNewsletters.js";
import { getLeaderboardNewsletters } from "../controllers/adminControllers/getLeaderboard.js";
import addApkUrl from "../controllers/adminControllers/Addlink.js";
import getInvestor from "../controllers/adminControllers/GetInvestor.js";
import accptOrRejectInvestor from "../controllers/adminControllers/accptOrRejectInvestor.js";
import fetchPendingReports from "../controllers/adminControllers/getReportedPost.js";
import { deleteReportedPost } from "../controllers/adminControllers/deleteReportedPostController.js";
import getApkUrlForwebsite from "../controllers/adminControllers/getApkUrlForWebsite.js";
import convertUserDataToExcel from "../controllers/adminControllers/Excel.js";
import getBetaRating from "../controllers/adminControllers/getBetaRating.js";
import getUserCounts from "../controllers/adminControllers/getUserCounts.js";
import ApkFromAssets from "../controllers/adminControllers/ApkFromAssets.js";

const router = express.Router();

router
    .post("/login", loginAdmin)
    .post("/createNewsletter", verifyUser, isAdmin, upload.single("newsletterImage"), createNewsletter)
    .get("/getNewsletter/:id", verifyUser, getNewsletter)
    .get("/getAllNewletters", verifyUser, getAllNewsletters)
    .get("/leaderboard/:category", verifyUser, getLeaderboardNewsletters)
    .post("/addApkLink", verifyUser, isAdmin, addApkUrl)
    .get("/getInvestor", verifyUser, isAdmin, getInvestor)
    .post("/accptOrRejectInvestor/:id/:status", verifyUser, isAdmin, accptOrRejectInvestor)
    .get("/reportedPost", verifyUser, isAdmin, fetchPendingReports)
    .post("/deletePost/:id", verifyUser, isAdmin, deleteReportedPost)
    .get("/apkForWebsite", getApkUrlForwebsite)
    .get("/convertUserDataToExcel", verifyUser, isAdmin, convertUserDataToExcel)
    .get("/getBetaRating", verifyUser, isAdmin, getBetaRating)
    .get("/getUserCounts", verifyUser, isAdmin, getUserCounts)
    .get("/ApkFromAssets", ApkFromAssets);

export default router;
