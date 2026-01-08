import React from 'react';
import { View, ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  className?: string;
}

export function Card({ className, ...props }: CardProps) {
  return (
    <View
      className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950"
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: CardProps) {
  return <View className="flex flex-col space-y-1.5 p-6" {...props} />;
}

export function CardTitle({ className, ...props }: CardProps) {
  return <View className="leading-none font-semibold tracking-tight" {...props} />;
}

export function CardContent({ className, ...props }: CardProps) {
  return <View className="p-6 pt-0" {...props} />;
}

export function CardFooter({ className, ...props }: CardProps) {
  return <View className="flex flex-row items-center p-6 pt-0" {...props} />;
}
