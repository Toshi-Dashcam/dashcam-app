import { Video } from 'types/video';
import { View, Text, Image, Alert } from 'react-native';
import { Lock, Trash2 } from 'lucide-react-native';
import { formatDateTime, formatDuration, formatFileSize, stripExtension } from 'utils/formatter';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';

interface VideoListItemProps {
  video: Video;
  onPress: () => void;
  onDelete: () => void;
  onLock: () => void;
  onDownload: () => void;
}

/**
 * Represents one thumbnail card in a list view with swipe gestures
 * @param video - A {@link Video} with the data needed to display and play
 * @param onPress - Callback function to handle press events
 * @param onDelete - Callback function to handle delete action
 * @param onLock - Callback function to handle lock action
 * @param onDownload - Callback function to handle download action
 */
export const VideoListItem = ({ video, onPress, onDelete, onLock, onDownload }: VideoListItemProps) => {
  const translateX = useSharedValue(0);
  const SWIPE_THRESHOLD = 100;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  // Animated style for delete background (swipe right)
  const deleteBackgroundStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP
    );
    return {
      opacity,
    };
  });

  // Animated style for lock background (swipe left)
  const lockBackgroundStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, 0],
      [1, 0],
      Extrapolation.CLAMP
    );
    return {
      opacity,
    };
  });

  const handleDelete = () => {
    Alert.alert(
      'Delete Video',
      `Are you sure you want to delete ${stripExtension(video.name)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDelete },
      ]
    );
  };

  const handleLock = () => {
    onLock();
  };

  const showMenu = () => {
    Alert.alert(
      stripExtension(video.name),
      'Choose an action',
      [
        {
          text: 'Download Video',
          onPress: onDownload,
        },
        {
          text: video.locked ? 'Unlock Video' : 'Lock Video',
          onPress: handleLock,
        },
        {
          text: 'Delete Video',
          onPress: handleDelete,
          style: 'destructive',
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  // Pan gesture for swipe
  const panGesture = Gesture.Pan()
    .activeOffsetX([-10, 10]) // Only activate after 10px horizontal movement
    .failOffsetY([-10, 10]) // Fail if vertical movement exceeds 10px
    .onUpdate((event) => {
      // Only update translateX if it's a horizontal swipe
      if (Math.abs(event.translationX) > Math.abs(event.translationY)) {
        translateX.value = event.translationX;
      }
    })
    .onEnd((event) => {
      if (event.translationX > SWIPE_THRESHOLD) {
        // Swipe right - delete
        translateX.value = withTiming(0);
        runOnJS(handleDelete)();
      } else if (event.translationX < -SWIPE_THRESHOLD) {
        // Swipe left - lock
        translateX.value = withTiming(0);
        runOnJS(handleLock)();
      } else {
        // Reset position
        translateX.value = withTiming(0);
      }
    });

  // Tap gesture
  const tapGesture = Gesture.Tap().onEnd(() => {
    runOnJS(onPress)();
  });

  // Long press gesture
  const longPressGesture = Gesture.LongPress()
    .minDuration(500)
    .onStart(() => {
      runOnJS(showMenu)();
    });

  // Combine gestures - pan blocks tap, long press has priority
  const composedGesture = Gesture.Race(
    longPressGesture,
    Gesture.Exclusive(panGesture, tapGesture)
  );

  return (
    <View className="mb-3">
      <GestureDetector gesture={composedGesture}>
        <View className="relative">
          {/* Background layers that show during swipe */}
          <View className="absolute inset-0 flex-row overflow-hidden rounded-lg">
            {/* Delete background (left side, red) - shows when swiping RIGHT */}
            <Animated.View
              style={[
                deleteBackgroundStyle,
                {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  backgroundColor: '#EF4444',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'flex-start',
                  paddingLeft: 24,
                  borderRadius: 8,
                },
              ]}>
              <Trash2 size={32} color="white" />
            </Animated.View>

            {/* Lock background (right side, blue) - shows when swiping LEFT */}
            <Animated.View
              style={[
                lockBackgroundStyle,
                {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  bottom: 0,
                  backgroundColor: '#3B82F6',
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  paddingRight: 24,
                  borderRadius: 8,
                },
              ]}>
              <Lock size={32} color="white" />
            </Animated.View>
          </View>

          {/* Main card content */}
          <Animated.View style={animatedStyle}>
            <View className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <View className="flex-row">
                {/* Thumbnail */}
                <View className="relative h-24 w-32 overflow-hidden rounded-l-lg bg-gray-200 dark:bg-gray-800">
                  {video.thumbnail ? (
                    <Image
                      source={{ uri: video.thumbnail }}
                      className="h-full w-full"
                      resizeMode="cover"
                    />
                  ) : (
                    <View className="flex-1 items-center justify-center">
                      <Text className="text-xs text-gray-400">No thumbnail</Text>
                    </View>
                  )}
                  {/* Duration badge */}
                  <View className="absolute right-1 bottom-1 rounded bg-black/70 px-1.5 py-0.5">
                    <Text className="text-xs font-semibold text-white">
                      {formatDuration(video.duration)}
                    </Text>
                  </View>
                  {/* Lock icon */}
                  {video.locked && (
                    <View className="absolute top-1 left-1 rounded bg-black/70 p-1">
                      <Lock size={16} color="white" />
                    </View>
                  )}
                </View>
                {/* Info */}
                <View className="flex-1 justify-between p-3">
                  <View>
                    <Text className="mb-1 text-sm font-medium text-gray-900 dark:text-gray-100">
                      {formatDateTime(video.created_at)}
                    </Text>
                    <Text className="text-xs text-gray-500 dark:text-gray-400" numberOfLines={1}>
                      {stripExtension(video.name)}
                    </Text>
                  </View>
                  <View className="mt-2 flex-row items-center justify-between">
                    <Text className="text-xs text-gray-500 dark:text-gray-400">
                      {formatFileSize(video.size_in_bytes)}
                    </Text>
                    {video.locked && (
                      <View className="flex-row items-center">
                        <Lock size={12} color="#6b7280" />
                        <Text className="ml-1 text-xs text-gray-500 dark:text-gray-400">Locked</Text>
                      </View>
                    )}
                  </View>
                </View>
              </View>
            </View>
          </Animated.View>
        </View>
      </GestureDetector>
    </View>
  );
};
