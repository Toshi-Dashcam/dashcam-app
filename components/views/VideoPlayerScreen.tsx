import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from 'App';
import { VideoPlayer } from 'components/VideoPlayer';
import { API_BASE_URL } from 'hooks/useVideo';
import React, { useState, useRef, useEffect } from 'react';
import { View, TouchableOpacity, Text, Alert, Pressable, Animated } from 'react-native';
import { stripExtension } from 'utils/formatter';
import { fetch } from 'expo/fetch';
import { File, Paths } from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';

type VideoPlayerScreenProps = NativeStackScreenProps<RootStackParamList, 'VideoPlayer'>;

export function VideoPlayerScreen({ route, navigation }: VideoPlayerScreenProps) {
  const { video: initialVideo } = route.params;
  const [video, setVideo] = useState(initialVideo);
  const url = `${API_BASE_URL}/api/videos/${video.name}/stream`;
  const [showMenu, setShowMenu] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Pass lock state back to Home when navigating away
  useEffect(() => {
    return () => {
      // On unmount, update Home screen if lock state changed
      if (video.locked !== initialVideo.locked) {
        navigation.navigate('Home', {
          lockedVideoName: video.name,
          lockedState: video.locked,
        } as any);
      }
    };
  }, [video.locked, initialVideo.locked, video.name, navigation]);

  useEffect(() => {
    if (showMenu) {
      setIsVisible(true);
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 300,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setIsVisible(false);
      });
    }
  }, [showMenu, fadeAnim, slideAnim]);

  const handleDownload = async () => {
    setShowMenu(false);
    setDownloading(true);

    try {
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'We need permission to save videos to your gallery.');
        setDownloading(false);
        return;
      }

      const response = await fetch(url);
      const file = new File(Paths.cache, video.name);
      file.write(await response.bytes());

      const fileUri = file.uri;

      const asset = await MediaLibrary.createAssetAsync(fileUri);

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
    } finally {
      setDownloading(false);
    }
  };

  const handleDelete = () => {
    setShowMenu(false);
    Alert.alert(
      'Delete Video',
      `Are you sure you want to delete ${stripExtension(video.name)}? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const delUrl = `${API_BASE_URL}/api/videos/${video.name}`;
            const response = await fetch(delUrl, {
              method: 'DELETE',
            });

            if (response.ok) {
              Alert.alert('Success', 'Video deleted successfully!', [
                {
                  text: 'OK',
                  onPress: () => {
                    // Navigate back with the deleted video name
                    navigation.navigate('Home', { deletedVideoName: video.name } as any);
                  },
                },
              ]);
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
          },
        },
      ]
    );
  };

  const handleLock = async () => {
    setShowMenu(false);
    try {
      const newLockedState = !video.locked;
      const response = await fetch(`${API_BASE_URL}/api/videos/${video.name}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          locked: newLockedState,
        }),
      });

      if (response.ok) {
        // Update local video state
        setVideo({ ...video, locked: newLockedState });
        
        Alert.alert(
          'Success',
          `Video ${newLockedState ? 'locked' : 'unlocked'} successfully!`
        );
      } else if (response.status === 404) {
        Alert.alert('Error', 'Video not found.');
      } else if (response.status === 500) {
        const message = await response.text();
        Alert.alert('Error', message || 'Server error. Please try again in a bit.');
      } else {
        Alert.alert('Error', 'Failed to update video. Please try again.');
      }
    } catch (error) {
      console.error('Lock error:', error);
      Alert.alert('Error', 'Failed to update video. Please try again.');
    }
  };

  return (
    <View className="flex-1 bg-black">
      <VideoPlayer
        videoUrl={url}
        videoTitle={stripExtension(video.name)}
        onBack={() => navigation.goBack()}
        onMenuPress={() => setShowMenu(true)}
      />

      {isVisible && (
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 100,
            justifyContent: 'flex-end',
            opacity: fadeAnim,
          }}
          pointerEvents={showMenu ? 'auto' : 'none'}>
          <Pressable style={{ flex: 1 }} onPress={() => setShowMenu(false)} />

          <Animated.View
            style={{
              backgroundColor: 'white',
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              padding: 16,
              transform: [{ translateY: slideAnim }],
            }}>
            <TouchableOpacity
              onPress={handleDownload}
              disabled={downloading}
              className="flex-row items-center border-b border-gray-200 p-4">
              <Ionicons
                name="download-outline"
                size={24}
                color={downloading ? '#9CA3AF' : '#000'}
              />
              <Text className={`ml-4 text-lg ${downloading ? 'text-gray-400' : 'text-black'}`}>
                {downloading ? 'Downloading...' : 'Download Video'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleLock}
              className="flex-row items-center border-b border-gray-200 p-4">
              <Ionicons
                name={video.locked ? 'lock-open-outline' : 'lock-closed-outline'}
                size={24}
                color="#3B82F6"
              />
              <Text className="ml-4 text-lg text-blue-600">
                {video.locked ? 'Unlock Video' : 'Lock Video'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleDelete}
              className="flex-row items-center border-b border-gray-200 p-4">
              <Ionicons name="trash-outline" size={24} color="#EF4444" />
              <Text className="ml-4 text-lg text-red-500">Delete Video</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setShowMenu(false)}
              className="mt-2 flex-row items-center justify-center p-4">
              <Text className="text-lg font-semibold text-gray-600">Cancel</Text>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      )}
    </View>
  );
}
