#include <algorithm>
#include <cstdlib>
#include <iostream>
#include <sstream>
#include <string>
#include <yoga/Yoga.h>

struct TextMetrics {
  std::string message;
  float advance;
  float lineHeight;
};

YGSize measureText(YGNodeConstRef node, float width, YGMeasureMode mode, float, YGMeasureMode) {
  const auto& text = *static_cast<TextMetrics*>(YGNodeGetContext(node));
  const float available = mode == YGMeasureModeUndefined ? text.message.size() * text.advance : width;
  std::istringstream words(text.message);
  std::string word;
  float used = 0;
  float widest = 0;
  unsigned lines = 1;
  while (words >> word) {
    const float wordWidth = word.size() * text.advance;
    const float next = used ? used + text.advance + wordWidth : wordWidth;
    if (used && next > available) {
      widest = std::max(widest, used);
      used = wordWidth;
      ++lines;
    } else {
      used = next;
    }
  }
  return {
    mode == YGMeasureModeExactly ? width : std::max(widest, used),
    lines * text.lineHeight,
  };
}

int main(int argc, char** argv) {
  if (argc != 11) return 2;
  const auto number = [argv](int index) { return std::strtof(argv[index], nullptr); };
  const float width = number(2);
  const float blockPadding = number(3);
  const float inlinePadding = number(4);
  const float gap = number(5);
  const float glyphSize = number(6);
  const float glyphOffset = number(7);
  const float fontScale = number(10);

  // The text backend is deterministic. Yoga measures the real flex tree with
  // a glyph advance of 0.55 em and the line height from the rendered note.
  TextMetrics metrics{argv[1], number(8) * fontScale * 0.55f, number(9) * fontScale};
  auto note = YGNodeNew();
  auto glyph = YGNodeNew();
  auto body = YGNodeNew();
  auto text = YGNodeNew();
  YGNodeStyleSetWidth(note, width);
  YGNodeStyleSetFlexDirection(note, YGFlexDirectionRow);
  YGNodeStyleSetAlignItems(note, YGAlignFlexStart);
  YGNodeStyleSetPadding(note, YGEdgeVertical, blockPadding);
  YGNodeStyleSetPadding(note, YGEdgeHorizontal, inlinePadding);
  YGNodeStyleSetGap(note, YGGutterAll, gap);
  YGNodeStyleSetWidth(glyph, glyphSize);
  YGNodeStyleSetHeight(glyph, glyphSize);
  YGNodeStyleSetMargin(glyph, YGEdgeTop, glyphOffset);
  YGNodeStyleSetFlex(body, 1);
  YGNodeSetContext(text, &metrics);
  YGNodeSetMeasureFunc(text, measureText);
  YGNodeInsertChild(note, glyph, 0);
  YGNodeInsertChild(note, body, 1);
  YGNodeInsertChild(body, text, 0);
  YGNodeCalculateLayout(note, width, YGUndefined, YGDirectionLTR);

  const float textLeft = YGNodeLayoutGetLeft(body) + YGNodeLayoutGetLeft(text);
  const float textHeight = YGNodeLayoutGetHeight(text);
  const float textBottom = YGNodeLayoutGetTop(body) + YGNodeLayoutGetTop(text) + textHeight;
  std::cout << YGNodeLayoutGetHeight(note) << ' '
            << YGNodeLayoutGetLeft(glyph) + YGNodeLayoutGetWidth(glyph) << ' '
            << textLeft << ' ' << textLeft + YGNodeLayoutGetWidth(text) << ' '
            << textHeight << ' ' << textBottom << '\n';
  YGNodeFreeRecursive(note);
}
