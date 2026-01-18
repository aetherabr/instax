import type { z } from 'zod';
import type { FieldMapping, ProviderMapping, TransformResult } from './types';
import { getTransform, TRANSFORMS } from './transforms';

function getValueByPath(obj: Record<string, unknown>, path: string): unknown {
  if (!path || path === '.') return obj;
  
  const parts = path.split('.');
  let current: unknown = obj;
  
  for (const part of parts) {
    if (current === null || current === undefined) return undefined;
    if (typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  
  return current;
}

function resolveFieldValue(
  rawData: Record<string, unknown>,
  mapping: FieldMapping
): unknown {
  let value = getValueByPath(rawData, mapping.sourcePath);
  
  if ((value === null || value === undefined) && mapping.fallbackPaths) {
    for (const fallbackPath of mapping.fallbackPaths) {
      value = getValueByPath(rawData, fallbackPath);
      if (value !== null && value !== undefined) break;
    }
  }
  
  if (value === null || value === undefined) {
    if (mapping.defaultValue !== undefined) {
      return mapping.defaultValue;
    }
    return null;
  }
  
  if (mapping.transform) {
    const transformFn = typeof mapping.transform === 'string' 
      ? getTransform(mapping.transform)
      : mapping.transform;
    
    if (transformFn) {
      value = transformFn(value, rawData);
    }
  }
  
  return value;
}

export function extractDataFromResponse<T>(
  response: unknown,
  mapping: ProviderMapping<Record<string, unknown>>
): T[] {
  if (!response) return [];
  
  const { dataPath, fallbackPaths, isArray } = mapping.responseExtractor;
  
  let data: unknown;
  
  if (dataPath === '.') {
    data = response;
  } else {
    data = getValueByPath(response as Record<string, unknown>, dataPath);
  }
  
  if ((data === null || data === undefined) && fallbackPaths) {
    for (const fallbackPath of fallbackPaths) {
      data = getValueByPath(response as Record<string, unknown>, fallbackPath);
      if (data !== null && data !== undefined) break;
    }
  }
  
  if (data === null || data === undefined) {
    if (Array.isArray(response)) {
      data = response;
    } else {
      return [];
    }
  }
  
  if (isArray) {
    return Array.isArray(data) ? data as T[] : [data as T];
  }
  
  return [data as T];
}

export function transformItem<T extends Record<string, unknown>>(
  rawData: Record<string, unknown>,
  mapping: ProviderMapping<T>,
  schema?: z.ZodSchema<T>
): TransformResult<T> {
  const result: Record<string, unknown> = {};
  const errors: TransformResult<T>['errors'] = [];
  const warnings: TransformResult<T>['warnings'] = [];
  
  for (const [fieldName, fieldMapping] of Object.entries(mapping.fieldMappings)) {
    try {
      const value = resolveFieldValue(rawData, fieldMapping as FieldMapping);
      
      if (value === null && (fieldMapping as FieldMapping).required) {
        errors.push({
          field: fieldName,
          message: `Required field is missing`,
          sourcePath: (fieldMapping as FieldMapping).sourcePath,
        });
      } else {
        result[fieldName] = value;
      }
    } catch (error) {
      errors.push({
        field: fieldName,
        message: error instanceof Error ? error.message : 'Transform error',
        sourcePath: (fieldMapping as FieldMapping).sourcePath,
      });
    }
  }
  
  result.raw_data = rawData;
  
  if (errors.length > 0) {
    return { success: false, errors, warnings };
  }
  
  if (schema) {
    const parseResult = schema.safeParse(result);
    if (!parseResult.success) {
      return {
        success: false,
        errors: parseResult.error.issues.map(e => ({
          field: e.path.join('.'),
          message: e.message,
        })),
        warnings,
      };
    }
    return { success: true, data: parseResult.data, warnings };
  }
  
  return { success: true, data: result as T, warnings };
}

export function transformItems<T extends Record<string, unknown>>(
  rawItems: Record<string, unknown>[],
  mapping: ProviderMapping<T>,
  schema?: z.ZodSchema<T>
): { items: T[]; errors: Array<{ index: number; errors: TransformResult<T>['errors'] }> } {
  const items: T[] = [];
  const allErrors: Array<{ index: number; errors: TransformResult<T>['errors'] }> = [];
  
  for (let i = 0; i < rawItems.length; i++) {
    const result = transformItem(rawItems[i], mapping, schema);
    if (result.success && result.data) {
      items.push(result.data);
    } else if (result.errors) {
      allErrors.push({ index: i, errors: result.errors });
    }
  }
  
  return { items, errors: allErrors };
}

export interface TransformError {
  index: number;
  errors?: Array<{ field: string; message: string; sourcePath?: string }>;
}

export function createTransformPipeline<T extends Record<string, unknown>>(
  mapping: ProviderMapping<T>,
  schema?: z.ZodSchema<T>
) {
  return {
    extractFromResponse: (response: unknown) => extractDataFromResponse<Record<string, unknown>>(response, mapping),
    transformItem: (rawData: Record<string, unknown>) => transformItem(rawData, mapping, schema),
    transformItems: (rawItems: Record<string, unknown>[]) => transformItems(rawItems, mapping, schema),
    transform: (response: unknown): { items: T[]; errors: TransformError[] } => {
      const rawItems = extractDataFromResponse<Record<string, unknown>>(response, mapping);
      return transformItems(rawItems, mapping, schema);
    },
  };
}
