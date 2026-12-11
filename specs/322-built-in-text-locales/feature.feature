Feature: Built-in component text follows the page language
  Text the components write on their own (skip link, close, copy and collapse
  buttons, region names) comes from a locale pack. English needs no import.

  # S1
  Scenario: Built-in text is English by default
    Given a page without a language declaration or a locale pack
    When a full-screen ki-dialog opens
    Then its close button is named "Close"

  # S2
  Scenario: The page locale translates the built-in text
    Given the Spanish pack is loaded and the page locale is "es"
    When a full-screen ki-dialog opens
    Then its close button is named "Cerrar"

  # S3
  Scenario: The nearest language declaration picks the pack
    Given the Spanish pack is loaded and a ki-code-block sits inside an element with lang "es"
    When the code block renders
    Then its copy button is named "Copiar código"

  # S4
  Scenario: An explicit label overrides the locale
    Given the Spanish pack is loaded and a ki-toast has dismiss-label "Quitar" inside lang "es"
    When the toast renders
    Then its dismiss button is named "Quitar"

  # S5
  Scenario Outline: Regional subtags use the language pack and unknown languages use English
    Given the Spanish pack is loaded and a full-screen ki-dialog sits inside an element with lang "<lang>"
    When the dialog opens
    Then its close button is named "<name>"

    Examples:
      | lang   | name   |
      | es-ES  | Cerrar |
      | es-419 | Cerrar |
      | fr     | Close  |

  # S6
  Scenario: Changing the page locale updates components already on the page
    Given a ki-code-block rendered in English and the Spanish pack loaded
    When the page locale changes to "es"
    Then the same code block names its copy button "Copiar código"

  # S7
  Scenario: A pack that loads after first render updates mounted components
    Given the page locale is "es" and a full-screen ki-dialog is open in English
    When the Spanish pack finishes loading
    Then the open dialog names its close button "Cerrar"

  # S8
  Scenario: A nearer language declaration wins over the page locale
    Given the page locale is "es" and a ki-code-block sits inside an element with lang "en"
    When the code block renders
    Then its copy button is named "Copy code"

  # S9
  Scenario: Text with a placeholder keeps its values
    Given the Spanish pack is loaded and a ki-table with selection has a row named "Ana"
    When the table renders in a region with lang "es"
    Then that row's checkbox is named "Seleccionar Ana"

  # S10
  Scenario: The application shell and sidebar speak Spanish
    Given the Spanish pack is loaded and a ki-app-shell with a ki-sidebar sits inside lang "es"
    When the shell renders
    Then the skip link reads "Saltar al contenido principal" and the sidebar toggle reads "Contraer la barra lateral"

  # S11
  Scenario: Native components follow the page locale
    Given the Spanish pack is loaded and the page locale is "es"
    When a dismissible native alert renders
    Then its dismiss button is named "Descartar"

  # S12
  Scenario: Every pack covers the English text exactly
    Given the English base and every shipped locale pack
    When a pack is compared with the base
    Then it holds every English key, adds none and keeps each placeholder
