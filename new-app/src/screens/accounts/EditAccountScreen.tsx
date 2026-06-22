import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAccountsStore } from "../../store/accounts.store";
import { RootStackParamList } from "../../types";
import Button from "../../components/common/Button";
import Input from "../../components/common/Input";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "EditAccount">;

export default function EditAccountScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const { accountId } = route.params;
  const { selectedAccount, isLoading, updateAccount } = useAccountsStore();
  const [name, setName] = useState(selectedAccount?.name || "");
  const [niche, setNiche] = useState(selectedAccount?.niche || "");
  const [description, setDescription] = useState(selectedAccount?.description || "");

  useEffect(() => {
    if (selectedAccount) {
      setName(selectedAccount.name);
      setNiche(selectedAccount.niche);
      setDescription(selectedAccount.description);
    }
  }, [selectedAccount]);

  async function handleSave() {
    if (!name.trim() || !niche.trim()) {
      Alert.alert("Required", "Name and niche are required");
      return;
    }
    try {
      await updateAccount(accountId, { name: name.trim(), niche: niche.trim(), description: description.trim() });
      navigation.goBack();
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to update");
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1" contentContainerClassName="px-4 py-6" keyboardShouldPersistTaps="handled">
          <Input label="Account Name *" value={name} onChangeText={setName} placeholder="e.g. Orange Cat Channel" />
          <Input label="Niche *" value={niche} onChangeText={setNiche} placeholder="e.g. AI Cat Stories" />
          <Input
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="What kind of content?"
            multiline
            numberOfLines={3}
            className="h-24"
          />
          <View className="gap-3 mt-2">
            <Button title="Save Changes" onPress={handleSave} loading={isLoading} size="lg" />
            <Button title="Cancel" variant="ghost" onPress={() => navigation.goBack()} size="lg" />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
