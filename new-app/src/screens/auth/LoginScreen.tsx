import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../../store/auth.store";
import { setBaseUrl } from "../../api/client";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";

export default function LoginScreen() {
  const { login, register, isLoading, error, clearError } = useAuthStore();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [serverUrl, setServerUrl] = useState("http://13.53.115.176:4000/api");

  async function handleSubmit() {
    if (!username.trim() || !password.trim()) {
      Alert.alert("Error", "Username and password are required");
      return;
    }
    setBaseUrl(serverUrl.trim());
    try {
      if (mode === "login") {
        await login(username.trim(), password.trim());
      } else {
        await register(username.trim(), password.trim());
      }
    } catch {
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-bg">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          className="flex-1"
          contentContainerClassName="flex-grow justify-center px-6 py-10"
          keyboardShouldPersistTaps="handled"
        >
          <View className="mb-10">
            <Text className="text-4xl font-bold text-textPrimary">
              ContentPro
            </Text>
            <Text className="text-textSecondary text-base mt-2">
              AI Video Production Manager
            </Text>
          </View>

          {error && (
            <TouchableOpacity
              onPress={clearError}
              className="bg-danger/20 border border-danger/30 rounded-xl px-4 py-3 mb-4"
            >
              <Text className="text-danger text-sm">{error}</Text>
            </TouchableOpacity>
          )}

          <Input
            label="Server URL"
            value={serverUrl}
            onChangeText={setServerUrl}
            placeholder="http://192.168.1.x:3000"
            autoCapitalize="none"
            keyboardType="url"
          />

          <Input
            label="Username"
            value={username}
            onChangeText={setUsername}
            placeholder="Enter username"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Input
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Enter password"
            secureTextEntry
          />

          <Button
            title={mode === "login" ? "Sign In" : "Create Account"}
            loading={isLoading}
            onPress={handleSubmit}
            size="lg"
            className="mt-2"
          />

          <TouchableOpacity
            className="mt-6 items-center"
            onPress={() => {
              clearError();
              setMode(mode === "login" ? "register" : "login");
            }}
          >
            <Text className="text-textSecondary text-sm">
              {mode === "login"
                ? "Don't have an account? "
                : "Already have an account? "}
              <Text className="text-primary font-semibold">
                {mode === "login" ? "Register" : "Sign In"}
              </Text>
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
