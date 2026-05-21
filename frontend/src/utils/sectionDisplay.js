export const formatSectionName = (section) => {
  const name = section?.name || '';
  const code = section?.department?.code || '';
  if (!name) return '-';
  if (!code) return name;
  const dupPrefix = `${code}-${code}-`;
  if (name.startsWith(dupPrefix)) {
    return `${code}-${name.slice(dupPrefix.length)}`;
  }
  return name;
};

export const sortSectionsNaturally = (sections = []) =>
  [...sections].sort((a, b) => {
    const left = formatSectionName(a);
    const right = formatSectionName(b);
    const leftMatch = left.match(/^(.*?)-(\d+)$/);
    const rightMatch = right.match(/^(.*?)-(\d+)$/);

    if (leftMatch && rightMatch && leftMatch[1] === rightMatch[1]) {
      return Number(leftMatch[2]) - Number(rightMatch[2]);
    }

    return left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' });
  });
