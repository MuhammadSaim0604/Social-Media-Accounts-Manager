import React, { useEffect, useCallback, useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useAccountsStore } from "../../store/accounts.store";
import { RootStackParamList, SocialMediaAccount } from "../../types";
import Card from "../../components/common/Card";
import Button from "../../components/common/Button";
import SearchBar from "../../components/common/SearchBar";
import EmptyState from "../../components/common/EmptyState";
import LoadingSpinner from "../../components/common/LoadingSpinner";

type Nav = NativeStackNavigationProp<RootStackParamList>;

function AccountRow({
  account,
  onPress,
  onDelete,
}: {
  account: SocialMediaAccount;
  onPress: () => void;
  onDelete: () => void;
}) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.75} className="mb-3">
      <Card>
        <View className="flex-row items-start justify-between">
          <View className="flex-1">
            <Text className="text-textPrimary font-semibold text-base">
              {account.name}
            </Text>
            <Text className="text-primary text-xs mt-0.5 font-medium">
              {account.niche}
            </Text>
            {account.description ? (
              <Text
                className="text-textSecondary text-xs mt-1"
                numberOfLines={2}
              >
                {account.description}
              </Text>
            ) : null}
            <View className="flex-row items-center gap-3 mt-3">
              <Text className="text-textMuted text-xs">
                🎬 {account._count?.projects ?? 0} projects
              </Text>
              <Text className="text-textMuted text-xs">
                📱 {account.platforms?.length ?? 0} platforms
              </Text>
            </View>
          </View>
          <TouchableOpacity
            onPress={onDelete}
            className="bg-danger/10 p-2 rounded-lg ml-3"
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Text className="text-danger text-sm">🗑</Text>
          </TouchableOpacity>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

export default function AccountsListScreen() {
  const navigation = useNavigation<Nav>();
  const { accounts, isLoading, fetchAccounts, deleteAccount } =
    useAccountsStore();
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleDelete = useCallback(
    (id: string, name: string) => {
      Alert.alert(
        "Delete Account",
        `Delete "${name}" and all its projects?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => deleteAccount(id),
          },
        ]
      );
    },
    [deleteAccount]
  );

  const filtered = useMemo(() => {
    if (!search.trim()) return accounts;
    const q = search.trim().toLowerCase();
    return accounts.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.niche.toLowerCase().includes(q) ||
        (a.description?.toLowerCase().includes(q) ?? false)
    );
  }, [accounts, search]);

  if (isLoading && accounts.length === 0) {
    return <LoadingSpinner message="Loading accounts..." />;
  }

  return (
    <SafeAreaView className="flex-1 bg-bg" edges={["bottom"]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerClassName="px-4 pb-24 pt-2"
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={fetchAccounts}
            tintColor="#6c63ff"
          />
        }
        ListHeaderComponent={
          <View className="mb-3 mt-2">
            <SearchBar
              value={search}
              onChangeText={setSearch}
              placeholder="Search accounts by name or niche..."
            />
            {search.length > 0 && (
              <Text className="text-textMuted text-xs mt-2 px-1">
                {filtered.length} of {accounts.length} accounts
              </Text>
            )}
          </View>
        }
        ListEmptyComponent={
          search.length > 0 ? (
            <EmptyState
              title="No accounts match"
              subtitle={`No results for "${search}"`}
              icon="🔍"
            />
          ) : (
            <EmptyState
              title="No accounts yet"
              subtitle="Create your first social media account to get started"
              icon="📱"
            />
          )
        }
        renderItem={({ item }) => (
          <AccountRow
            account={item}
            onPress={() =>
              navigation.navigate("AccountDetail", { accountId: item.id })
            }
            onDelete={() => handleDelete(item.id, item.name)}
          />
        )}
      />
      <View className="absolute bottom-6 left-4 right-4">
        <Button
          title="+ New Account"
          onPress={() => navigation.navigate("CreateAccount")}
          size="lg"
        />
      </View>
    </SafeAreaView>
  );
}
