import { Platform, PermissionsAndroid, Alert, Linking } from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";

const IS_ANDROID = Platform.OS === "android";

export const SAM_BASE_DIR = IS_ANDROID
  ? "file:///storage/emulated/0/SAM/"
  : `${FileSystem.documentDirectory}SAM/`;

export const SAM_CACHE_DIR = `${SAM_BASE_DIR}cache/`;
export const SAM_SHOTS_DIR = `${SAM_BASE_DIR}shots/`;
export const SAM_MERGED_UPLOADED_DIR = `${SAM_BASE_DIR}merged_uploaded/`;

export const ALL_SAM_DIRS = [SAM_BASE_DIR, SAM_CACHE_DIR, SAM_SHOTS_DIR, SAM_MERGED_UPLOADED_DIR];

let _permissionGranted: boolean | null = null;

export async function requestStoragePermission(): Promise<boolean> {
  if (!IS_ANDROID) return true;
  if (_permissionGranted === true) return true;

  const apiLevel = typeof Platform.Version === "number" ? Platform.Version : 0;

  if (apiLevel >= 30) {
    const alreadyGranted = await PermissionsAndroid.check(
      "android.permission.MANAGE_EXTERNAL_STORAGE" as any
    );
    if (alreadyGranted) {
      _permissionGranted = true;
      return true;
    }

    return new Promise((resolve) => {
      Alert.alert(
        "Storage Permission Required",
        "ContentPro needs \"All Files Access\" to save videos to the SAM folder on your device.\n\nTap \"Open Settings\", then enable \"Allow access to manage all files\".",
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => resolve(false),
          },
          {
            text: "Open Settings",
            onPress: async () => {
              try {
                await IntentLauncher.startActivityAsync(
                  "android.settings.MANAGE_APP_ALL_FILES_ACCESS_PERMISSION",
                  { data: "package:com.contentpro.app" }
                );
              } catch {
                await Linking.openSettings();
              }
              const grantedNow = await PermissionsAndroid.check(
                "android.permission.MANAGE_EXTERNAL_STORAGE" as any
              );
              if (grantedNow) _permissionGranted = true;
              resolve(grantedNow);
            },
          },
        ]
      );
    });
  }

  const existing = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE
  );
  if (existing) {
    _permissionGranted = true;
    return true;
  }

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    {
      title: "Storage Permission Required",
      message: "ContentPro needs storage access to save videos to the SAM folder.",
      buttonPositive: "Allow",
      buttonNegative: "Deny",
    }
  );
  const granted = result === PermissionsAndroid.RESULTS.GRANTED;
  if (granted) _permissionGranted = true;
  return granted;
}

export async function ensureSamDirs(): Promise<boolean> {
  const granted = await requestStoragePermission();
  if (!granted) return false;

  try {
    for (const dir of ALL_SAM_DIRS) {
      const info = await FileSystem.getInfoAsync(dir);
      if (!info.exists) {
        await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export async function copyToSamDir(
  sourceUri: string,
  destDir: string,
  fileName: string
): Promise<string | null> {
  try {
    const ok = await ensureSamDirs();
    if (!ok) return null;
    const destUri = `${destDir}${fileName}`;
    await FileSystem.copyAsync({ from: sourceUri, to: destUri });
    return destUri;
  } catch {
    return null;
  }
}
