function jestDynamicImports({ types }) {
  // Jest runs the compiled native entries as CommonJS. Mirror the native
  // loader's asynchronous boundary using Jest's own module resolver.
  return {
    visitor: {
      CallExpression(path) {
        const { callee, arguments: args } = path.node;
        if (callee.type !== 'Import' || !types.isStringLiteral(args[0])) return;
        const resolve = types.callExpression(
          types.memberExpression(types.identifier('Promise'), types.identifier('resolve')),
          [],
        );
        const load = types.arrowFunctionExpression(
          [],
          types.callExpression(types.identifier('require'), args),
        );
        path.replaceWith(
          types.callExpression(types.memberExpression(resolve, types.identifier('then')), [load]),
        );
      },
    },
  };
}

module.exports = (api) => ({
  presets: [require.resolve('@react-native/babel-preset')],
  plugins: api.env('test') ? [jestDynamicImports] : [],
});
