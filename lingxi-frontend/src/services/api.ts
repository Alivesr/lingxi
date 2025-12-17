import axios from 'axios'
import type { AxiosResponse, AxiosError } from 'axios'
import type { ApiResponse, AnalysisStatus, GraphData, GraphStats } from './api.types'

// API基础配置
const API_BASE_URL = '' // 使用相对路径，通过Vite代理转发

// 创建axios实例
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})

// 请求拦截器
apiClient.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.baseURL || ''}${config.url}`)
    return config
  },
  (error) => {
    console.error('Request Error:', error)
    return Promise.reject(error)
  }
)

// 响应拦截器
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    if (response.data && response.data.success === false) {
      console.error('API Business Error:', response.data.error || response.data.message || 'Unknown error');
    }
    return response
  },
  (error: AxiosError) => {
    console.error('API HTTP Error:', error.response?.status, error.response?.data || error.message);
    return Promise.reject(error)
  }
)

// 代码分析API
import * as mockApi from './api.mock';

const useMock = import.meta.env.VITE_USE_MOCK_API === 'true';

export const codeAnalysisApi = useMock ? mockApi.codeAnalysisApi : {
  uploadFile: (file: File): Promise<ApiResponse<{ analysisId: string; status: string }>> => {
    const formData = new FormData()
    formData.append('file', file)
    
    return apiClient.post('/api/code/analyze/file', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }).then(response => response.data)
  },
  analyzeProject: (projectPath: string): Promise<ApiResponse<{ analysisId: string; status: string }>> => {
    return apiClient.post('/api/code/analyze/project', { projectPath })
      .then(response => response.data)
  },
  getStatus: (analysisId: string): Promise<ApiResponse<AnalysisStatus>> => {
    return apiClient.get(`/api/code/analyze/status/${analysisId}`)
      .then(response => response.data)
  },
  getResults: (analysisId: string): Promise<ApiResponse<any>> => {
    return apiClient.get(`/api/code/analyze/results/${analysisId}`)
      .then(response => response.data)
  },
  getList: (params?: { page?: number; limit?: number; status?: string }): Promise<ApiResponse<any>> => {
    return apiClient.get('/api/code/analyze/list', { params })
      .then(response => response.data)
  },
  deleteAnalysis: (analysisId: string): Promise<ApiResponse> => {
    return apiClient.delete(`/api/code/analyze/${analysisId}`)
      .then(response => response.data)
  },
}

// 可视化API
export const visualizationApi = useMock ? mockApi.visualizationApi : {
  generateKnowledgeGraph: (analysisId: string, type: string = 'dependency', format: string = 'd3'): Promise<ApiResponse<GraphData>> => {
    return apiClient.post('/api/visualization/knowledge-graph', { analysisId, type, format })
      .then(response => response.data)
  },
  generateDependencyGraph: (projectPath: string, includeExternal: boolean = true): Promise<ApiResponse<GraphData>> => {
    return apiClient.post('/api/visualization/dependency-graph', { projectPath, includeExternal })
      .then(response => response.data)
  },
  generateCallGraph: (filePath: string, functionName?: string): Promise<ApiResponse<GraphData>> => {
    return apiClient.post('/api/visualization/call-graph', { filePath, functionName })
      .then(response => response.data)
  },
  generateClassDiagram: (projectPath: string, includePrivate: boolean = false): Promise<ApiResponse<GraphData>> => {
    return apiClient.post('/api/visualization/class-diagram', { projectPath, includePrivate })
      .then(response => response.data)
  },
  getStats: (analysisId: string): Promise<ApiResponse<GraphStats>> => {
    return apiClient.get(`/api/visualization/stats/${analysisId}`)
      .then(response => response.data)
  },
  searchNodes: (query: string, type?: string, limit: number = 20): Promise<ApiResponse<any>> => {
    return apiClient.get('/api/visualization/search', { 
      params: { query, type, limit } 
    }).then(response => response.data)
  },
  getNodeDetails: (nodeId: string): Promise<ApiResponse<any>> => {
    return apiClient.get(`/api/visualization/node/${nodeId}`)
      .then(response => response.data)
  },
  getLayouts: (): Promise<ApiResponse<any>> => {
    return apiClient.get('/api/visualization/layouts')
      .then(response => response.data)
  },
  exportGraph: (graphId: string, format: string = 'json'): Promise<any> => {
    return apiClient.get(`/api/visualization/export/${graphId}`, { 
      params: { format },
      responseType: 'blob'
    }).then(response => response.data)
  },
}

// 安全检测API
export const securityApi = useMock ? mockApi.securityApi : {
  scanSecurity: (analysisId: string): Promise<ApiResponse<any>> => {
    return apiClient.post('/api/security/scan', { analysisId })
      .then(response => response.data)
  },
  getSecurityReport: (analysisId: string): Promise<ApiResponse<any>> => {
    return apiClient.get(`/api/security/report/${analysisId}`)
      .then(response => response.data)
  },
}

// 文档生成API
export const documentationApi = useMock ? mockApi.documentationApi : {
  generateDocumentation: (analysisId: string, format: string = 'markdown'): Promise<ApiResponse<any>> => {
    return apiClient.post('/api/documentation/generate', { analysisId, format })
      .then(response => response.data)
  },
  getDocumentation: (docId: string): Promise<ApiResponse<any>> => {
    return apiClient.get(`/api/documentation/${docId}`)
      .then(response => response.data)
  },
}

// 健康检查API
export const healthApi = useMock ? mockApi.healthApi : {
  checkHealth: (): Promise<ApiResponse<{ status: string; timestamp: string; uptime: number; environment: string }>> => {
    return apiClient.get('/health')
      .then(response => response.data)
  }
}

// 测试API连接
export const testApiConnection = async () => {
  try {
    console.log('Testing API connection...')
    const response = await healthApi.checkHealth()
    console.log('API connection successful:', response)
    return response
  } catch (error) {
    console.error('API connection failed:', error)
    throw error
  }
}

// 导出默认API客户端
export default apiClient
