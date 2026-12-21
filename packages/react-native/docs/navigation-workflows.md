# Native navigation workflows

Import each view and theme group by tag. Supply the active brand's groups to KimenThemeProvider. Keep user-facing labels in the app's language.

## Toolbar

Supply direct KiButton and KiIconButton actions in reading order. Give icon actions a label. A horizontal bar uses the available width to keep a leading group of actions visible. Trailing actions with an explicit label or string or number children go into a native menu with their current activation behavior and toggle state. Actions named by composed content stay in the horizontal scroll area with the name the platform derives from their content. Vertical toolbars keep their controls in a column. The FAB remains an independent control beside a floating toolbar.

```tsx
<KiToolbar label="Formatting" overflowLabel="More formatting actions">
  <KiButton toggle onKiChange={setBold}>Bold</KiButton>
  <KiButton onClick={insertLink}>Insert link</KiButton>
</KiToolbar>
```

Supply the toolbar and button theme groups plus the native menu group for overflow. Use the inline variant to put commands between sections. Place a docked toolbar at the bottom of the screen and forward its logical safe-area insets. With hideOnScroll, pass the vertical scrollOffset and scrollExtent from the host scroll view. Focus reveals the action surface. System reduced motion skips the transition.

## Wizard

Use direct KiWizardStep children or pass steps with ids, labels and schemas. Supply each authored step with a stable stepId when the host will change current. Inactive steps retain their fields and leave the accessibility tree. The step controller exposes validate, focusStep and getFormData through wizardStepRef.

```tsx
<KiWizard label="Workspace setup" onKiFinish={({ values }) => saveWorkspace(values)}>
  <KiWizardStep stepId="workspace" label="Workspace" schema={workspaceSchema} />
  <KiWizardStep stepId="review" label="Review">
    <ReviewFields />
  </KiWizardStep>
</KiWizard>
```

An authored field registers its value and validation with useKiFormField from the native form entry. Apps that provide a document picker can register file descriptors with name, type, size and uri. Finish validates each step and reports repeated names as ordered arrays. Next and Back use platform activation. Moving to a step requests accessibility focus on its heading. Install the wizard, wizard-step, card, form, stepper, step and icon theme groups plus any groups used by the fields. Progress uses a vertical stepper so each marker stays visible at narrow widths.

## Account menu

The native avatar opens the account menu. Set theme to light, dark or system to expose the appearance choices. Handle onKiSelect to switch the workspace, apply the theme or sign out. Plain KiMenuItem children appear before Sign out. The menu presents the current radio choice when reopened. Supply the user-menu, avatar and menu groups.

```tsx
<KiUserMenu
  name="Ada Lovelace"
  email="ada@example.test"
  workspace="Studio"
  theme={preference}
  onKiSelect={({ value }) => handleAccountAction(value)}
>
  <KiMenuItem value="settings">Settings</KiMenuItem>
</KiUserMenu>
```

On Android, Back and Escape dismiss the account menu. On iOS, use Close, outside dismissal or the screen-reader escape action. Closing returns screen-reader focus to the invoker after a user-initiated opening. An already-open account menu leaves initial focus to the OS.
