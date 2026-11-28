import Ionicons from "@expo/vector-icons/Ionicons";

// Declared with `const` before exporting: `export default Back = ...` without a declaration crashes
// in strict mode, which every file uses since SDK 58 ("Property 'Back' doesn't exist").
const Back = () => {
    return <Ionicons name="arrow-back-circle-outline" size={50} color="#00DE62" />;
};

export default Back;
