# Unlock Paradise TestFlight setup

## Confirmed project details

| Item                                                     | Value                                       |
| -------------------------------------------------------- | ------------------------------------------- |
| App name                                                 | Unlock Paradise                             |
| iOS Bundle ID                                            | `ph.unlockparadise.ios`                     |
| Apple Developer Team ID                                  | `GV479WY96F`                                |
| App Store Connect Apple ID                               | `6845878996`                                |
| App Store Connect SKU                                    | `unlock-paradise-ios`                       |
| Marketing version and latest iOS build in the repository | `0.1.0` and `11`                            |
| Existing Expo project ID                                 | `35ec9dc1-fe91-4b03-aed9-3c8c4be3031c`      |
| Expo project                                             | `@ayerx/unlock-paradise-mobile`             |
| TestFlight backend                                       | `https://unlockparadise-staging.vercel.app` |
| EAS build profile, environment, and update channel       | `testflight`, `preview`, `testflight`       |

Ayer’s Windows CLI is signed in as `ayerx` and can manage the existing project’s preview environment. The five staging client variables match `.env.local`. The resolved `testflight` profile uses the `preview` environment, the `testflight` update channel, the fingerprint runtime policy, and the production APNs entitlement. EAS saved Leon’s distribution certificate and App Store provisioning profile and used them to build `0.1.0 (11)`. The managed App Store Connect key successfully uploaded it to Apple on December 11, 2026. EAS also has a push key assigned to the iOS bundle under Leon’s team. Push delivery still needs a physical iPhone test. [First iOS build](https://expo.dev/accounts/ayerx/projects/unlock-paradise-mobile/builds/fbf181ed-bc50-4166-a6e4-660f8e187c2c) · [First upload](https://expo.dev/accounts/ayerx/projects/unlock-paradise-mobile/submissions/1c16e2cf-3eb8-42b7-8c9f-d28e193ed3c8)

Apple registered `ph.unlockparadise.ios` under Leon’s team with Push Notifications and Associated Domains enabled. Ayer has App Manager access to the app. The **Unlock Paradise Internal Testing** group has automatic distribution enabled, contains build `0.1.0 (11)`, and shows both Leon and Ayer as invited. Apple processed the build and cleared its export compliance declaration. The bundle identifier differs from the original Xcode testing build, so the first TestFlight install is separate. [Internal testing group](https://appstoreconnect.apple.com/teams/b20c760c-a4b6-4827-ac8a-9a267031f3ea/apps/6845878996/testflight/groups/581a1afa-a545-4556-9729-eca22a5cf302)

The EAS preview environment includes Leon’s Team ID. The TestFlight profile includes Associated Domains during local credential setup and cloud builds. The staging Vercel project has `IOS_APP_LINK_TEAM_ID=GV479WY96F`. Both the staging association endpoint and Apple’s association cache returned `GV479WY96F.ph.unlockparadise.ios` for `/place/*`. The website source change is in commit `76ecc0c` on `codex/testflight-universal-links`. [Staging association](https://unlockparadise-staging.vercel.app/.well-known/apple-app-site-association) · [Apple’s cached association](https://app-site-association.cdn-apple.com/a/v1/unlockparadise-staging.vercel.app)

## Signing and push credentials

When renewing the distribution certificate or provisioning profile, select Leon’s team and the `testflight` profile in EAS. Reuse valid matching credentials when available. APNs push credentials are managed separately from build signing. [Expo signing roles](https://docs.expo.dev/app-signing/apple-developer-program-roles-and-permissions/) · [Expo push credentials](https://docs.expo.dev/push-notifications/push-notifications-setup/)

The **Unlock Paradise EAS Submit** App Manager team key is already configured in Expo. Keep the one-time `.p8` backup secure. The APNs key and submission key have separate purposes. [Apple API key setup](https://developer.apple.com/help/app-store-connect/get-started/app-store-connect-api/) · [Expo Submit](https://docs.expo.dev/submit/ios/)

Keep passwords, verification codes and key files in their respective sign-in and credential screens.

## Ayer’s Expo setup on Windows

Run the following in PowerShell.

```powershell
Set-Location 'C:\Users\Ayer\Desktop\unlock-paradise-mobile'
npx --yes eas-cli@28.2.0 login
npx --yes eas-cli@28.2.0 whoami
npx --yes eas-cli@28.2.0 project:info
```

Confirm the project ID above, the Expo account or organization that owns it, and your build and credentials access. Give Leon appropriate Expo access through that organization if needed. Apple ownership stays with Leon. Reuse the existing project to keep push registration consistent.

If Expo opens in the browser but `whoami` still reports signed out, run `npx --yes eas-cli@28.2.0 login --device` and complete the approval until the CLI confirms sign-in.

Open the existing project’s **Environment variables** page and select the **preview** environment. Match these values to the working local staging configuration in `.env.local`.

| Variable                               | Expected configuration                                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_API_BASE_URL`             | `https://unlockparadise-staging.vercel.app`                                                                |
| `EXPO_PUBLIC_SUPABASE_URL`             | `https://namkxlsdjnopixhzrvyl.supabase.co`                                                                 |
| `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The staging publishable or legacy anon key                                                                 |
| `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN`      | The working public Mapbox token beginning with `pk.`                                                       |
| `EXPO_PUBLIC_EAS_PROJECT_ID`           | Optional. If already set, match the configured project ID.                                                 |
| `IOS_APP_LINK_TEAM_ID`                 | Leon’s Team ID when Associated Domains is enabled. Use the same value for the site’s association response. |

Use EAS **Plain text** or **Sensitive** visibility for variables required by Expo Update. Values prefixed with `EXPO_PUBLIC_` are embedded in the app. Use the existing Expo signing screens for distribution and API credentials. [Expo environment variables](https://docs.expo.dev/eas/environment-variables/usage/)

```powershell
npx --yes eas-cli@28.2.0 credentials --platform ios
npx --yes eas-cli@28.2.0 config --platform ios --profile testflight
```

Select **testflight** in the credentials menu. Verify that the distribution certificate and App Store provisioning profile belong to Leon’s team and that the managed App Store Connect API key is available for submission.

The submission profile in [eas.json](../eas.json) points to Apple ID `6845878996`. The TestFlight profile increments `expo.ios.buildNumber` in [app.json](../app.json) automatically. Save and commit the resulting build number after queuing each build so the next checkout starts from it. The project-wide versioning policy remains local for the Android release workflow. [Expo app version management](https://docs.expo.dev/build-reference/app-versions/)

## First TestFlight build

```powershell
npx expo-doctor
npx --yes eas-cli@28.2.0 build --platform ios --profile testflight --non-interactive
```

Record the EAS build ID and confirm the successful artifact belongs to the intended commit and iOS profile. Then submit that build by ID.

```powershell
npx --yes eas-cli@28.2.0 submit --platform ios --profile testflight --id '<EAS build ID>' --non-interactive
```

In App Store Connect, open **Unlock Paradise → TestFlight → Internal Testing**. Use or create **Unlock Paradise Internal Testing**, add the intended App Store Connect testers, and assign the processed build if automatic distribution is off. Complete any applicable export compliance questions for the actual archive. Leon and Ayer can then accept their invitation in [TestFlight](https://apps.apple.com/app/testflight/id899247664). [Apple’s internal tester guide](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers/) · [Export compliance](https://developer.apple.com/help/app-store-connect/manage-app-information/overview-of-export-compliance/)

On a physical iPhone, verify launch and Mapbox, sign-in, itinerary creation, notification permission and receipt, and a shared `/place/` link when the Team ID is configured on both sides. Keep the build ID, version, build number and device result together.

For the next native build, if the app and bundled SDKs still use only exempt encryption, set `ios.infoPlist.ITSAppUsesNonExemptEncryption` to `false` so Apple can use the approved declaration from the binary. Build `11` was cleared through the dashboard. [Apple’s Info.plist reference](https://developer.apple.com/documentation/bundleresources/information-property-list/itsappusesnonexemptencryption)

## Regular Windows releases

For native dependencies, Expo SDK upgrades, signing or entitlement changes, and native notification or location settings, queue a new TestFlight build. Once the initial submit succeeds, use the matching submit profile for one-command build and upload.

```powershell
npx --yes eas-cli@28.2.0 build --platform ios --profile testflight --auto-submit --non-interactive
```

For compatible JavaScript and asset fixes, first install a TestFlight binary built with this profile. Use the same preview variables and iOS runtime configuration when publishing the update.

Check the current runtime against the fingerprint shown on the installed build’s Expo page. Build `11` and the current `testflight` profile both resolve to `5042353f6ebb04fbff006ab8f3e3fa1e873dd618`.

```powershell
npx --yes eas-cli@28.2.0 fingerprint:generate --platform ios --build-profile testflight --json --non-interactive
```

```powershell
$previousTestFlightFlag = $env:UNLOCK_PARADISE_TESTFLIGHT_UPDATES
try {
  $env:UNLOCK_PARADISE_TESTFLIGHT_UPDATES = '1'
  npx --yes eas-cli@28.2.0 update --platform ios --channel testflight --environment preview --message 'Describe the tested change'
} finally {
  $env:UNLOCK_PARADISE_TESTFLIGHT_UPDATES = $previousTestFlightFlag
}
```

The TestFlight profile uses Expo’s fingerprint runtime policy to keep updates compatible with their installed native builds. Confirm the update targets `testflight` and verify it on the iPhone after relaunch. A native runtime change requires a new binary. [Expo Update runtime versions](https://docs.expo.dev/eas-update/runtime-versions/)
