// Names that others see are public, so a few words are not allowed in them. Matched on letters only, whole words.
const BLOCKED = /^(f+u+c+k\w*|s+h+i+t+(s|ty|head)?|bitch\w*|cunt\w*|nigg\w*|fag\w*|rape|rapist|porn\w*|dick|cock|pussy|slut\w*|whore\w*|hitler|nazi|madarchod|behenchod|bhenchod|bhosdi\w*|chutiy\w*|chut|gandu|lund|randi|harami|startsy|admin|dot)$/i;
export const nameAllowed = (name) => ![name, ...name.split(/[^\p{L}\p{N}]+/u)].some((w) => BLOCKED.test(w.replace(/[^\p{L}]/gu, "")));
