// The choices in the feedback form. Issue: where, then what exactly (depends on where). Suggestion: which part,
// then what kind. Keys are stored, so keep an old key here when its wording changes.
const OTHER = { key: "other", label: "Something else" };

const ISSUE_AREAS = [
  { key: "login", label: "Sign-up or log-in", details: [
    { key: "no_code", label: "The email code didn't arrive" },
    { key: "cant_login", label: "I can't log in" },
    { key: "signed_out", label: "I keep getting signed out" },
    { key: "password", label: "Changing my password doesn't work" }, OTHER] },
  { key: "feed", label: "Home and posts", details: [
    { key: "not_loading", label: "Posts don't load" },
    { key: "cant_post", label: "I can't post" },
    { key: "photo", label: "A photo won't upload or looks wrong" },
    { key: "comment_vote", label: "Commenting or upvoting doesn't work" }, OTHER] },
  { key: "messages", label: "Messages", details: [
    { key: "not_sending", label: "My message doesn't send" },
    { key: "not_arriving", label: "Messages arrive late or not at all" },
    { key: "cant_start", label: "I can't message someone" },
    { key: "groups", label: "A problem with a group" }, OTHER] },
  { key: "profile", label: "Profile and following", details: [
    { key: "cant_save", label: "My changes don't save" },
    { key: "photo", label: "My photo won't upload" },
    { key: "follow", label: "Following doesn't work" },
    { key: "wrong_info", label: "Something shown is wrong" }, OTHER] },
  { key: "world", label: "startsy world", details: [
    { key: "cant_play", label: "I can't start or go on playing" },
    { key: "wrong", label: "Something in the world is wrong" },
    { key: "together", label: "A deal, a friend or the fund doesn't work" },
    { key: "slow", label: "It is slow" }, OTHER] },
  { key: "hq", label: "HQ (My Startup)", details: [
    { key: "setup", label: "I can't set up my HQ" },
    { key: "team", label: "Inviting or joining a team doesn't work" },
    { key: "items", label: "A problem with items or hand-ins" },
    { key: "files", label: "A file or link won't open" }, OTHER] },
  { key: "notifications", label: "Notifications and emails", details: [
    { key: "missing", label: "I don't get them" },
    { key: "too_many", label: "I get too many" },
    { key: "wrong", label: "One was wrong or opened the wrong page" }, OTHER] },
  { key: "everywhere", label: "The whole site or app", details: [
    { key: "slow", label: "It's slow" },
    { key: "layout", label: "It looks broken on my screen" },
    { key: "crash", label: "It stops working or goes blank" },
    { key: "confusing", label: "I don't understand how to use it" }, OTHER] },
];

const SUGGESTION_KINDS = [
  { key: "new_feature", label: "Add something new" },
  { key: "improve", label: "Make something better" },
  { key: "simpler", label: "Make something simpler" },
  { key: "design", label: "Change how it looks" },
  { key: "remove", label: "Remove something" },
  OTHER,
];

export const OPTIONS = {
  issue: ISSUE_AREAS,
  suggestion: ISSUE_AREAS.map(({ key, label }) => ({ key, label, details: SUGGESTION_KINDS })),
};

export const findChoice = (kind, area, detail) => {
  const a = OPTIONS[kind]?.find((x) => x.key === area);
  const d = a?.details.find((x) => x.key === detail);
  return a && d ? { area: a.label, detail: d.label } : null;
};
