// Made-up test data for the throwaway database (see test-server.mjs). Never run against a real database.
import { User } from "../src/models/user.model.js";
import { General } from "../src/models/general.model.js";
import { Post } from "../src/models/post.model.js";
import { Newsletter } from "../src/models/newsletter.model.js";

export const TEST_PASSWORD = "Test@12345";

const people = [
    { userName: "testfounder", role: "Founder", fullName: "Riya Mehta", nameOfStartup: "Kirana Ledger", goal: "Bookkeeping for small shops", isInvestorVerified: false },
    { userName: "testinvestor", role: "Investor", fullName: "Arjun Verma", investorType: "Angel investor", investmentRange: 2500000, isInvestorVerified: true },
    { userName: "testmember", role: "CommunityMember", fullName: "Sana Shaikh", skills: "Design, research" },
    { userName: "testadmin", role: "Admin", fullName: "Test Admin" },
];

export async function seed() {
    if (await User.exists({ userName: "testfounder" })) return;
    const users = {};
    for (const p of people) {
        const { userName, role, isInvestorVerified, ...profile } = p;
        // Sign-up always saves these three links (maybe empty); the profile screens read them by position.
        const socialProof = ["instagram", "linkedin", "youtube"].map((name) => ({ name, url: "" }));
        const general = await General.create({ ...profile, hiddenInfo: { socialProof }, email: `${userName}@example.invalid`, contactInfo: `900000000${people.indexOf(p)}` });
        users[userName] = await User.create({
            userName,
            role,
            email: `${userName}@example.invalid`,
            password: TEST_PASSWORD,
            roleId: general._id,
            isProfileComplete: true,
            isInvestorVerified: isInvestorVerified ?? false,
        });
        general.user_id = users[userName]._id; // profiles point back to their user, as in real data
        await general.save();
    }
    const posts = await Post.create([
        { user_id: users.testfounder._id, type: "textBlog", content: "We just onboarded our first 20 kirana shops in Pune. Looking for a part-time Android developer." },
        { user_id: users.testmember._id, type: "Question", content: "How did you find your first co-founder?" },
        { user_id: users.testinvestor._id, type: "textBlog", content: "Looking at pre-seed fintech and agritech this quarter. Send a one-page deck." },
    ]);
    for (const post of posts) await General.updateOne({ user_id: post.user_id }, { $push: { posts: post._id } });
    await Newsletter.create({ title: "Founder of the week", content: "Riya on getting the first 20 shops.", taggedUserName: "testfounder", taggedUser: users.testfounder._id });
}
