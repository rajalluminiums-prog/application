import { ServiceCategory } from '../types/crm';

/**
 * Single source of truth for all service categories.
 * Used in Gallery filters, Pricing rules, WorkBuilder item creation,
 * and anywhere a category list is required.
 */
export const SERVICE_CATEGORIES: ServiceCategory[] = [
  'Windows',
  'Doors',
  'Profiles',
  'Partitions',
  'Custom',
  'Tuffan',
  'Fix',
];

/**
 * Category-specific attribute configuration presets.
 * Used by WorkBuilderScreen and PricingScreen to dynamically
 * render the correct configuration dropdowns per category.
 */
export const CATEGORY_ATTRIBUTES: Record<ServiceCategory, { key: string; label: string; options: string[] }[]> = {
  Windows: [
    { key: 'track', label: 'Track', options: ['2 Track', '3 Track', '4 Track'] },
    { key: 'gauge', label: 'Gauge', options: ['Light', 'Heavy'] },
  ],
  Doors: [
    { key: 'doorType', label: 'Door Type', options: ['Sliding', 'Openable', 'Casement'] },
    { key: 'material', label: 'Material', options: ['Aluminium', 'UPVC'] },
    { key: 'sheet', label: 'Sheet', options: ['Plain Glass', 'Toughened Glass', 'ACP Sheet', 'Mesh'] },
  ],
  Partitions: [
    { key: 'material', label: 'Material', options: ['Aluminium', 'UPVC', 'Glass'] },
    { key: 'doorType', label: 'Door Type', options: ['With Door', 'Without Door'] },
  ],
  Profiles: [
    { key: 'type', label: 'Type', options: ['Standard', 'Premium'] },
  ],
  Tuffan: [
    { key: 'type', label: 'Type', options: ['10mm', '12mm'] },
  ],
  Custom: [],
  Fix: [],
};
