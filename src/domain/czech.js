const rules = new Intl.PluralRules('cs');

/**
 * @param {number} n
 * @param {{ one: string, few: string, other: string }} forms
 */
// cs also has a "many" category, used only for decimals; counts here are whole
export const plural = (n, { one, few, other }) => {
  const category = rules.select(n);
  if (category === 'one') return one;
  if (category === 'few') return few;
  return other;
};
