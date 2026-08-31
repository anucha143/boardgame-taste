export function mergeMechanicRanking(current: string[], available: string[]) {
  const availableSet = new Set(available);
  const retained = current.filter((mechanic) => availableSet.has(mechanic));
  const retainedSet = new Set(retained);
  return [
    ...retained,
    ...available.filter((mechanic) => !retainedSet.has(mechanic)),
  ];
}
