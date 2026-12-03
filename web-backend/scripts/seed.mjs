// Made-up data for the test server: 2 admins (1 on the admin list), 10 founders, 10 builders, 40 posts.
// Every test account's password is Test@12345.
import bcrypt from "bcryptjs";
import { WebUser } from "../src/models/WebUser.js";
import { Post } from "../src/models/Post.js";
import { Comment } from "../src/models/Comment.js";
import { Topic } from "../src/models/Topic.js";

const TOPICS = ["building", "tech", "design", "marketing", "fundraising", "hiring", "campus"];
const COLLEGES = ["IIT Bombay", "BITS Pilani", "VJTI Mumbai", "NIT Trichy", "DTU Delhi", "Christ University", "IIIT Hyderabad"];
const CITIES = ["Mumbai", "Pune", "Bengaluru", "Delhi", "Hyderabad", "Chennai", "Ahmedabad"];
const SKILLS = [["React", "Node.js"], ["Figma", "UX research"], ["Growth", "SEO"], ["Python", "ML"], ["Flutter"], ["Sales", "Partnerships"]];

export async function seed() {
  if ((await WebUser.estimatedDocumentCount()) > 0) return;
  const passwordHash = await bcrypt.hash("Test@12345", 8);
  const base = (i, extra) => ({ passwordHash, emailVerified: true, college: COLLEGES[i % 7], city: CITIES[i % 7], ...extra });
  const users = [
    base(0, { email: "rajaschaudhari9@gmail.com", username: "rajas", name: "Rajas (admin, test copy)", roles: ["founder"], founder: { startupName: "Startsy", oneLiner: "The network for first-time founders", stage: "launched" } }),
    base(1, { email: "notadmin@example.com", username: "secondadmin", name: "Not On Admin List", roles: ["builder"], builder: { skills: ["Ops"], hoursPerWeek: 5 } }),
  ];
  for (let i = 0; i < 10; i++)
    users.push(base(i, { email: `founder${i}@example.com`, username: `founder${i}`, name: `Test Founder ${i}`, roles: i % 4 === 0 ? ["founder", "builder"] : ["founder"],
      founder: { startupName: `Startup ${i}`, oneLiner: `Making campus life easier, idea ${i}`, stage: ["idea", "prototype", "launched"][i % 3] } }));
  for (let i = 0; i < 10; i++)
    users.push(base(i + 3, { email: `builder${i}@example.com`, username: `builder${i}`, name: `Test Builder ${i}`, roles: ["builder"],
      builder: { skills: SKILLS[i % SKILLS.length], hoursPerWeek: 5 + i, proofLink: "https://github.com", openToJoin: true } }));
  const created = await WebUser.insertMany(users);
  const posts = [];
  for (let i = 0; i < 40; i++) {
    const type = i % 5 === 0 ? "article" : i % 3 === 0 ? "question" : "post";
    const author = created[2 + (i % 20)];
    const at = new Date(Date.now() - i * 3.6e6 * 5);
    posts.push({
      authorId: author._id,
      type,
      title: type === "post" ? "" : type === "question" ? `How do I find a co-founder at ${COLLEGES[i % 7]}? (${i})` : `Lessons from building startup ${i} in college`,
      body:
        type === "article"
          ? `## What happened\n\nWe started in a hostel room with **no money** and a lot of *energy*. Here is what we learned.\n\n- Talk to users every week\n- Ship small things\n- Keep your costs low\n\nRead more at https://startsy.in. ${"More detail. ".repeat(30)}`
          : `Test post number ${i}. Looking for feedback on our landing page and onboarding flow.`,
      topic: TOPICS[i % 7],
      anonymous: type === "question" && i % 2 === 0,
      upvoteCount: (i * 7) % 23,
      isOfficial: type === "article" && i === 0,
      slug: type === "article" ? `lessons-from-building-startup-${i}-in-college` : undefined,
      createdAt: at,
      updatedAt: at,
    });
  }
  const savedPosts = await Post.insertMany(posts);
  await Comment.insertMany(savedPosts.slice(0, 10).map((p, i) => ({ postId: p._id, authorId: created[12 + i]._id, body: `Great point! Comment ${i}` })));
  await Post.updateMany({ _id: { $in: savedPosts.slice(0, 10).map((p) => p._id) } }, { $inc: { commentCount: 1 } });
  console.warn(`[seed] ${created.length} users, ${savedPosts.length} posts, ${await Topic.countDocuments()} topics`);
}
