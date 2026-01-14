import React, { useState, useEffect } from 'react';
import { View, FlatList, ActivityIndicator, Text, RefreshControl, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from 'App';
import { VideoListItem } from '../VideoListItem';
import { useVideos, API_BASE_URL } from 'hooks/useVideo';
import { Video } from 'types/video';
import { fetch } from 'expo/fetch';
import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;

export const HomeScreen = ({ navigation, route }: HomeScreenProps) => {
  const { videos: fetchedVideos, loading, loadingMore, error, pagination, refetch, loadMore, hasMore } =
    useVideos();
  const [videos, setVideos] = useState<Video[]>([]);
  const [locallyDeletedVideos, setLocallyDeletedVideos] = useState<Set<string>>(new Set());
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  // Listen for video deletions from VideoPlayerScreen
  useEffect(() => {
    const deletedVideoName = route.params?.deletedVideoName;
    if (deletedVideoName) {
      removeVideo(deletedVideoName);
      // Clear the param
      navigation.setParams({ deletedVideoName: undefined });
    }
  }, [route.params?.deletedVideoName, navigation]);

  // Listen for video lock state changes from VideoPlayerScreen
  useEffect(() => {
    const lockedVideoName = route.params?.lockedVideoName;
    const lockedState = route.params?.lockedState;
    if (lockedVideoName !== undefined && lockedState !== undefined) {
      // Update the video's lock state in the list
      setVideos((prevVideos) =>
        prevVideos.map((v) =>
          v.name === lockedVideoName ? { ...v, locked: lockedState } : v
        )
      );
      // Clear the params
      navigation.setParams({ lockedVideoName: undefined, lockedState: undefined });
    }
  }, [route.params?.lockedVideoName, route.params?.lockedState, navigation]);

  // Sync fetched videos with local state, filtering out locally deleted ones
  useEffect(() => {
    setVideos((prevVideos) => {
      // Filter out locally deleted videos from fetched videos
      const filteredFetchedVideos = fetchedVideos.filter(
        (v) => !locallyDeletedVideos.has(v.name)
      );
      
      // Merge: keep local modifications (like lock state changes) but add new videos
      const videoMap = new Map(prevVideos.map((v) => [v.name, v]));
      
      filteredFetchedVideos.forEach((fetchedVideo) => {
        if (!videoMap.has(fetchedVideo.name)) {
          videoMap.set(fetchedVideo.name, fetchedVideo);
        }
      });
      
      return Array.from(videoMap.values());
    });
  }, [fetchedVideos, locallyDeletedVideos]);

  const handleRefresh = async () => {
    setRefreshing(true);
    // Clear locally deleted videos on manual refresh
    setLocallyDeletedVideos(new Set());
    await refetch();
    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      loadMore();
    }
  };

  const removeVideo = (videoName: string) => {
    setVideos((prevVideos) => prevVideos.filter((v) => v.name !== videoName));
    setLocallyDeletedVideos((prev) => new Set(prev).add(videoName));
  };

  const handleVideoPress = (video: Video) => {
    navigation.navigate('VideoPlayer', {
      video,
    });
  };

  const handleDeleteVideo = async (video: Video) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/videos/${video.name}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        removeVideo(video.name);
        Alert.alert('Success', 'Video deleted successfully!');
      } else if (response.status === 403) {
        const message = await response.text();
        Alert.alert('Cannot Delete', message);
      } else if (response.status === 500) {
        const message = await response.text();
        Alert.alert('Error', message || 'Server error. Please try again in a bit.');
      } else {
        const message = await response.text();
        console.error(`${response.status}: ${message}`);
        Alert.alert('Error', 'Failed to delete video. Please try again.');
      }
    } catch (error) {
      console.error('Delete error:', error);
      Alert.alert('Error', 'Failed to delete video. Please try again.');
    }
  };

  const handleLockVideo = async (video: Video) => {
    try {
      const newLockedState = !video.locked;
      const url = `${API_BASE_URL}/api/videos/${video.name}`;

      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          locked: newLockedState,
        }),
      });
      
      if (response.ok) {
        // Update the video in the local state
        setVideos((prevVideos) =>
          prevVideos.map((v) =>
            v.name === video.name ? { ...v, locked: newLockedState } : v
          )
        );
        Alert.alert(
          'Success',
          `Video ${newLockedState ? 'locked' : 'unlocked'} successfully!`
        );
      } else if (response.status === 404) {
        const message = await response.text();
        console.log('404 error message:', message);
        Alert.alert('Error', 'Video not found.');
      } else if (response.status === 500) {
        const message = await response.text();
        console.log('500 error message:', message);
        Alert.alert('Error', message || 'Server error. Please try again in a bit.');
      } else {
        const message = await response.text();
        console.log(`${response.status} error message:`, message);
        Alert.alert('Error', 'Failed to update video. Please try again.');
      }
    } catch (error) {
      console.error('Lock error:', error);
      Alert.alert('Error', 'Failed to update video. Please try again.');
    }
  };

  const handleDownloadVideo = async (video: Video) => {
    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need permission to save videos to your gallery.');
        return;
      }

      const url = `${API_BASE_URL}/api/videos/${video.name}/stream`;
      const response = await fetch(url);
      const file = new File(Paths.cache, video.name);
      file.write(await response.bytes());

      const asset = await MediaLibrary.createAssetAsync(file.uri);

      try {
        await MediaLibrary.createAlbumAsync('Downloads', asset, false);
      } catch (_) {
        // Album might already exist
      }

      Alert.alert('Success', 'Video downloaded successfully!');

      // Clean up cache file
      try {
        file.delete();
      } catch (_) {
        // Ignore cleanup errors
      }
    } catch (error) {
      console.error('Download error:', error);
      Alert.alert('Error', 'Failed to download video. Please try again.');
    }
  };

  const renderFooter = () => {
    if (!loadingMore) return null;
    return (
      <View className="py-4">
        <ActivityIndicator size="small" color="#053cff" />
      </View>
    );
  };

  if (loading && !refreshing) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: '#e7f5ff', paddingTop: insets.top }}>
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#053cff" />
            <Text className="mt-4 text-gray-800">Loading videos...</Text>
          </View>
        </View>
      </GestureHandlerRootView>
    );
  }

  if (error) {
    return (
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={{ flex: 1, backgroundColor: '#e7f5ff', paddingTop: insets.top }}>
          <View className="flex-1 items-center justify-center p-4">
            <Text className="mb-4 text-center text-red-500">{error}</Text>
            <Pressable onPress={handleRefresh}>
              <Text className="font-semibold text-blue-600 underline">Tap to retry</Text>
            </Pressable>
          </View>
        </View>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: '#e7f5ff', paddingTop: insets.top }}>
      <FlatList
        data={videos}
        keyExtractor={(item) => item.name}
        renderItem={({ item }) => (
          <VideoListItem
            video={item}
            onPress={() => handleVideoPress(item)}
            onDelete={() => handleDeleteVideo(item)}
            onLock={() => handleLockVideo(item)}
            onDownload={() => handleDownloadVideo(item)}
          />
        )}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16, flexGrow: 1 }}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5}
        ListFooterComponent={renderFooter}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#053cff" />
        }
        ListHeaderComponent={
          <View className="pt-4 pb-2">
            <Text className="text-3xl font-bold text-gray-900">Dashcam Videos</Text>
            <Text className="mt-1 text-sm text-gray-700">{pagination.total} total videos</Text>
          </View>
        }
        ListEmptyComponent={
          <View className="items-center justify-center py-12">
            <Text className="text-gray-600">No videos found</Text>
          </View>
        }
      />
    </View>
    </GestureHandlerRootView>
  );
};
