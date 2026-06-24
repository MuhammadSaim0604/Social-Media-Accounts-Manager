import {
  Platform,
  PermissionsAndroid,
  Alert,
  Linking,
  AppState,
} from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import * as IntentLauncher from "expo-intent-launcher";

const IS_ANDROID = Platform.OS === "android";

export const SAM_BASE_DIR = IS_ANDROID
  ? "file:///storage/emulated/0/SAM/"
  : `${FileSystem.documentDirectory}SAM/`;

export const SAM_CACHE_DIR = `${SAM_BASE_DIR}cache/`;
export const SAM_SHOTS_DIR = `${SAM_BASE_DIR}shots/`;
export const SAM_MERGED_UPLOADED_DIR = `${SAM_BASE_DIR}merged_uploaded/`;

export const ALL_SAM_DIRS = [
  SAM_BASE_DIR,
  SAM_CACHE_DIR,
  SAM_SHOTS_DIR,
  SAM_MERGED_UPLOADED_DIR,
];

let _permissionGranted = false;
let _inflight: Promise<boolean> | null = null;

async function _checkManagePermission(): Promise<boolean> {
  try {
    return await PermissionsAndroid.check(
      "android.permission.MANAGE_EXTERNAL_STORAGE" as any,
    );
  } catch {
    return false;
  }
}
function _waitForForeground(): Promise<void> {
  return new Promise((resolve) => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        sub.remove();
        resolve();
      }
    });
  });
}
async function _doRequest(): Promise<boolean> {
  if (!IS_ANDROID) return true;

  const apiLevel = typeof Platform.Version === "number" ? Platform.Version : 0;

  if (apiLevel >= 30) {
    const alreadyGranted = await _checkManagePermission();
    if (alreadyGranted) return true;

    return new Promise((resolve) => {
      Alert.alert(
        "Storage Permission Required",
        'ContentPro needs "All Files Access" to save videos to the SAM folder.\n\nTap "Open Settings", then enable "Allow access to manage all files".',
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => resolve(false),
          },
          {
            text: "Open Settings",
            onPress: async () => {
              let usedLinking = false;
              try {
                await IntentLauncher.startActivityAsync(
                  "android.settings.MANAGE_APP_ALL_FILES_ACCESS_PERMISSION",
                  { data: "package:com.contentpro.app" },
                );
              } catch {
                usedLinking = true;
                Linking.openSettings();
              }

              if (usedLinking) {
                await _waitForForeground();
              }
              const granted = await _checkManagePermission();
              resolve(granted);
            },
          },
        ],
      );
    });
  }

  const alreadyHave = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
  );
  if (alreadyHave) return true;

  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    {
      title: "Storage Permission Required",
      message:
        "ContentPro needs storage access to save videos to the SAM folder.",
      buttonPositive: "Allow",
      buttonNegative: "Deny",
    },
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}
export async function requestStoragePermission(): Promise<boolean> {
  if (!IS_ANDROID) return true;
  if (_permissionGranted) return true;
  if (_inflight) return _inflight;
  _inflight = _doRequest()
    .then((granted) => {
      if (granted) _permissionGranted = true;
      _inflight = null;
      return granted;
    })
    .catch(() => {
      _inflight = null;
      return false;
    });
  return _inflight;
}

async function _tryMakeDir(dir: string): Promise<boolean> {
  try {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    return true;
  } catch (e: any) {
    const msg = String(e?.message ?? "");
    console.log(msg)
    if (msg.includes("already exists") || msg.includes("EEXIST")) {
      return true;
    }
    return false;
  }
}

export async function ensureSamDirs(): Promise<boolean> {
  const granted = await requestStoragePermission();
  if (!granted) return false;

  let allOk = true;
  for (const dir of ALL_SAM_DIRS) {
    const ok = await _tryMakeDir(dir);
    if (!ok) allOk = false;
  }
  return allOk;
}
export async function ensureDir(dir: string): Promise<boolean> {
  return _tryMakeDir(dir);
}

export async function copyToSamDir(
  sourceUri: string,
  destDir: string,
  fileName: string,
): Promise<string | null> {
  try {
    const destUri = `${destDir}${fileName}`;
    await FileSystem.copyAsync({ from: sourceUri, to: destUri });
    return destUri;
  } catch {
    try {
      await _tryMakeDir(destDir);
      const destUri = `${destDir}${fileName}`;
      await FileSystem.copyAsync({ from: sourceUri, to: destUri });
      return destUri;
    } catch {
      return null;
    }
  }
}
