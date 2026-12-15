// Stand-in for screens that are being built (removed once every screen is in).
import React from "react";
import { Screen, Empty } from "../components/ui";

export default function Soon({ route }) {
    return (
        <Screen>
            <Empty title={route.name}>This part of the new app is being built.</Empty>
        </Screen>
    );
}
