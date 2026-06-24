import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAccountsStore } from "../../store/accounts.store";
import { useProjectsStore } from "../../store/projects.store";
import { RootStackParamList, SocialMediaAccount } from "../../types";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;
type Route = RouteProp<RootStackParamList, "CreateProject">;

export default function CreateProjectScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<Route>();
  const preSelectedAccountId = route.params?.accountId ?? null;
  const preSelectedAccountName = route.params?.accountName ?? null;

  const { accounts, isLoading: accountsLoading, fetchAccounts } = useAccountsStore();
  const { createProject, isLoading: creating } = useProjectsStore();

  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(preSelectedAccountId);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchAccounts();
  }, []);

  const filteredAccounts = accounts.filter((a: SocialMediaAccount) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return a.name.toLowerCase().includes(q) || a.niche.toLowerCase().includes(q);
  });

  async function handleCreate() {
    if (!selectedAccountId) {
      Alert.alert("Select Account", "Please select an account first.");
      return;
    }
    try {
      const project = await createProject(selectedAccountId);
      navigation.replace("UploadProjectVideos", {
        projectId: project.id,
        accountName: project.account?.name,
      });
    } catch (err: unknown) {
      Alert.alert("Error", err instanceof Error ? err.message : "Failed to create project");
    }
  }

  if (accountsLoading && accounts.length === 0) {
    return <LoadingSpinner message="Loading accounts..." />;
  }

  const selectedAccount = preSelectedAccountId
    ? accounts.find((a) => a.id === preSelectedAccountId)
    : null;

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-4 py-4 pb-10"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {preSelectedAccountId && (
          <Card className="mb-4 border-accent bg-accent/5">
            <Text className="text-textMuted text-xs mb-0.5">Creating project for</Text>
            <Text className="text-accent font-bold text-base">
              {preSelectedAccountName ?? selectedAccount?.name ?? "Selected Account"}
            </Text>
          </Card>
        )}

        <Text className="text-textSecondary text-xs font-semibold uppercase tracking-widest mb-3">
          {preSelectedAccountId ? "Confirm Account" : "Select Account"}
        </Text>

        <View className="flex-row items-center bg-surfaceHigh border border-border rounded-xl px-3 mb-4 gap-2">
          <Text className="text-textMuted text-base">🔍</Text>
          <TextInput
            className="flex-1 py-3 text-textPrimary text-sm"
            placeholder="Search by name or niche…"
            placeholderTextColor="#666"
            value={search}
            onChangeText={setSearch}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Text className="text-textMuted text-base">✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {filteredAccounts.length === 0 && accounts.length === 0 ? (
          <Card>
            <Text className="text-textMuted text-sm text-center py-4">
              No accounts found. Create an account first.
            </Text>
            <Button
              title="Create Account"
              variant="secondary"
              onPress={() => navigation.navigate("CreateAccount")}
            />
          </Card>
        ) : filteredAccounts.length === 0 ? (
          <Card>
            <Text className="text-textMuted text-sm text-center py-4">
              No accounts match "{search}"
            </Text>
          </Card>
        ) : (
          <View className="gap-3 mb-6">
            {filteredAccounts.map((account: SocialMediaAccount) => {
              const selected = selectedAccountId === account.id;
              return (
                <TouchableOpacity
                  key={account.id}
                  onPress={() => setSelectedAccountId(account.id)}
                  activeOpacity={0.75}
                >
                  <Card
                    className={`flex-row items-center gap-3 ${
                      selected ? "border-accent bg-accent/5" : ""
                    }`}
                  >
                    <View
                      className={`w-5 h-5 rounded-full border-2 items-center justify-center ${
                        selected ? "bg-accent border-accent" : "border-border"
                      }`}
                    >
                      {selected && (
                        <Text className="text-white text-xs font-bold">✓</Text>
                      )}
                    </View>
                    <View className="flex-1">
                      <Text className="text-textPrimary font-semibold">
                        {account.name}
                      </Text>
                      <Text className="text-textMuted text-xs mt-0.5">
                        {account.niche}
                      </Text>
                    </View>
                    {account.platforms && account.platforms.length > 0 && (
                      <Text className="text-textMuted text-xs">
                        {account.platforms.length} platform
                        {account.platforms.length !== 1 ? "s" : ""}
                      </Text>
                    )}
                  </Card>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {selectedAccountId && (
          <Button
            title={creating ? "Creating…" : "Create Project & Upload Videos →"}
            size="lg"
            onPress={handleCreate}
            loading={creating}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
