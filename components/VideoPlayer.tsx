import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Pressable,
  StyleSheet,
} from 'react-native';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { SeekBar } from './SeekBar';

export interface VideoPlayerProps {
  videoUrl: string;
  videoTitle?: string;
  onBack?: () => void;
  onMenuPress?: () => void;
}

export function VideoPlayer({ videoUrl, videoTitle, onBack, onMenuPress }: VideoPlayerProps) {
  const [buffering, setBuffering] = useState(false);
  const [progress, setProgress] = useState({ currentTime: 0, duration: 0 });
  const [isSeeking, setIsSeeking] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const animationFrameRef = useRef<number>(0);

  const player = useVideoPlayer(videoUrl, (player) => {
    player.loop = false;
    player.play();
  });

  useEffect(() => {
    const subscription = player.addListener('statusChange', (payload) => {
      if (payload.error) {
        console.error('Video error:', payload.error);
      }

      setBuffering(payload.status === 'loading');
    });

    return () => {
      subscription.remove();
    };
  }, [player]);

  useEffect(() => {
    const updateProgress = () => {
      if (!isSeeking && player.playing) {
        setProgress({
          currentTime: player.currentTime,
          duration: player.duration,
        });
      }
      animationFrameRef.current = requestAnimationFrame(updateProgress);
    };

    animationFrameRef.current = requestAnimationFrame(updateProgress);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [player, isSeeking]);

  useEffect(() => {
    if (showControls && player.playing) {
      const timeout = setTimeout(() => {
        setShowControls(false);
      }, 3000);

      return () => clearTimeout(timeout);
    }
  }, [showControls, player.playing]);

  const togglePlayPause = () => {
    if (player.playing) {
      player.pause();
    } else {
      player.play();
    }

    setShowControls(true);
  };

  const handleSeek = (percentage: number) => {
    const newTime = (percentage / 100) * progress.duration;
    player.currentTime = newTime;
    setProgress((prev) => ({ ...prev, currentTime: newTime }));
  };

  const handleSeekStart = () => {
    setIsSeeking(true);
  };

  const handleSeekEnd = () => {
    setIsSeeking(false);
  };

  const toggleControls = () => {
    setShowControls(!showControls);
  };

  return (
    <View className="flex-1 bg-black">
      <View className="flex-1 items-center justify-center">
        <Pressable className="h-full w-full items-center justify-center" onPress={toggleControls}>
          <VideoView
            style={{ width: '100%', height: 300 }}
            player={player}
            allowsPictureInPicture
            nativeControls={false}
            contentFit="contain"
            fullscreenOptions={{
              enable: true,
              orientation: 'landscape',
              autoExitOnRotate: true,
            }}
          />
        </Pressable>
      </View>

      {buffering && (
        <View
          style={StyleSheet.absoluteFill}
          className="pointer-events-none items-center justify-center">
          <ActivityIndicator size="large" color="#fff" />
          <Text className="mt-2 text-white">Buffering...</Text>
        </View>
      )}

      {showControls && (
        <>
          {/* Top controls - Back button and Menu */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                zIndex: 15,
                justifyContent: 'flex-start',
                pointerEvents: 'box-none',
              },
            ]}>
            <View style={{ paddingTop: 48, paddingHorizontal: 16 }}>
              <View className="flex-row items-center justify-between">
                {onBack && (
                  <TouchableOpacity
                    onPress={onBack}
                    className="rounded-full bg-black/50 px-4 py-2">
                    <Text className="font-semibold text-white">← Back</Text>
                  </TouchableOpacity>
                )}

                {onMenuPress && (
                  <TouchableOpacity
                    onPress={onMenuPress}
                    className="rounded-full bg-black/50 p-2">
                    <Ionicons name="ellipsis-vertical" size={24} color="white" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          {/* Center play/pause button */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                zIndex: 10,
                justifyContent: 'center',
                alignItems: 'center',
                pointerEvents: 'box-none',
              },
            ]}>
            <TouchableOpacity
              onPress={togglePlayPause}
              className="rounded-full bg-black/70"
              activeOpacity={0.8}
              style={{
                width: 120,
                height: 120,
                justifyContent: 'center',
                alignItems: 'center',
              }}>
              <Ionicons name={player.playing ? 'pause' : 'play'} size={60} color="white" />
            </TouchableOpacity>
          </View>

          {/* Bottom controls - Title and SeekBar */}
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                zIndex: 5,
                justifyContent: 'flex-end',
                pointerEvents: 'box-none',
              },
            ]}>
            <View className="bg-gradient-to-t from-black/80 to-transparent px-4 pb-8">
              {videoTitle && (
                <Text className="mb-3 text-lg font-bold text-white" numberOfLines={2}>
                  {videoTitle}
                </Text>
              )}

              <SeekBar
                currentTime={progress.currentTime}
                duration={progress.duration}
                onSeek={handleSeek}
                onSeekStart={handleSeekStart}
                onSeekEnd={handleSeekEnd}
              />
            </View>
          </View>
        </>
      )}
    </View>
  );
}
