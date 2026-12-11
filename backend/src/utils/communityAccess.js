// Who may read a community's group chat: its members, its admin, people who have it in their community list,
// and app admins. Added 2026-12-10: before, any logged-in person could read any community's chat by its id.

import mongoose from "mongoose";
import { Community } from "../models/community.model.js";
import { isAdminUser } from "../config/admins.js";

export const canSeeCommunity = async (user, communityId) => {
    if (!user || !mongoose.isValidObjectId(communityId)) return false;
    if (isAdminUser(user)) return true;
    const id = String(communityId);
    if ((user.communityList || []).some((c) => String(c?._id || c) === id)) return true;
    const c = await Community.findById(id).select("communityMembers communityAdmin").lean();
    if (!c) return false;
    return String(c.communityAdmin) === String(user._id) || (c.communityMembers || []).some((m) => String(m) === String(user._id));
};
