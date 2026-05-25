function maxValue(array) {
  if (!Array.isArray(array) || array.length === 0) {
    throw new Error("Array is required and must be non-empty.");
  }

  let max = array[0];
  for (const value of array) {
    if (value > max) {
      max = value;
    }
  }

  return max;
}
