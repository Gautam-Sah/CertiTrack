// ============================================
// CertiTrack - Section Label Component
// ============================================
import React from 'react';
import { formatSectionName } from '../utils/sectionDisplay';

/**
 * Renders a section name. The backend now stores section names prefixed with the
 * department code (e.g., "CSE-1"). This component simply displays the name.
 * It can be extended in the future to format differently.
 */
const SectionLabel = ({ section }) => {
  if (!section) return null;
  return <span className="text-xs text-primary-600">{formatSectionName(section)}</span>;
};

export default SectionLabel;
