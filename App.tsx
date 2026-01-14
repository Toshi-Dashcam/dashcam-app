import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import './global.css';
import { HomeScreen } from 'components/views/HomeScreen';
import { NavigationContainer } from '@react-navigation/native';
import { VideoPlayerScreen } from 'components/views/VideoPlayerScreen';
import { Video } from 'types/video';

export type RootStackParamList = {
  Home: { deletedVideoName?: string; lockedVideoName?: string; lockedState?: boolean } | undefined;
  VideoPlayer: {
    video: Video;
  };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
          }}>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="VideoPlayer" component={VideoPlayerScreen} />
        </Stack.Navigator>
        <StatusBar style="dark" backgroundColor="#e7f7ff" />
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
