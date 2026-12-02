// A drop-in replacement for the <Video> component of "expo-av", built on Expo's newer "expo-video".
//
// Why: expo-av is no longer maintained, was removed from Expo Go in SDK 55 and has no version for
// SDK 55 or later. The feed screens used only a small part of it, always in the same way:
//
//   <Video ref={...} style={...} source={{ uri }} useNativeControls resizeMode="contain" | "cover"
//          isLooping shouldPlay={isVideoPlaying} />
//
// plus `ref.pauseAsync()` to pause a video that scrolled out of view. This component accepts exactly
// those props and that method, so each screen only needed its import line changed.
// See docs/SDK_UPGRADE_LOG.md, stage 2.

import React, { forwardRef, useEffect, useImperativeHandle } from "react";
import { VideoView, useVideoPlayer } from "expo-video";

const Video = forwardRef(function Video({ source, style, useNativeControls, resizeMode, isLooping, shouldPlay }, ref) {
    const uri = source && source.uri ? source.uri : null;

    // One player per video, released automatically when the video leaves the screen for good.
    const player = useVideoPlayer(uri, (newPlayer) => {
        newPlayer.loop = !!isLooping;
    });

    // isLooping: start again at the end.
    useEffect(() => {
        player.loop = !!isLooping;
    }, [player, isLooping]);

    // shouldPlay: play while true, pause while false (as expo-av did when the prop changed).
    useEffect(() => {
        if (shouldPlay) {
            player.play();
        } else {
            player.pause();
        }
    }, [player, shouldPlay]);

    // The screens call ref.pauseAsync(); expo-av's playAsync() is offered too for completeness.
    useImperativeHandle(
        ref,
        () => ({
            pauseAsync: async () => player.pause(),
            playAsync: async () => player.play(),
        }),
        [player]
    );

    return (
        <VideoView
            player={player}
            style={style}
            nativeControls={!!useNativeControls}
            // expo-av's resizeMode "contain" / "cover" / "stretch" map to expo-video's contentFit.
            contentFit={resizeMode === "stretch" ? "fill" : resizeMode || "contain"}
        />
    );
});

export { Video };
export default Video;
