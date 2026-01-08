import { Video } from 'types/video';
import { View, Text, Image, Pressable } from 'react-native';
import { Lock } from 'lucide-react-native';
import { formatDateTime, formatDuration, formatFileSize, stripExtension } from 'utils/formatter';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from 'App';
import { useNavigation } from '@react-navigation/native';

interface VideoListItemProps {
  video: Video;
}

/**
 * Represents one thumbnail card in a list view
 * @param video - A {@link Video} with the data needed to display and play
 */
export const VideoListItem = ({ video }: VideoListItemProps) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const handlePress = () => {
    navigation.navigate('VideoPlayer', {
      video: video,
    });
  };

  return (
    <Pressable onPress={handlePress}>
      <View className="mb-3 rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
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
    </Pressable>
  );
};
