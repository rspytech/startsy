# Phase 2 inventory (what the web app must match)

Source of truth for screens: `docs/SCREENS.md` on `development-app`; for endpoints: `docs/ENDPOINTS.md` there.
Server: `https://startsy.onrender.com` (Express + MongoDB, Render free plan). All paths below are on it.

## Flows, in build priority order

| # | Flow | App screens | Main calls |
|---|---|---|---|
| 1 | Log in / log out | LoginTrial, LoginPage | `POST /api/authenticate` |
| 2 | Forgot password | FP1, FP2, ChangePassword2 | `POST /api/sendOtp`, `POST /api/verifyOtp`, `POST /api/forgotPassword` |
| 3 | Sign up + email OTP | Login2, Signup1, Signup2, Email | `POST /api/checkUserName`, `POST /api/register`, `POST /api/checkemail`, OTP calls |
| 4 | Create profile (by role) | Signup5–13, SelectInvestor | `POST /api/communityMemberInfo`, `/api/founderInfo`, `/api/investorInfo`, `/api/freelancerInfo` |
| 5 | Feed: read, upvote, comment, save, report | Main2 → Foryou | `GET /posts/getPosts`, `POST /posts/upvotePost/...`, comments, `POST /test/savePost/...`, `POST /test/reportContent/:id` |
| 6 | Create post (text, media, job, community, question) | Blogpage, Mediapage, Jobpost, CommunityPage | `POST /posts/createPost/:postType` (multipart) |
| 7 | Profiles: mine, others, follow, edit | Apnauser, Singleprofilepage, edit pages | `GET /api/getUsersProfiles/:id`, `POST /connections/followUser/:id`, edit endpoints |
| 8 | Notifications, investor requests | Notification, AllRequests | `GET /notification/getUserNotifiation`, founder accept/reject |
| 9 | Newsletters + user search | Newsletter, NewsletterPage | `GET /admin/getAllNewletters`, `GET /api/getUserNameSuggestions/:name` |
| 10 | Jobs: apply, my posted jobs, applicants | JobApply, Jobposted, Applicant | `POST /posts/applyJobPost/:id`, `GET /posts/getPostedJobs` |
| 11 | Chat 1:1 and community (live) | Message, Chat, Chat1, GroupDescription | `/chats/*`, `/groupChat/*`, Socket.IO |
| 12 | Settings: saved posts, change password, beta rating, certificates | Settings, SavedPost, ChangePassword1/2, RatingPage | `GET /test/getSavedPost`, password calls, `POST /test/ratingsController` |
| 13 | Admin area | (admin panel, `admin/`) | `/admin/*` (server checks the Admin role) |

## Auth today
- `POST /api/authenticate` `{identifier, password, notificationToken?, isAdmin?}` returns `{accessToken, refreshToken}` (JWTs, expiry from server env `ACCESS_TOKEN_EXPIRY` / `REFRESH_TOKEN_EXPIRY`).
- The app sends `Authorization: Bearer <accessToken>`; the server checks it in `verifyUser`. There is **no refresh endpoint**: when the access token expires the user logs in again.
- Roles: `User.role` (Founder, Investor, CommunityMember, Job seeker, Admin). The server checks `Admin` on admin routes (`isAdmin` middleware, added 2026-11-29, not yet released).

## Uploads
Photos/videos go through `multer` in memory (max 50 MB) and are stored on **Cloudinary**, not on Render's disk. Nothing to move.

## Third-party services
MongoDB Atlas, Cloudinary (media), Gmail via nodemailer (OTP mail), Expo (push, builds), Render (server), GitHub Pages (website), GoDaddy (DNS).

## Website today
`website/`: React 19 + Vite 6 + Tailwind 4 + framer-motion + react-router-dom 7 (installed, unused), one landing page.
`admin/`: Create React App, served at `/admin`. Both built by `website/build-with-admin.sh` and published by GitHub Pages
(`.github/workflows/website-pages.yml`) from `production-web`. Static only; no server of its own.
