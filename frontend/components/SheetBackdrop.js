// Dark backdrop behind a bottom sheet, drawn only while that sheet is open.
// On SDK 58 a closed sheet reports its position as -0.99999997 instead of -1 (rounding in the
// animation engine). The library's backdrop checks "<= -1", so it thought every closed sheet was
// open and its invisible backdrop caught every tap on the screen (tabs, feed and bottom bar
// stopped responding). Treating anything below -0.9 as closed fixes that.
import React, { useState } from "react";
import { BottomSheetBackdrop } from "@gorhom/bottom-sheet";
import { runOnJS, useAnimatedReaction } from "react-native-reanimated";

export default function SheetBackdrop(props) {
    const [open, setOpen] = useState(false);
    useAnimatedReaction(
        () => props.animatedIndex.value > -0.9,
        (isOpen, wasOpen) => {
            if (isOpen !== wasOpen) runOnJS(setOpen)(isOpen);
        },
        []
    );
    return open ? <BottomSheetBackdrop {...props} /> : null;
}
