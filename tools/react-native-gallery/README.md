# React Native component gallery

This private Nx project lives in `tools/`, the workspace location for internal tooling. It builds from the workspace's `@kimen/react-native` package and launches in Expo Go on iOS and Android. It is linked to the `kimen` project on Expo (EAS) through `extra.eas.projectId` in `app.config.js`.

## Open on a phone

1. Install [Expo Go for SDK 58](https://expo.dev/go). Put the phone and development machine on the same network.
2. From the repository root, install the workspace from the reviewed lockfile and build the gallery and its dependencies.

   ```sh
   pnpm install --frozen-lockfile
   pnpm exec nx build @kimen/react-native-gallery
   ```

3. Start Metro from the gallery directory.

   ```sh
   cd tools/react-native-gallery
   npx expo start --go
   ```

4. On iOS scan the QR code with Camera. On Android use the QR scanner in Expo Go. Open a component from the list or use search.

Open **Appearance** to change theme, light or dark scheme, density, text size, reduced motion and more contrast. It also shows the current layout direction. Use **Previous state** and **Next state** to browse the examples for a component. The 200% preview enlarges the gallery's theme typography. Use system text scaling for device verification, including where the platform uses nonlinear scaling or a component reads the actual system scale.

Open **Device checklist** and mark a check only after observing the result on your phone. The checklist includes the platform screen reader, hardware keyboard and 200% text. Each scenario from the native applicability matrix links to the example states that exercise it. Marks stay in memory while navigating and clear on reload. Record both iOS and Android observations in the review.

## Review right-to-left layout

On iOS, Expo Go may open in LTR even when the phone uses an RTL language. Automatic direction depends on Expo Go's supported localizations. Use the explicit launch commands for device verification on iOS and Android. [Expo SDK 58 RTL guide](https://docs.expo.dev/guides/localization/#rtl-support)

From the gallery directory, start Metro in RTL mode, scan the QR code, and open `ki-breadcrumb` and advance to its third state, **Right-to-left path**. The items should begin on the right, with separators pointing left.

```sh
KIMEN_GALLERY_DIRECTION=rtl npx expo start --go
```

Leave the gallery in Expo Go and stop Metro. Launch again in LTR mode and scan the new QR code. The items should begin on the left, with separators pointing right. Return to the third state and verify that it asks for an RTL launch. Record both directions on each platform.

```sh
KIMEN_GALLERY_DIRECTION=ltr npx expo start --go
```

## Review non-modal drawer focus

On iOS with VoiceOver and Android with TalkBack, open `ki-drawer` on its first state. Focus and activate **Next state**. The **Non-modal drawer** should already be open, with screen-reader focus still on **Next state**. Move to **Page action** above the drawer and activate it. The entire target should be available on a narrow display. The action should become selected while the drawer stays open. Record each result under `103-ki-drawer S19` in the device checklist.

## Review image fixtures

On iOS and Android, open `ki-image`. **Square crop** fills its square with the hills image. **Whole image** shows the entire wide image inside the square. **Source refused** shows the fallback. Expo Go loads the hills PNG from the Metro server used for the QR code.

If the authored artwork changes, regenerate the private PNG from the gallery directory.

```sh
rsvg-convert ../../packages/elements/src/components/ki-image/fixtures/hills.svg -o assets/hills.png
```

## Update the gallery

`pnpm exec nx build @kimen/react-native-gallery` regenerates the index, fixtures, and import registry. Theme choices come from the native package's exported theme entries. Component pages use the native manifest and the existing per-component visual galleries. The generator projects portable states and slots onto their native contracts. It imports the existing chart data and projects fixture tables to `KiTableContent`. Browser setup steps such as simulated pointer hover and focus are exercised through native interaction where applicable.

Run `pnpm exec nx test @kimen/react-native-gallery` for the Jest and React Native Testing Library suite, and `pnpm exec nx typecheck @kimen/react-native-gallery` for the standalone typecheck. The suite visits every state with every registered theme, scheme and density. It checks accessible names, contrast, edits after blur, authored content, rendered values, focus paint and 44 dp targets in the host tree. Each violation identifies the page, state and element. Inventory coverage is checked against the native manifest. Building the gallery runs each matrix checklist exercise by opening its linked example, performing its steps and asserting the outcome. A recorded mutation must make the exercise fail. Repeat the device instructions on the phone for native speech, system focus, text scaling and hit testing.
