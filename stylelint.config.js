/** Enforces docs/04-design/01-design-tokens.md: raw values in tokens.css only, logical properties. */
const token = ['/var\\(--/', '/^(0|auto|none|inherit|transparent|currentcolor|100%|normal)$/i'];

export default {
  extends: 'stylelint-config-standard',
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'oklch'],
    'declaration-property-value-allowed-list': {
      '/^(font-size|font-family|font-weight|line-height|letter-spacing|z-index|border-radius|box-shadow|gap|column-gap)$/': [...token, '/^var/'],
      '/^(margin|padding)/': token,
      '/color$/': token,
    },
    'property-disallowed-list': [
      ['/^(margin|padding|border)-(top|right|bottom|left)/', 'top', 'right', 'bottom', 'left', 'width', 'height', 'min-width', 'max-width', 'min-height', 'max-height'],
      { message: 'Use the logical property, so right-to-left text needs no second stylesheet' },
    ],
    // Section comments sit directly above what they describe.
    'comment-empty-line-before': null,
    'selector-pseudo-class-no-unknown': [true, { ignorePseudoClasses: ['target-current'] }],
    'declaration-empty-line-before': null,
    'custom-property-empty-line-before': null,
    'no-descending-specificity': null,
  },
  overrides: [
    // Descriptors of the font files themselves, which no token can stand for.
    { files: ['src/styles/fonts.css'], rules: { 'declaration-property-value-allowed-list': null } },
    {
      files: ['src/styles/tokens.css'],
      rules: { 'color-no-hex': null, 'function-disallowed-list': null, 'declaration-property-value-allowed-list': null, 'value-keyword-case': null, 'color-hex-length': null, 'alpha-value-notation': null, 'color-function-notation': null, 'color-function-alias-notation': null, 'length-zero-no-unit': null },
    },
  ],
};
