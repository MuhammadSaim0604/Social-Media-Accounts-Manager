import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuthStore } from "../store/auth.store";
import { useVideoCacheStore } from "../store/videoCache.store";
import { RootStackParamList } from "../types";

import LoginScreen from "../screens/auth/LoginScreen";
import DashboardScreen from "../screens/dashboard/DashboardScreen";
import AccountsListScreen from "../screens/accounts/AccountsListScreen";
import CreateAccountScreen from "../screens/accounts/CreateAccountScreen";
import AccountDetailScreen from "../screens/accounts/AccountDetailScreen";
import EditAccountScreen from "../screens/accounts/EditAccountScreen";
import PlatformsListScreen from "../screens/platforms/PlatformsListScreen";
import AddPlatformScreen from "../screens/platforms/AddPlatformScreen";
import PendingReviewsScreen from "../screens/projects/PendingReviewsScreen";
import ProjectDetailScreen from "../screens/projects/ProjectDetailScreen";
import ShotArrangementScreen from "../screens/projects/ShotArrangementScreen";
import MergeConfirmScreen from "../screens/projects/MergeConfirmScreen";
import AccountProjectsScreen from "../screens/projects/AccountProjectsScreen";
import AllProjectsScreen from "../screens/projects/AllProjectsScreen";
import VideoLibraryScreen from "../screens/videos/VideoLibraryScreen";
import VideoDetailScreen from "../screens/videos/VideoDetailScreen";
import LoadingScreen from "../screens/LoadingScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const { user, isInitialized, initialize } = useAuthStore();
  const { rehydrate } = useVideoCacheStore();

  useEffect(() => {
    initialize();
  }, []);

  useEffect(() => {
    if (user) {
      rehydrate();
    }
  }, [user]);

  if (!isInitialized) return <LoadingScreen />;

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: "#1a1a1a" },
          headerTintColor: "#f5f5f5",
          headerTitleStyle: { fontWeight: "700" },
          contentStyle: { backgroundColor: "#0f0f0f" },
          animation: "slide_from_right",
        }}
      >
        {!user ? (
          <Stack.Screen
            name="Login"
            component={LoginScreen}
            options={{ headerShown: false }}
          />
        ) : (
          <>
            <Stack.Screen
              name="Dashboard"
              component={DashboardScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AccountsList"
              component={AccountsListScreen}
              options={{ title: "Accounts" }}
            />
            <Stack.Screen
              name="CreateAccount"
              component={CreateAccountScreen}
              options={{ title: "New Account" }}
            />
            <Stack.Screen
              name="AccountDetail"
              component={AccountDetailScreen}
              options={{ title: "Account" }}
            />
            <Stack.Screen
              name="EditAccount"
              component={EditAccountScreen}
              options={{ title: "Edit Account" }}
            />
            <Stack.Screen
              name="PlatformsList"
              component={PlatformsListScreen}
              options={{ title: "Platforms" }}
            />
            <Stack.Screen
              name="AddPlatform"
              component={AddPlatformScreen}
              options={{ title: "Add Platform" }}
            />
            <Stack.Screen
              name="PendingReviews"
              component={PendingReviewsScreen}
              options={{ title: "Pending Reviews" }}
            />
            <Stack.Screen
              name="ProjectDetail"
              component={ProjectDetailScreen}
              options={{ title: "Project Shots" }}
            />
            <Stack.Screen
              name="ShotArrangement"
              component={ShotArrangementScreen}
              options={{ title: "Arrange Shots" }}
            />
            <Stack.Screen
              name="MergeConfirm"
              component={MergeConfirmScreen}
              options={{ title: "Confirm Merge" }}
            />
            <Stack.Screen
              name="AccountProjects"
              component={AccountProjectsScreen}
              options={({ route }) => ({
                title: route.params.accountName
                  ? `${route.params.accountName} — Projects`
                  : "Account Projects",
              })}
            />
            <Stack.Screen
              name="AllProjects"
              component={AllProjectsScreen}
              options={{ title: "All Projects" }}
            />
            <Stack.Screen
              name="VideoLibrary"
              component={VideoLibraryScreen}
              options={{ title: "Video Library" }}
            />
            <Stack.Screen
              name="VideoDetail"
              component={VideoDetailScreen}
              options={{ title: "Merged Video" }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
