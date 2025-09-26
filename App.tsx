import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { MaterialIcons } from '@expo/vector-icons';
import { useCallback, useEffect } from 'react';
import { ColorValue, View, ActivityIndicator } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import HomeScreen from './src/screens/Home';
import AddScreen from './src/screens/Add';
import ReportScreen from './src/screens/Report';
import EditScreen from './src/screens/Edit';
import LoginScreen from './src/screens/Login';
import { colors, paperTheme } from './src/theme';
import type { RootStackParamList, RootTabParamList } from './src/navigation/types';
import { useAuthStore } from './src/store/useAuthStore';
import { authService } from './src/services/AuthService';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator();

const TabsNavigator = () => {
  const renderIcon = useCallback((routeName: keyof RootTabParamList, color: ColorValue, size: number) => {
    switch (routeName) {
      case 'Home':
        return <MaterialIcons name="home" size={size} color={color} />;
      case 'Add':
        return <MaterialIcons name="add-circle-outline" size={size} color={color} />;
      case 'Report':
        return <MaterialIcons name="bar-chart" size={size} color={color} />;
      default:
        return <MaterialIcons name="circle" size={size} color={color} />;
    }
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: paperTheme.colors.background },
        headerTitleStyle: { color: paperTheme.colors.onSurface },
        tabBarActiveTintColor: paperTheme.colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: paperTheme.colors.surface },
        headerShadowVisible: false,
        tabBarIcon: ({ color, size }) => renderIcon(route.name, color, size),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Add" component={AddScreen} />
      <Tab.Screen name="Report" component={ReportScreen} />
    </Tab.Navigator>
  );
};

const App = () => {
  const { isLoggedIn, isLoading, setUser } = useAuthStore();

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChanged((user) => {
      setUser(user);
    });
    return () => unsubscribe();
  }, [setUser]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider theme={paperTheme}>
        <NavigationContainer
          theme={{
            ...DefaultTheme,
            colors: {
              ...DefaultTheme.colors,
              background: paperTheme.colors.background,
              card: paperTheme.colors.surface,
              primary: paperTheme.colors.primary,
              text: paperTheme.colors.onSurface,
              border: paperTheme.colors.outline,
            },
          }}
        >
          <StatusBar style="dark" />
          <Stack.Navigator>
            {isLoggedIn ? (
              <>
                <Stack.Screen name="Tabs" component={TabsNavigator} options={{ headerShown: false }} />
                <Stack.Screen
                  name="Edit"
                  component={EditScreen}
                  options={{
                    title: 'লেনদেন সম্পাদনা',
                  }}
                />
              </>
            ) : (
              <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
            )}
          </Stack.Navigator>
        </NavigationContainer>
      </PaperProvider>
    </GestureHandlerRootView>
  );
};

export default App;
