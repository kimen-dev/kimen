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

/* Hangul decomposition and composition follow the algorithm in UAX #15. */
static int normalization_row(const UNormalizer2 *nfc, UChar32 point,
                             UErrorCode *status) {
  const int ccc = u_getCombiningClass(point);
  UChar raw[4];
  int32_t length = (point >= 0xac00 && point <= 0xd7a3) ? -1 :
    unorm2_getRawDecomposition(nfc, point, raw, 4, status);
  if (U_FAILURE(*status)) return 0;
  if (!ccc && length < 0) return 1;
  UChar32 first = 0, second = 0;
  int32_t index = 0;
  if (index < length) U16_NEXT(raw, index, length, first);
  if (index < length) U16_NEXT(raw, index, length, second);
  if (index < length) return 0;
  const int composes = second && unorm2_composePair(nfc, first, second) == point;
  printf("N %d %d %d %d %d\n", point, ccc, first, second, composes);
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
  const UNormalizer2 *nfc = unorm2_getNFCInstance(&status);
  if (U_FAILURE(status)) return 1;
  for (UChar32 point = 0; point <= 0x10ffff; point++) {
    if (point >= 0xd800 && point <= 0xdfff) continue;
    if (!normalization_row(nfc, point, &status)) return 1;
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
    printf("%d %d", point, properties(point));
    for (int32_t i = 0; i < length;) {
      UChar32 mapped;
      U16_NEXT(output, i, length, mapped);
      printf(" %d", mapped);
    }
    putchar('\n');
  }
  return 0;
}
