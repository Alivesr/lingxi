import type { ApiResponse, AnalysisStatus, GraphData, GraphStats } from './api.types'

// Define a specific type for nodes to avoid implicit 'any' errors
type NodeType = GraphData['nodes'][0];

const mockDelay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// --- Mock Data ---

const mockAnalysisStatus: AnalysisStatus = {
  id: 'mock-analysis-123',
  status: 'completed',
  fileName: 'example-project.zip',
  processingTime: 125,
  createdAt: new Date(Date.now() - 3600 * 1000).toISOString(),
  updatedAt: new Date().toISOString(),
};

const mockGraphData: GraphData = {
  nodes: [
    { id: 'main.ts', name: 'main.ts', type: 'File', group: 1, filePath: '/src/main.ts', lines: 25 },
    { id: 'App.vue', name: 'App.vue', type: 'Component', group: 1, filePath: '/src/App.vue', lines: 150 },
    { id: 'store/index.ts', name: 'store/index.ts', type: 'File', group: 2, filePath: '/src/store/index.ts', lines: 30 },
    { id: 'api.ts', name: 'api.ts', type: 'Service', group: 3, filePath: '/src/services/api.ts', lines: 247 },
    { id: 'axios', name: 'axios', type: 'Library', group: 4, version: '1.6.0' },
    { id: 'createApp', name: 'createApp', type: 'Function', group: 5, filePath: '/src/main.ts' },
    { id: 'useStore', name: 'useStore', type: 'Function', group: 2, filePath: '/src/store/index.ts' },
    { id: 'apiClient', name: 'apiClient', type: 'Constant', group: 3, filePath: '/src/services/api.ts' },
    { id: 'Login.vue', name: 'Login.vue', type: 'Component', group: 1, filePath: '/src/views/Login.vue', lines: 88 },
    { id: 'auth.service.ts', name: 'auth.service.ts', type: 'Service', group: 3, filePath: '/src/services/auth.service.ts', lines: 45 },
  ],
  edges: [
    { from: 'main.ts', to: 'App.vue', label: 'imports' },
    { from: 'main.ts', to: 'store/index.ts', label: 'imports' },
    { from: 'main.ts', to: 'createApp', label: 'calls' },
    { from: 'App.vue', to: 'store/index.ts', label: 'imports' },
    { from: 'App.vue', to: 'useStore', label: 'calls' },
    { from: 'store/index.ts', to: 'api.ts', label: 'imports' },
    { from: 'api.ts', to: 'axios', label: 'imports' },
    { from: 'api.ts', to: 'apiClient', label: 'defines' },
    { from: 'Login.vue', to: 'auth.service.ts', label: 'imports' },
    { from: 'auth.service.ts', to: 'api.ts', label: 'imports' },
  ],
};

const mockGraphStats: GraphStats = {
    nodeCount: 258,
    edgeCount: 512,
    componentCount: 12,
    maxDepth: 8,
};

// --- Mock APIs ---

export const codeAnalysisApi = {
  uploadFile: async (file: File): Promise<ApiResponse<{ analysisId: string; status: string }>> => {
    await mockDelay(1500);
    console.log('Mock API: uploadFile called with', file.name);
    return {
      success: true,
      data: { analysisId: `mock-analysis-${Date.now()}`, status: 'processing' },
    };
  },

  analyzeProject: async (projectPath: string): Promise<ApiResponse<{ analysisId: string; status: string }>> => {
    await mockDelay(1500);
    console.log('Mock API: analyzeProject called with', projectPath);
    return {
      success: true,
      data: { analysisId: `mock-analysis-${Date.now()}`, status: 'processing' },
    };
  },

  getStatus: async (analysisId: string): Promise<ApiResponse<AnalysisStatus>> => {
    await mockDelay(1000);
    console.log('Mock API: getStatus called for', analysisId);
    // Simulate a more realistic status progression
    const random = Math.random();
    let status: 'processing' | 'completed' | 'failed' = 'processing';
    if (random > 0.85) status = 'failed';
    else if (random > 0.3) status = 'completed';

    return {
      success: true,
      data: {
        ...mockAnalysisStatus,
        id: analysisId,
        status: status,
        error: status === 'failed' ? '模拟错误：解析关键文件失败。' : undefined,
      },
    };
  },

  getResults: async (analysisId: string): Promise<ApiResponse<any>> => {
    await mockDelay(1200);
    console.log('Mock API: getResults called for', analysisId);
    return {
      success: true,
      data: {
        stats: {
          fileCount: 25,
          elementCount: 188,
          avgComplexity: 3.8,
        },
        elements: [
          {
            id: "1", name: "getUser", type: "FUNCTION", filePath: "src/services/user.ts",
            startLine: 10, endLine: 25, complexity: 3,
          },
          {
            id: "2", name: "LoginComponent", type: "CLASS", filePath: "src/components/Login.vue",
            startLine: 5, endLine: 80, complexity: 7,
          },
          {
            id: "3", name: "apiClient", type: "VARIABLE", filePath: "src/services/api.ts",
            startLine: 8, endLine: 8, complexity: 1,
          },
        ],
        issues: [
          {
            id: "1", type: "SECURITY", severity: "HIGH", message: "Hardcoded API key found.",
            filePath: "src/config.ts", startLine: 5,
          },
          {
            id: "2", type: "STYLE", severity: "LOW", message: "Line exceeds 120 characters.",
            filePath: "src/utils/helpers.ts", startLine: 42,
          },
        ],
      },
    };
  },

  getList: async (params?: { page?: number; limit?: number; status?: string }): Promise<ApiResponse<any>> => {
    await mockDelay(800);
    console.log('Mock API: getList called with params', params);
    const items = [
      { ...mockAnalysisStatus, id: 'mock-analysis-123', fileName: 'project-a.zip', status: 'completed' },
      { ...mockAnalysisStatus, id: 'mock-analysis-456', status: 'processing', fileName: 'project-b.zip', createdAt: new Date(Date.now() - 7200 * 1000).toISOString() },
      { ...mockAnalysisStatus, id: 'mock-analysis-789', status: 'failed', fileName: 'project-c.zip', error: '编译失败' },
      { ...mockAnalysisStatus, id: 'mock-analysis-101', fileName: 'project-d.zip', status: 'completed' },
    ];
    return {
      success: true,
      data: {
        items: items,
        total: items.length,
        page: params?.page || 1,
        limit: params?.limit || 10,
      },
    };
  },

  deleteAnalysis: async (analysisId: string): Promise<ApiResponse> => {
    await mockDelay(500);
    console.log('Mock API: deleteAnalysis called for', analysisId);
    return { success: true, message: '分析已成功删除。' };
  },
};

export const visualizationApi = {
  generateKnowledgeGraph: async (analysisId: string, type: string = 'dependency', format: string = 'd3'): Promise<ApiResponse<GraphData>> => {
    await mockDelay(2500);
    console.log(`Mock API: generateKnowledgeGraph for ${analysisId} with type ${type}`);
    return { success: true, data: mockGraphData };
  },

  generateDependencyGraph: async (projectPath: string, includeExternal: boolean = true): Promise<ApiResponse<GraphData>> => {
    await mockDelay(1800);
    console.log(`Mock API: generateDependencyGraph for ${projectPath}`);
    return { success: true, data: mockGraphData };
  },

  generateCallGraph: async (filePath: string, functionName?: string): Promise<ApiResponse<GraphData>> => {
    await mockDelay(1500);
    console.log(`Mock API: generateCallGraph for ${filePath}`);
    return { success: true, data: mockGraphData };
  },

  generateClassDiagram: async (projectPath: string, includePrivate: boolean = false): Promise<ApiResponse<GraphData>> => {
    await mockDelay(2200);
    console.log(`Mock API: generateClassDiagram for ${projectPath}`);
    return { success: true, data: mockGraphData };
  },

  getStats: async (analysisId: string): Promise<ApiResponse<GraphStats>> => {
    await mockDelay(600);
    console.log(`Mock API: getStats for ${analysisId}`);
    return { success: true, data: mockGraphStats };
  },

  searchNodes: async (query: string, type?: string, limit: number = 20): Promise<ApiResponse<any>> => {
    await mockDelay(400);
    console.log(`Mock API: searchNodes with query "${query}"`);
    const filteredNodes = mockGraphData.nodes.filter((n: NodeType) => n.name.toLowerCase().includes(query.toLowerCase()));
    return { success: true, data: filteredNodes.slice(0, limit) };
  },

  getNodeDetails: async (nodeId: string): Promise<ApiResponse<any>> => {
    await mockDelay(300);
    console.log(`Mock API: getNodeDetails for ${nodeId}`);
    const node = mockGraphData.nodes.find((n: NodeType) => n.id.toString() === nodeId);
    if (node) {
        return { success: true, data: { ...node, description: `这是 ${node.name} 的模拟描述。它是一个位于 ${node.filePath} 的 ${node.type}。`, codeSnippet: 'const hello = "world";' } };
    }
    return { success: false, error: '节点未找到' };
  },

  getLayouts: async (): Promise<ApiResponse<any>> => {
    await mockDelay(100);
    console.log('Mock API: getLayouts');
    return { success: true, data: ['force-directed', 'circular', 'hierarchical', 'grid'] };
  },

  exportGraph: async (graphId: string, format: string = 'json'): Promise<any> => {
    await mockDelay(700);
    console.log(`Mock API: exportGraph ${graphId} as ${format}`);
    const content = format === 'csv' ? 'from,to,label\nmain.ts,App.vue,imports' : JSON.stringify(mockGraphData);
    const type = format === 'csv' ? 'text/csv' : 'application/json';
    return new Blob([content], { type });
  },
};

export const securityApi = {
  scanSecurity: async (analysisId: string): Promise<ApiResponse<any>> => {
    await mockDelay(3500);
    console.log(`Mock API: scanSecurity for ${analysisId}`);
    return { success: true, data: { scanId: `sec-scan-${Date.now()}`, status: 'processing' } };
  },

  getSecurityReport: async (analysisId: string): Promise<ApiResponse<any>> => {
    await mockDelay(1500);
    console.log(`Mock API: getSecurityReport for ${analysisId}`);
    return {
      success: true,
      data: {
        vulnerabilities: [
          { id: 'vuln-1', severity: 'High', description: '在 MyComponent.vue 组件中发现跨站脚本（XSS）漏洞', cwe: 'CWE-79', file: '/src/components/MyComponent.vue', line: 42 },
          { id: 'vuln-2', severity: 'Medium', description: '不安全的依赖项: old-lib@1.2.3', cwe: 'CWE-1104', file: 'package.json', line: 15 },
          { id: 'vuln-3', severity: 'Low', description: '使用了不安全的哈希函数 MD5', cwe: 'CWE-327', file: '/src/services/auth.service.ts', line: 28 },
        ],
        summary: '发现3个漏洞（1个高危，1个中危，1个低危）。',
        scanDate: new Date().toISOString(),
      },
    };
  },
};

export const documentationApi = {
  generateDocumentation: async (analysisId: string, format: string = 'markdown'): Promise<ApiResponse<any>> => {
    await mockDelay(4000);
    console.log(`Mock API: generateDocumentation for ${analysisId}`);
    return { success: true, data: { docId: `doc-${Date.now()}`, status: 'processing' } };
  },

  getDocumentation: async (docId: string): Promise<ApiResponse<any>> => {
    await mockDelay(1800);
    console.log(`Mock API: getDocumentation for ${docId}`);
    return {
      success: true,
      data: {
        content: '# 项目文档\n\n本文档基于代码分析自动生成。\n\n## 组件\n\n### App.vue\n应用程序的根Vue组件。\n\n- **属性**: 无\n- **状态**: `count`, `user`\n\n## 服务\n\n### api.ts\n处理与后端API的所有通信。',
        format: 'markdown',
        createdAt: new Date().toISOString(),
      },
    };
  },
};

export const healthApi = {
  checkHealth: async (): Promise<ApiResponse<{ status: string; timestamp: string; uptime: number; environment: string }>> => {
    await mockDelay(50);
    console.log('Mock API: checkHealth');
    return {
      success: true,
      data: {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: 123456,
        environment: 'mock',
      },
    };
  },
};
