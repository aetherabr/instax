import type { z } from 'zod';

export type TransformFunction = (value: unknown, rawData: Record<string, unknown>) => unknown;

export interface FieldMapping {
  sourcePath: string;
  fallbackPaths?: string[];
  transform?: string | TransformFunction;
  defaultValue?: unknown;
  required?: boolean;
}

export interface ArrayMapping {
  sourcePath: string;
  fallbackPaths?: string[];
  itemMapping: Record<string, FieldMapping>;
}

export interface ProviderMapping<T extends Record<string, unknown> = Record<string, unknown>> {
  providerId: string;
  providerName: string;
  version: string;
  extractionType: 'PROFILE' | 'STORY' | 'POST';
  description: string;
  responseExtractor: {
    dataPath: string;
    fallbackPaths?: string[];
    isArray: boolean;
  };
  fieldMappings: {
    [K in keyof T]: FieldMapping;
  };
  arrayMappings?: Record<string, ArrayMapping>;
  documentation: {
    apiEndpoint?: string;
    sampleResponseUrl?: string;
    fieldNotes?: Record<string, string>;
  };
}

export interface MappingRegistry {
  profile: Record<string, ProviderMapping>;
  story: Record<string, ProviderMapping>;
  post: Record<string, ProviderMapping>;
}

export interface TransformResult<T> {
  success: boolean;
  data?: T;
  errors?: Array<{
    field: string;
    message: string;
    sourcePath?: string;
  }>;
  warnings?: Array<{
    field: string;
    message: string;
  }>;
}
