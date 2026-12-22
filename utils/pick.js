/**
 * Copy only the allowed keys that are present in the source object.
 * Used so request bodies never reach the database unfiltered.
 */
const pick = (source, allowedKeys) =>
  Object.fromEntries(
    allowedKeys
      .filter((key) => source?.[key] !== undefined)
      .map((key) => [key, source[key]])
  );

module.exports = pick;
