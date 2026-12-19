/**
 * Shared display formatter for crop, fruit and vegetable names.
 * Ensures every calendar item starts with a capital letter, for example
 * "gram (chana)" -> "Gram (Chana)", "rabi jowar" -> "Rabi Jowar".
 */
export function formatCropName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(' ');
}
