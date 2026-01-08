import { useRef, useState } from 'react';
import { Text, View } from 'react-native';

// Separate SeekBar component with drag/scrub interaction
interface SeekBarProps {
  currentTime: number;
  duration: number;
  onSeek: (percentage: number) => void;
  onSeekStart: () => void;
  onSeekEnd: () => void;
}

export function SeekBar({ currentTime, duration, onSeek, onSeekStart, onSeekEnd }: SeekBarProps) {
  const [barWidth, setBarWidth] = useState(0);
  const [barX, setBarX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPosition, setDragPosition] = useState(0);
  const barRef = useRef<View>(null);

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;
  const displayPercentage = isDragging ? dragPosition : progressPercentage;

  const handleLayout = (event: any) => {
    const { width } = event.nativeEvent.layout;
    setBarWidth(width);

    // Get absolute X position
    if (barRef.current) {
      barRef.current.measureInWindow((x: number) => {
        setBarX(x);
      });
    }
  };

  const handleTouchStart = (event: any) => {
    setIsDragging(true);
    onSeekStart();

    if (barRef.current) {
      barRef.current.measureInWindow((x: number) => {
        setBarX(x);
        updatePosition(event.nativeEvent.pageX, x);
      });
    }
  };

  const handleTouchMove = (event: any) => {
    if (isDragging) {
      updatePosition(event.nativeEvent.pageX, barX);
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
    onSeek(dragPosition);
    onSeekEnd();
  };

  const updatePosition = (touchX: number, barXPos: number) => {
    const relativeX = touchX - barXPos;
    const percentage = Math.max(0, Math.min(100, (relativeX / barWidth) * 100));
    setDragPosition(percentage);
  };

  return (
    <View>
      <View
        ref={barRef}
        onLayout={handleLayout}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        style={{ height: 32, justifyContent: 'center' }}>
        <View
          style={{
            height: 8,
            backgroundColor: '#4B5563',
            borderRadius: 4,
            position: 'relative',
            overflow: 'hidden',
          }}>
          <View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: `${Math.min(100, Math.max(0, displayPercentage))}%`,
              backgroundColor: 'white',
              borderRadius: 4,
            }}
          />
        </View>

        {duration > 0 && (
          <View
            style={{
              position: 'absolute',
              width: isDragging ? 20 : 16,
              height: isDragging ? 20 : 16,
              borderRadius: isDragging ? 10 : 8,
              backgroundColor: 'white',
              left: `${Math.min(100, Math.max(0, displayPercentage))}%`,
              marginLeft: isDragging ? -10 : -8,
              top: isDragging ? 6 : 8,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.3,
              shadowRadius: 3,
              elevation: 5,
            }}
          />
        )}
      </View>

      <View className="mt-1 flex-row justify-between">
        <Text className="text-xs text-white">
          {formatTime(isDragging ? (dragPosition / 100) * duration : currentTime)}
        </Text>
        <Text className="text-xs text-white">{formatTime(duration)}</Text>
      </View>
    </View>
  );
}

function formatTime(seconds: number): string {
  if (!seconds || isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
