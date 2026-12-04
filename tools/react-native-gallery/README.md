# React Native component gallery

This private Nx project lives in `tools/`, the workspace location for internal tooling. It builds from the workspace's `@kimen/react-native` package and launches in Expo Go on iOS and Android.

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
   npx expo start
   ```

4. On iOS scan the QR code with Camera. On Android use the QR scanner in Expo Go. Open a component from the list or use search.

Open **Appearance** to change theme, light or dark scheme, density, direction, text size, reduced motion and more contrast. After changing **Right to left**, fully quit and reopen Expo Go to apply the native layout direction. Use **Previous state** and **Next state** to browse the examples for a component. The 200% preview enlarges the gallery's theme typography. Use system text scaling for device verification, including where the platform uses nonlinear scaling or a component reads the actual system scale.

Open **Device checklist** and mark a check only after observing the result on your phone. The checklist includes the platform screen reader, hardware keyboard and 200% text. Scenario references come from the component's native applicability matrix. Marks stay in memory while navigating and clear on reload. Record both iOS and Android observations in the review.

## Update the gallery

`pnpm exec nx build @kimen/react-native-gallery` regenerates the index, fixtures, and import registry. Theme choices come from the native package's exported theme entries. Component pages use the native manifest and the existing per-component visual galleries. The generator projects portable states and slots onto their native contracts. It imports the existing chart data and projects fixture tables to `KiTableContent`. Browser setup steps such as simulated pointer hover and focus are exercised through native interaction where applicable.

Run `pnpm exec nx test @kimen/react-native-gallery` for the Jest and React Native Testing Library smoke tests, and `pnpm exec nx typecheck @kimen/react-native-gallery` for the standalone typecheck. The smoke tests render each component page with every registered theme and both schemes, and check inventory coverage independently from page generation.
