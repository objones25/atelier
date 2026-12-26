/* spring-lab v1: kept for the README comparison. Do not use. 23 evenly spaced stops, ignores theme character. */
window.springLinearV1 = (x, settle_s) => `linear(${Array.from({ length: 23 }, (_, i) => +x((i / 22) * settle_s).toFixed(3)).join(', ')})`;
