// This file contains shared type definitions for the API to avoid circular dependencies.

// API响应类型定义
export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface AnalysisStatus {
  id: string
  status: 'processing' | 'completed' | 'failed'
  fileName: string
  error?: string
  processingTime?: number
  createdAt: string
  updatedAt: string
}

export interface GraphData {
  nodes: Array<{
    id: string | number
    name: string
    type: string
    filePath?: string
    group?: number
    [key: string]: any
  }>
  edges: Array<{
    from: string | number
    to: string | number
    label?: string
    [key: string]: any
  }>
}

export interface GraphStats {
  nodeCount: number
  edgeCount: number
  componentCount: number
  maxDepth: number
}
