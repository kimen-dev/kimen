/* Extract nontransitional UTS #46 mappings and label properties from ICU. */
#include <stdio.h>
#include <unicode/uchar.h>
#include <unicode/unorm2.h>
#include <unicode/utf16.h>

static int bidi_class(UChar32 point) {
  switch (u_charDirection(point)) {
    case U_LEFT_TO_RIGHT: return 0;
    case U_RIGHT_TO_LEFT:
    case U_RIGHT_TO_LEFT_ARABIC: return 1;
    case U_ARABIC_NUMBER: return 2;
    case U_EUROPEAN_NUMBER: return 3;
    case U_DIR_NON_SPACING_MARK: return 4;
    case U_EUROPEAN_NUMBER_SEPARATOR:
    case U_COMMON_NUMBER_SEPARATOR:
    case U_EUROPEAN_NUMBER_TERMINATOR:
    case U_OTHER_NEUTRAL:
    case U_BOUNDARY_NEUTRAL: return 5;
    default: return 6;
  }
}

static int joining_type(UChar32 point) {
  switch (u_getIntPropertyValue(point, UCHAR_JOINING_TYPE)) {
    case U_JT_LEFT_JOINING: return 1;
    case U_JT_RIGHT_JOINING: return 2;
    case U_JT_DUAL_JOINING: return 3;
    case U_JT_TRANSPARENT: return 4;
    default: return 0;
  }
}

static int properties(UChar32 point) {
  const int type = u_charType(point);
  const int mark = type == U_NON_SPACING_MARK ||
    type == U_ENCLOSING_MARK || type == U_COMBINING_SPACING_MARK;
  const int virama = u_getCombiningClass(point) == 9;
  return bidi_class(point) | (joining_type(point) << 3) | (mark << 6) | (virama << 7);
}

/* NFC/NFKC mappings are stable for characters assigned in the oldest ICU
 * used by the native baseline. Fold ASCII here so compatibility forms of A-Z
 * need no stored mapping, without depending on the runtime's case tables. */
static int can_use_nfkc(const UNormalizer2 *nfkc, UChar32 point,
                       const UChar *input, int32_t input_length,
                       const UChar *mapped, int32_t mapped_length) {
  UVersionInfo age;
  u_charAge(point, age);
  if (age[0] > 8) return 0;
  UChar compatibility[64];
  UErrorCode status = U_ZERO_ERROR;
  int32_t length = unorm2_normalize(nfkc, input, input_length, compatibility, 64, &status);
  if (U_FAILURE(status) || length != mapped_length) return 0;
  for (int32_t i = 0; i < length; i++) {
    UChar unit = compatibility[i];
    if (unit >= 'A' && unit <= 'Z') unit += 'a' - 'A';
    if (unit != mapped[i]) return 0;
  }
  return 1;
}

int main(void) {
  UVersionInfo version;
  u_getUnicodeVersion(version);
  if (version[0] != 17 || version[1] != 0 || version[2] != 0) {
    fprintf(stderr, "IDNA data requires ICU built with Unicode 17.0.0\n");
    return 1;
  }
  UErrorCode status = U_ZERO_ERROR;
  const UNormalizer2 *mapping = unorm2_getInstance(NULL, "uts46", UNORM2_COMPOSE, &status);
  const UNormalizer2 *nfkc = unorm2_getNFKCInstance(&status);
  if (U_FAILURE(status)) return 1;
  for (UChar32 point = 0; point <= 0x10ffff; point++) {
    if (point >= 0xd800 && point <= 0xdfff) continue;
    UChar input[2];
    int32_t input_length = 0;
    U16_APPEND_UNSAFE(input, input_length, point);
    UChar output[64];
    int32_t length = unorm2_normalize(mapping, input, input_length, output, 64, &status);
    if (U_FAILURE(status)) return 1;
    int valid = 1;
    for (int32_t i = 0; i < length; i++) {
      if (output[i] == 0xfffd) valid = 0;
    }
    if (!valid) continue;
    printf("%d %d %d", point, properties(point),
           can_use_nfkc(nfkc, point, input, input_length, output, length));
    for (int32_t i = 0; i < length;) {
      UChar32 mapped;
      U16_NEXT(output, i, length, mapped);
      printf(" %d", mapped);
    }
    putchar('\n');
  }
  return 0;
}
