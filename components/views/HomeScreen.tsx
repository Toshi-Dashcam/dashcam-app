import React, { useState } from 'react';
import { View, FlatList, ActivityIndicator, Text, RefreshControl, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VideoListItem } from '../VideoListItem';
import { useVideos } from 'hooks/useVideo';

export const HomeScreen = () => {
  const { videos, loading, loadingMore, error, pagination, refetch, loadMore, hasMore } =
    useVideos();
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  const handleRefresh = async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  };

  const handleLoadMore = () => {
    if (!loadingMore && hasMore) {
      loadMore();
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
      <View style={{ flex: 1, backgroundColor: '#e7f5ff', paddingTop: insets.top }}>
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#053cff" />
          <Text className="mt-4 text-gray-800">Loading videos...</Text>
        </View>
      </View>
    );
  }

  if (error) {
    return (
      <View style={{ flex: 1, backgroundColor: '#e7f5ff', paddingTop: insets.top }}>
        <View className="flex-1 items-center justify-center p-4">
          <Text className="mb-4 text-center text-red-500">{error}</Text>
          <Pressable onPress={handleRefresh}>
            <Text className="font-semibold text-blue-600 underline">Tap to retry</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#e7f5ff', paddingTop: insets.top }}>
      <FlatList
        data={videos}
        keyExtractor={(item) => item.name}
        renderItem={({ item }) => <VideoListItem video={item} />}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 16, flexGrow: 1 }}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.5} // Trigger when 50% from bottom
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
  );
};
