---
'@kimen/react-native': minor
---

- Collect, validate and reset authored controls in KiForm, and inherit disabled state through KiFormFieldset.
- Use authored field grid order or fresh free-form layout to order entries and choose the first invalid field. Follow the current button order for implicit submission.
- Submit the value shown during editing, validate absolute URLs and block submission for out-of-range numbers.
- Dispatch Checkbox and Switch input before change, and remove the last Combobox choice with Backspace from an empty query.
