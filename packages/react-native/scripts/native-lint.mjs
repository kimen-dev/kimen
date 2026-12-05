import { directRegistrationRule } from './jest-registration.mjs';

const physicalDirection =
  /^(?:left|right|(?:margin|padding|border)(?:Left|Right).*|border(?:Top|Bottom)(?:Left|Right)Radius|inset(?:Left|Right))$/u;
const visualProperty =
  /^(?:.*(?:[Cc]olor|[Ss]hadow|[Rr]adius|Width|Height|[Gg]ap)|font(?:Size|Weight|Family)|lineHeight|letterSpacing|opacity|duration|easing|delay|stroke|fill|stopColor|scale[XY]?|width|height|top|bottom|left|right|start|end|margin.*|padding.*|borderWidth|elevation|zIndex|translate[XY]|rotate[XYZ]?|flexBasis)$/u;
const layoutKeyword = /^(?:auto|inherit|none|normal)$/u;
const visibleAttribute =
  /^(?:accessibilityLabel|accessibilityHint|placeholder|title|label|loadingLabel|emptyLabel)$/u;

function stringName(node) {
  if (node?.type === 'Identifier' || node?.type === 'JSXIdentifier') return node.name;
  return node?.type === 'Literal' ? node.value : undefined;
}

function jsxValue(value) {
  return value?.type === 'JSXExpressionContainer' ? value.expression : value;
}

function branches(node) {
  switch (node?.type) {
    case 'ConditionalExpression':
      return [node.consequent, node.alternate];
    case 'LogicalExpression':
      return node.operator === '&&' ? [node.right] : [node.left, node.right];
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSNonNullExpression':
    case 'TSTypeAssertion':
      return [node.expression];
    default:
      return [];
  }
}

function containsLiteral(node, accept) {
  if (!node) return false;
  if (node.type === 'Literal') return accept(node.value);
  if (node.type === 'TemplateLiteral') {
    return node.expressions.length === 0 && accept(node.quasis[0].value.cooked);
  }
  if (node.type === 'UnaryExpression' && ['+', '-'].includes(node.operator)) {
    return containsLiteral(node.argument, accept);
  }
  if (node.type === 'ArrayExpression')
    return node.elements.some((value) => containsLiteral(value, accept));
  return branches(node).some((value) => containsLiteral(value, accept));
}

const literalVisual = (value) =>
  typeof value === 'number' || (typeof value === 'string' && !layoutKeyword.test(value));
const literalText = (value) => typeof value === 'string' && value.trim() !== '';

const styles = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      direction: 'Use logical start/end style keys.',
      visual: 'Read visual values from the native theme.',
    },
  },
  create(context) {
    const source = context.sourceCode;
    const visited = new WeakSet();
    function definitions(node) {
      if (node?.type !== 'Identifier') return [];
      let scope = source.getScope(node);
      while (scope && !scope.set.has(node.name)) scope = scope.upper;
      return scope?.set.get(node.name)?.defs ?? [];
    }
    function aliases(node) {
      return definitions(node).flatMap((definition) =>
        definition.type === 'Variable' ? [definition.node.init] : [],
      );
    }
    function literal(node, seen = new WeakSet()) {
      if (!node || seen.has(node)) return false;
      seen.add(node);
      if (containsLiteral(node, literalVisual)) return true;
      return [
        ...aliases(node),
        ...branches(node),
        ...(node.type === 'ArrayExpression' ? node.elements : []),
      ].some((value) => literal(value, seen));
    }
    function factory(node) {
      if (!node) return;
      if (node.type !== 'BlockStatement') {
        visit(node);
        return;
      }
      const visitReturns = (child) => {
        if (child.type === 'ReturnStatement') visit(child.argument);
        else if (
          !['ArrowFunctionExpression', 'FunctionExpression', 'FunctionDeclaration'].includes(
            child.type,
          )
        ) {
          for (const key of source.visitorKeys[child.type] ?? []) {
            for (const item of [child[key]].flat()) if (item?.type) visitReturns(item);
          }
        }
      };
      visitReturns(node);
    }
    function visit(node) {
      if (!node || visited.has(node)) return;
      visited.add(node);
      for (const branch of branches(node)) visit(branch);
      if (node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression') {
        factory(node.body);
      }
      if (node.type === 'ArrayExpression') node.elements.forEach(visit);
      if (node.type === 'ObjectExpression') {
        for (const property of node.properties) {
          if (property.type === 'SpreadElement') {
            visit(property.argument);
            continue;
          }
          const key =
            !property.computed || property.key.type === 'Literal' ? stringName(property.key) : '';
          if (physicalDirection.test(key))
            context.report({ node: property.key, messageId: 'direction' });
          if (visualProperty.test(key) && literal(property.value)) {
            context.report({ node: property.value, messageId: 'visual' });
          }
          visit(property.value);
        }
      }
      if (node.type === 'Identifier') aliases(node).forEach(visit);
      if (node.type === 'CallExpression') {
        for (const definition of definitions(node.callee)) {
          const candidate = definition.type === 'Variable' ? definition.node.init : definition.node;
          if (
            candidate &&
            ['FunctionDeclaration', 'FunctionExpression', 'ArrowFunctionExpression'].includes(
              candidate.type,
            )
          ) {
            factory(candidate.body);
          }
        }
      }
    }

    return {
      JSXAttribute(node) {
        const name = stringName(node.name);
        const value = jsxValue(node.value);
        if (name === 'style' || name?.endsWith('Style')) visit(value);
        if (
          ['fill', 'stroke', 'strokeWidth', 'color', 'stopColor'].includes(name) &&
          literal(value)
        )
          context.report({ node, messageId: 'visual' });
      },
      VariableDeclarator(node) {
        const type = node.id.typeAnnotation?.typeAnnotation;
        if (
          type?.type === 'TSTypeReference' &&
          /(?:View|Text|Image)Style$/u.test(stringName(type.typeName))
        ) {
          visit(node.init);
        }
      },
      CallExpression(node) {
        if (node.callee.type !== 'MemberExpression') return;
        const method = stringName(node.callee.property);
        const object = stringName(node.callee.object);
        if (object === 'StyleSheet' && method === 'create') visit(node.arguments[0]);
        if (['timing', 'spring', 'decay'].includes(method)) visit(node.arguments[1]);
      },
    };
  },
};

const visibleText = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { text: 'Pass user-visible strings through the component contract.' },
  },
  create(context) {
    return {
      JSXText(node) {
        if (literalText(node.value)) context.report({ node, messageId: 'text' });
      },
      JSXExpressionContainer(node) {
        if (node.parent.type !== 'JSXAttribute' && containsLiteral(node.expression, literalText)) {
          context.report({ node, messageId: 'text' });
        }
      },
      JSXAttribute(node) {
        if (
          visibleAttribute.test(stringName(node.name)) &&
          containsLiteral(jsxValue(node.value), literalText)
        ) {
          context.report({ node, messageId: 'text' });
        }
      },
    };
  },
};

export default {
  rules: {
    styles,
    'visible-text': visibleText,
    'direct-jest-registration': directRegistrationRule,
  },
};
