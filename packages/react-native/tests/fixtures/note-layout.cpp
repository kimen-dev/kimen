#include <algorithm>
#include <cstdlib>
#include <iomanip>
#include <iostream>
#include <sstream>
#include <stdexcept>
#include <string>
#include <unordered_map>
#include <vector>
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

struct LengthStyle {
  void (*points)(YGNodeRef, float);
  void (*percent)(YGNodeRef, float) = nullptr;
  void (*automatic)(YGNodeRef) = nullptr;
};

float length(const std::string& value) {
  char* end;
  const float number = std::strtof(value.c_str(), &end);
  if (end == value.c_str() || (*end != '\0' && std::string(end) != "%")) {
    throw std::invalid_argument("Unsupported layout length: " + value);
  }
  return number;
}

void applyStyle(YGNodeRef node, const std::string& property, const std::string& value) {
  static const std::unordered_map<std::string, YGDirection> directions{
    {"inherit", YGDirectionInherit}, {"ltr", YGDirectionLTR}, {"rtl", YGDirectionRTL},
  };
  static const std::unordered_map<std::string, YGFlexDirection> flow{
    {"row", YGFlexDirectionRow}, {"row-reverse", YGFlexDirectionRowReverse},
    {"column", YGFlexDirectionColumn}, {"column-reverse", YGFlexDirectionColumnReverse},
  };
  static const std::unordered_map<std::string, YGAlign> alignment{
    {"auto", YGAlignAuto}, {"flex-start", YGAlignFlexStart}, {"flex-end", YGAlignFlexEnd},
    {"center", YGAlignCenter}, {"stretch", YGAlignStretch}, {"baseline", YGAlignBaseline},
    {"start", YGAlignStart}, {"end", YGAlignEnd},
  };
  static const std::unordered_map<std::string, YGJustify> justification{
    {"flex-start", YGJustifyFlexStart}, {"flex-end", YGJustifyFlexEnd},
    {"center", YGJustifyCenter}, {"space-between", YGJustifySpaceBetween},
    {"space-around", YGJustifySpaceAround}, {"space-evenly", YGJustifySpaceEvenly},
  };
  static const std::unordered_map<std::string, LengthStyle> lengths{
    {"width", {YGNodeStyleSetWidth, YGNodeStyleSetWidthPercent, YGNodeStyleSetWidthAuto}},
    {"height", {YGNodeStyleSetHeight, YGNodeStyleSetHeightPercent, YGNodeStyleSetHeightAuto}},
    {"minWidth", {YGNodeStyleSetMinWidth, YGNodeStyleSetMinWidthPercent}},
    {"maxWidth", {YGNodeStyleSetMaxWidth, YGNodeStyleSetMaxWidthPercent}},
    {"minHeight", {YGNodeStyleSetMinHeight, YGNodeStyleSetMinHeightPercent}},
    {"maxHeight", {YGNodeStyleSetMaxHeight, YGNodeStyleSetMaxHeightPercent}},
    {"flex", {YGNodeStyleSetFlex}},
    {"flexGrow", {YGNodeStyleSetFlexGrow}},
    {"flexShrink", {YGNodeStyleSetFlexShrink}},
    {"flexBasis", {YGNodeStyleSetFlexBasis, YGNodeStyleSetFlexBasisPercent, YGNodeStyleSetFlexBasisAuto}},
  };
  static const std::unordered_map<std::string, YGGutter> gaps{
    {"gap", YGGutterAll}, {"rowGap", YGGutterRow}, {"columnGap", YGGutterColumn},
  };
  static const std::unordered_map<std::string, YGEdge> positions{
    {"start", YGEdgeStart}, {"end", YGEdgeEnd}, {"top", YGEdgeTop}, {"bottom", YGEdgeBottom},
    {"left", YGEdgeLeft}, {"right", YGEdgeRight}, {"inset", YGEdgeAll},
  };
  static const std::unordered_map<std::string, YGEdge> edges{
    {"", YGEdgeAll}, {"Block", YGEdgeVertical}, {"Inline", YGEdgeHorizontal},
    {"Vertical", YGEdgeVertical}, {"Horizontal", YGEdgeHorizontal},
    {"Top", YGEdgeTop}, {"Bottom", YGEdgeBottom}, {"Left", YGEdgeLeft}, {"Right", YGEdgeRight},
    {"Start", YGEdgeStart}, {"End", YGEdgeEnd}, {"BlockStart", YGEdgeTop}, {"BlockEnd", YGEdgeBottom},
    {"InlineStart", YGEdgeStart}, {"InlineEnd", YGEdgeEnd},
  };

  const bool percent = value.ends_with('%');
  if (property == "direction") {
    YGNodeStyleSetDirection(node, directions.at(value));
  } else if (property == "flexDirection") {
    YGNodeStyleSetFlexDirection(node, flow.at(value));
  } else if (property == "flexWrap") {
    YGNodeStyleSetFlexWrap(node, value == "wrap" ? YGWrapWrap : YGWrapNoWrap);
  } else if (property == "position") {
    if (value == "absolute") YGNodeStyleSetPositionType(node, YGPositionTypeAbsolute);
  } else if (const auto edge = positions.find(property); edge != positions.end()) {
    YGNodeStyleSetPosition(node, edge->second, length(value));
  } else if (property == "alignItems") {
    YGNodeStyleSetAlignItems(node, alignment.at(value));
  } else if (property == "alignSelf") {
    YGNodeStyleSetAlignSelf(node, alignment.at(value));
  } else if (property == "justifyContent") {
    YGNodeStyleSetJustifyContent(node, justification.at(value));
  } else if (property == "overflow" && value == "scroll") {
    YGNodeStyleSetOverflow(node, YGOverflowScroll);
  } else if (auto sized = lengths.find(property); sized != lengths.end()) {
    const auto& style = sized->second;
    if (value == "auto" && style.automatic) style.automatic(node);
    else if (percent && style.percent) style.percent(node, length(value));
    else style.points(node, length(value));
  } else if (auto gap = gaps.find(property); gap != gaps.end()) {
    (percent ? YGNodeStyleSetGapPercent : YGNodeStyleSetGap)(node, gap->second, length(value));
  } else if (property == "borderWidth") {
    YGNodeStyleSetBorder(node, YGEdgeAll, length(value));
  } else if (property.starts_with("padding")) {
    (percent ? YGNodeStyleSetPaddingPercent : YGNodeStyleSetPadding)(
      node, edges.at(property.substr(7)), length(value));
  } else if (property.starts_with("margin")) {
    const auto edge = edges.at(property.substr(6));
    if (value == "auto") YGNodeStyleSetMarginAuto(node, edge);
    else (percent ? YGNodeStyleSetMarginPercent : YGNodeStyleSetMargin)(node, edge, length(value));
  }
}

struct LayoutNode {
  YGNodeRef node;
  int parent;
};

float offset(const std::vector<LayoutNode>& nodes, int index, float (*coordinate)(YGNodeConstRef)) {
  float sum = 0;
  while (index >= 0) {
    const auto& entry = nodes.at(index);
    sum += coordinate(entry.node);
    index = entry.parent;
  }
  return sum;
}

int main(int argc, char** argv) {
  const bool measureBounds = argc == 3;
  const bool allTextBounds = argc == 6 && std::string(argv[5]) == "all";
  if (!measureBounds && argc != 5 && !allTextBounds) return 2;

  // Yoga receives the rendered layout. Only text shaping uses deterministic
  // metrics, with a 0.55 em advance and the rendered scaled line height.
  TextMetrics metrics;
  if (!measureBounds) metrics = {argv[1], length(argv[3]) * 0.55f, length(argv[4])};
  std::vector<LayoutNode> nodes;
  int note = -1;
  int body = -1;
  int glyph = -1;
  int text = -1;
  int parent;
  std::string kind;
  unsigned count;
  while (std::cin >> parent >> kind >> count) {
    const auto node = YGNodeNew();
    const int index = static_cast<int>(nodes.size());
    if (parent >= 0) {
      const auto ancestor = nodes.at(parent).node;
      YGNodeInsertChild(ancestor, node, YGNodeGetChildCount(ancestor));
    }
    nodes.push_back({node, parent});
    for (unsigned field = 0; field < count; ++field) {
      std::string property, value;
      if (!(std::cin >> property >> std::quoted(value))) return 2;
      applyStyle(node, property, value);
    }
    if (kind == "note") note = index;
    if (kind == "body") body = index;
    if (kind == "glyph") glyph = index;
    if (kind == "text") {
      text = index;
      YGNodeSetContext(node, &metrics);
      YGNodeSetMeasureFunc(node, measureText);
    }
  }
  const bool textOnly = !measureBounds && note < 0 && body < 0 && glyph < 0;
  if (!measureBounds && (text < 0 || (!textOnly && (note < 0 || body < 0 || glyph < 0)))) return 2;

  const auto root = nodes.front().node;
  YGNodeCalculateLayout(
    root, length(argv[measureBounds ? 1 : 2]), measureBounds ? length(argv[2]) : YGUndefined,
    YGDirectionInherit);
  const auto printBounds = [&](int index) {
    const auto node = nodes.at(index).node;
    const auto left = offset(nodes, index, YGNodeLayoutGetLeft);
    const auto top = offset(nodes, index, YGNodeLayoutGetTop);
    std::cout << left << ' ' << top << ' ' << left + YGNodeLayoutGetWidth(node) << ' '
              << top + YGNodeLayoutGetHeight(node) << '\n';
  };
  if (measureBounds || allTextBounds) {
    for (int index = 0; index < static_cast<int>(nodes.size()); ++index) printBounds(index);
  } else if (textOnly) {
    printBounds(text);
  } else {
    for (const int index : {note, body, glyph, text}) printBounds(index);
  }
  YGNodeFreeRecursive(root);
}
