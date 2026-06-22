import React, { useState } from "react";
import {
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAccountsStore } from "../../store/accounts.store";
import { RootStackParamList } from "../../types";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";

type Nav = NativeStackNavigationProp<RootStackParamList>;

export default function CreateAccountScreen() {
  const navigation = useNavigation<Nav>();
  const { createAccount, isLoading } = useAccountsStore();
  const [name, setName] = useState("");
  const [niche, setNiche] = useState("");
  const [description, setDescription] = useState("");

  async function handleCreate() {
    if (!name.trim() || !niche.trim()) {
      Alert.alert("Required", "Account name and niche are required");
      return;
    }
    try {
      const account = await createAccount({
        name: name.trim(),
        niche: niche.trim(),
        description: description.trim(),
      });
      navigation.replace("AccountDetail", { accountId: account.id });
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to create account");
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerClassName="px-4 py-6"
          keyboardShouldPersistTaps="handled"
        >
          <Text className="text-textSecondary text-sm mb-6">
            Social media accounts are content containers. Each account has its
            own niche, platforms, and gets a unique webhook URL for n8n.
          </Text>

          <Input
            label="Account Name *"
            value={name}
            onChangeText={setName}
            placeholder="e.g. Orange Cat Channel"
          />
          <Input
            label="Niche *"
            value={niche}
            onChangeText={setNiche}
            placeholder="e.g. AI Cat Stories"
          />
          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="What kind of content?"
            multiline
            numberOfLines={3}
            className="h-24 text-top"
          />

          <Button
            title="Create Account"
            onPress={handleCreate}
            loading={isLoading}
            size="lg"
            className="mt-2"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
