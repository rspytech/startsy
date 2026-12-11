import { Report } from "../../models/report.model.js";

const fetchPendingReports = async (req, res) => {
    const pendingReports = await Report.find({
        status: "Pending",
        type: "Post",
        postId: { $ne: null, $exists: true },
    })
        .populate({
            path: "postId",
            select: "user_id type mediaUrl mediaType content communityPost jobPosts",
            // job and community details in the same trip (was one extra trip per report)
            populate: [{ path: "user_id", select: "_id role userName profilePhoto" }, { path: "jobPosts" }, { path: "communityPost" }],
        })
        .populate({
            path: "reports.reportedBy",
            select: "_id userName profilePhoto role",
            model: "User",
        });

    // ⚠️ Filter out the ones where postId is still null after population
    const filteredReports = pendingReports.filter((report) => report.postId !== null);

    if (filteredReports.length === 0) {
        return res.json({ message: [] });
    }


    res.send(filteredReports);
};

export default fetchPendingReports;
