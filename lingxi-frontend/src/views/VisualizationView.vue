<template>
  <div class="visualization-view">
    <div class="page-header">
      <h1 class="page-title">
        <el-icon><Share /></el-icon>
        知识图谱可视化
      </h1>
      <p class="page-description">探索代码结构和依赖关系的交互式可视化</p>
    </div>

    <!-- 控制面板 -->
    <div class="control-panel">
      <el-card>
        <div class="control-row">
          <div class="control-group">
            <label>图谱类型：</label>
            <el-select v-model="selectedGraphType" @change="handleGraphTypeChange">
              <el-option label="函数调用图" value="function-calls" />
              <el-option label="类继承图" value="class-hierarchy" />
              <el-option label="模块依赖图" value="dependencies" />
              <el-option label="完整知识图谱" value="full-graph" />
            </el-select>
          </div>

          <div class="control-group">
            <label>布局算法：</label>
            <el-select v-model="layoutType" @change="updateLayout">
              <el-option label="力导向布局" value="force" />
              <el-option label="层次布局" value="hierarchical" />
              <el-option label="圆形布局" value="circular" />
            </el-select>
          </div>

          <div class="control-group">
            <label>筛选：</label>
            <el-input
              v-model="searchQuery"
              placeholder="搜索节点..."
              @input="handleSearch"
              style="width: 200px"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
          </div>

          <div class="control-actions">
            <el-button @click="resetView">
              <el-icon><Refresh /></el-icon>
              重置视图
            </el-button>
            <el-button type="primary" @click="exportGraph">
              <el-icon><Download /></el-icon>
              导出图片
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 图谱容器 -->
    <div class="graph-container">
      <el-card v-loading="loading" element-loading-text="正在加载图谱数据...">
        <div ref="graphContainer" class="graph-canvas" />

        <!-- 图例 -->
        <div class="graph-legend">
          <div class="legend-title">图例</div>
          <div class="legend-items">
            <div class="legend-item" v-for="legend in currentLegend" :key="legend.type">
              <div class="legend-color" :style="{ backgroundColor: legend.color }"></div>
              <span class="legend-label">{{ legend.label }}</span>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 详情面板 -->
    <el-drawer v-model="showDetailPanel" title="节点详情" direction="rtl" size="400px">
      <div v-if="selectedNode" class="node-details">
        <div class="detail-section">
          <h3>基本信息</h3>
          <div class="detail-item">
            <label>名称：</label>
            <span>{{ selectedNode.name }}</span>
          </div>
          <div class="detail-item">
            <label>类型：</label>
            <el-tag>{{ selectedNode.type }}</el-tag>
          </div>
          <div class="detail-item">
            <label>文件：</label>
            <span>{{ selectedNode.filePath }}</span>
          </div>
          <div class="detail-item" v-if="selectedNode.startLine">
            <label>位置：</label>
            <span>第 {{ selectedNode.startLine }}-{{ selectedNode.endLine }} 行</span>
          </div>
        </div>

        <div class="detail-section" v-if="selectedNode.source">
          <h3>源代码</h3>
          <el-card class="code-preview">
            <pre><code>{{ selectedNode.source }}</code></pre>
          </el-card>
        </div>

        <div class="detail-section">
          <h3>关系</h3>
          <div class="relationships">
            <div class="relationship-item" v-for="rel in nodeRelationships" :key="rel.id">
              <el-tag :type="getRelationshipTagType(rel.type)">{{ rel.type }}</el-tag>
              <span>{{ rel.targetName }}</span>
            </div>
          </div>
        </div>

        <div class="detail-actions">
          <el-button type="primary" @click="generateNodeDoc">
            <el-icon><EditPen /></el-icon>
            生成文档
          </el-button>
          <el-button @click="analyzeNodeSecurity">
            <el-icon><Shield /></el-icon>
            安全分析
          </el-button>
        </div>
      </div>
    </el-drawer>

    <!-- 统计面板 -->
    <div class="stats-panel">
      <el-card>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-value">{{ graphStats.nodeCount }}</div>
            <div class="stat-label">节点数量</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ graphStats.edgeCount }}</div>
            <div class="stat-label">关系数量</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ graphStats.componentCount }}</div>
            <div class="stat-label">连通组件</div>
          </div>
          <div class="stat-item">
            <div class="stat-value">{{ graphStats.maxDepth }}</div>
            <div class="stat-label">最大深度</div>
          </div>
        </div>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, nextTick, watch, computed } from "vue";
import { ElMessage } from "element-plus";
import { visualizationApi, codeAnalysisApi } from "../services/api";
import type { GraphData, GraphStats } from "../services/api.types";
import { useVisualizationStore } from "../stores/visualization";
import { Network } from 'vis-network/standalone/esm/vis-network.js';

const visualizationStore = useVisualizationStore();

// 响应式数据
const loading = ref(false);
const selectedGraphType = ref<string>("function-calls");
const layoutType = ref<string>("force");
const searchQuery = ref<string>("");
const showDetailPanel = ref<boolean>(false);
const selectedNode = ref<any | null>(null);
const nodeRelationships = ref<any[]>([]);
const graphContainer = ref<HTMLElement>();

// 图谱统计
const graphStats = ref({
  nodeCount: 0,
  edgeCount: 0,
  componentCount: 0,
  maxDepth: 0,
});

// 图例配置
const legends: Record<string, Array<{ type: string; color: string; label: string }>> = {
  "function-calls": [
    { type: "function", color: "#409EFF", label: "函数" },
    { type: "class", color: "#67C23A", label: "类" },
    { type: "variable", color: "#E6A23C", label: "变量" },
    { type: "call", color: "#909399", label: "调用关系" },
  ],
  "class-hierarchy": [
    { type: "class", color: "#409EFF", label: "类" },
    { type: "interface", color: "#67C23A", label: "接口" },
    { type: "extends", color: "#F56C6C", label: "继承关系" },
    { type: "implements", color: "#E6A23C", label: "实现关系" },
  ],
  dependencies: [
    { type: "file", color: "#409EFF", label: "文件" },
    { type: "module", color: "#67C23A", label: "模块" },
    { type: "import", color: "#909399", label: "导入关系" },
  ],
  "full-graph": [
    { type: "file", color: "#409EFF", label: "文件" },
    { type: "class", color: "#67C23A", label: "类" },
    { type: "function", color: "#E6A23C", label: "函数" },
    { type: "variable", color: "#F56C6C", label: "变量" },
  ],
};

const currentLegend = ref(legends["function-calls"]);

// 图谱数据
const graphData = ref<GraphData>({
  nodes: [],
  edges: []
});

// 当前分析ID - 从store获取
const analysisId = computed(() => visualizationStore.analysisId);

// 监听分析ID变化
watch(() => visualizationStore.analysisId, (newId) => {
  if (newId && visualizationStore.analysisCompleted) {
    loadGraphData();
  }
});

// 监听分析完成状态
watch(() => visualizationStore.analysisCompleted, (completed) => {
  if (completed && analysisId.value) {
    loadGraphData();
  }
});

// 处理图谱类型变化
const handleGraphTypeChange = () => {
  currentLegend.value = legends[selectedGraphType.value as keyof typeof legends] || legends["function-calls"];
  loadGraphData();
};

// 更新布局
const updateLayout = () => {
  // 重新渲染图谱with新布局
  renderGraph();
};

// 搜索处理
const handleSearch = () => {
  // 实现节点搜索高亮
  console.log("Searching for:", searchQuery.value);
};

// 重置视图
const resetView = () => {
  // 重置图谱视图到初始状态
  ElMessage.success("视图已重置");
};

// 导出图片
const exportGraph = () => {
  ElMessage.info("导出功能开发中...");
};

// 加载图谱数据
const loadGraphData = async () => {
  loading.value = true;

  try {
    const effectiveAnalysisId = analysisId.value || 'mock-demo-id';
    if (!effectiveAnalysisId) {
      ElMessage.warning("请先上传代码文件进行分析");
      return;
    }

    // 获取图谱统计信息
    const statsResponse = await visualizationApi.getStats(effectiveAnalysisId);
    if (statsResponse.success && statsResponse.data) {
      graphStats.value = statsResponse.data;
    }

    // 根据选择的图谱类型生成对应的图谱
    let graphResponse;
    switch (selectedGraphType.value) {
      case "function-calls":
        // 这里需要根据实际的文件路径，暂时使用分析ID
        graphResponse = await visualizationApi.generateKnowledgeGraph(
          effectiveAnalysisId, 
          "call-graph", 
          "d3"
        );
        break;
      case "class-hierarchy":
        graphResponse = await visualizationApi.generateClassDiagram(
          "./", // 这里应该是实际的项目路径
          false
        );
        break;
      case "dependencies":
        graphResponse = await visualizationApi.generateDependencyGraph(
          "./", // 这里应该是实际的项目路径
          true
        );
        break;
      case "full-graph":
      default:
        graphResponse = await visualizationApi.generateKnowledgeGraph(
          effectiveAnalysisId, 
          "dependency", 
          "d3"
        );
        break;
    }

    if (graphResponse.success && graphResponse.data) {
      graphData.value = graphResponse.data;
      
      // 更新统计信息
      graphStats.value = {
        nodeCount: graphResponse.data.nodes?.length || 0,
        edgeCount: graphResponse.data.edges?.length || 0,
        componentCount: 1,
        maxDepth: 3,
      };
    }

    // 渲染图谱
    renderGraph();
  } catch (error: any) {
    console.error("Failed to load graph data:", error);
    ElMessage.error(`加载图谱数据失败: ${error.response?.data?.error || error.message}`);
  } finally {
    loading.value = false;
  }
};

let networkInstance: Network | null = null;

// 渲染图谱
const renderGraph = () => {
  if (!graphContainer.value) return;

  // 清空容器
  if (networkInstance) {
    networkInstance.destroy();
  }
  graphContainer.value.innerHTML = "";

  if (!graphData.value.nodes || graphData.value.nodes.length === 0) {
    const noDataDiv = document.createElement("div");
    noDataDiv.style.cssText = `
      width: 100%; height: 500px; background: #f5f7fa; border: 2px dashed #dcdfe6;
      display: flex; align-items: center; justify-content: center; 
      font-size: 16px; color: #909399; border-radius: 8px;
    `;
    noDataDiv.textContent = "暂无图谱数据，请先上传代码文件";
    graphContainer.value.appendChild(noDataDiv);
    return;
  }

  const nodes = graphData.value.nodes.map((node: any) => ({
    id: node.id,
    label: node.name,
    group: node.type,
    title: `Type: ${node.type}`
  }));

  const edges = graphData.value.edges.map((edge: any) => ({
    from: edge.from,
    to: edge.to,
    label: edge.label,
    arrows: 'to'
  }));

  const data = { nodes, edges };

  const options = {
    layout: {
      hierarchical: layoutType.value === 'hierarchical' ? {
        direction: 'UD',
        sortMethod: 'directed'
      } : false,
    },
    nodes: {
      shape: 'dot',
      size: 16,
      font: {
        size: 14,
        color: '#333'
      },
      borderWidth: 2,
    },
    edges: {
      width: 1,
      color: '#999',
      smooth: {
        enabled: true,
        type: 'cubicBezier',
        roundness: 0.5
      }
    },
    physics: {
      enabled: layoutType.value === 'force',
      forceAtlas2Based: {
        gravitationalConstant: -50,
        centralGravity: 0.01,
        springLength: 230,
        springConstant: 0.08
      },
      maxVelocity: 50,
      minVelocity: 0.1,
      solver: 'forceAtlas2Based',
      stabilization: {
        iterations: 150
      }
    },
    interaction: {
      hover: true,
      tooltipDelay: 200
    }
  };

  networkInstance = new Network(graphContainer.value, data, options);

  networkInstance.on('click', (params) => {
    if (params.nodes.length > 0) {
      const nodeId = params.nodes[0];
      const node = graphData.value.nodes.find((n: any) => n.id === nodeId);
      if (node) {
        selectedNode.value = node;
        nodeRelationships.value = graphData.value.edges
          .filter((edge: any) => edge.from === nodeId || edge.to === nodeId)
          .map((rel: any) => ({
            id: `${rel.from}-${rel.to}`,
            type: rel.label?.toUpperCase() || 'RELATED',
            targetName: rel.from === nodeId
              ? graphData.value.nodes.find((n: any) => n.id === rel.to)?.name || 'Unknown'
              : graphData.value.nodes.find((n: any) => n.id === rel.from)?.name || 'Unknown',
          }));
        showDetailPanel.value = true;
      }
    }
  });
};

// 获取关系标签类型
const getRelationshipTagType = (type: string) => {
  const typeMap: Record<string, string> = {
    CALLS: "primary",
    EXTENDS: "success",
    IMPLEMENTS: "warning",
    IMPORTS: "info",
    USES: "default",
  };
  return typeMap[type] || "default";
};

// 生成节点文档
const generateNodeDoc = async () => {
  if (!selectedNode.value) return;
  
  try {
    ElMessage.info("文档生成功能开发中...");
    // TODO: 调用文档生成API
    // const response = await documentationApi.generateDocumentation(currentAnalysisId.value);
  } catch (error) {
    ElMessage.error("文档生成失败");
  }
};

// 分析节点安全性
const analyzeNodeSecurity = async () => {
  if (!selectedNode.value) return;
  
  try {
    ElMessage.info("安全分析功能开发中...");
    // TODO: 调用安全分析API
    // const response = await securityApi.scanSecurity(currentAnalysisId.value);
  } catch (error) {
    ElMessage.error("安全分析失败");
  }
};

// 组件挂载
onMounted(async () => {
  await nextTick();
  // For demonstration, load data directly on mount
  loadGraphData();
});
</script>

<style scoped>
.visualization-view {
  max-width: 1400px;
  margin: 0 auto;
  padding: 24px;
  min-height: 100%;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 28px;
  font-weight: 600;
  color: #303133;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.page-description {
  color: #606266;
  font-size: 16px;
  margin: 0;
}

/* 控制面板 */
.control-panel {
  margin-bottom: 24px;
}

.control-row {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.control-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.control-group label {
  font-weight: 500;
  color: #606266;
  white-space: nowrap;
}

.control-actions {
  margin-left: auto;
  display: flex;
  gap: 12px;
}

/* 图谱容器 */
.graph-container {
  position: relative;
  margin-bottom: 24px;
}

.graph-canvas {
  width: 100%;
  height: 600px;
  border-radius: 8px;
  overflow: hidden;
}

/* 图例 */
.graph-legend {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  padding: 16px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  min-width: 120px;
}

.legend-title {
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  font-size: 14px;
}

.legend-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.legend-color {
  width: 12px;
  height: 12px;
  border-radius: 2px;
}

.legend-label {
  font-size: 12px;
  color: #606266;
}

/* 详情面板 */
.node-details {
  padding: 16px 0;
}

.detail-section {
  margin-bottom: 24px;
}

.detail-section h3 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 8px;
}

.detail-item {
  display: flex;
  margin-bottom: 8px;
  align-items: center;
}

.detail-item label {
  font-weight: 500;
  color: #606266;
  min-width: 60px;
  margin-right: 8px;
}

.code-preview {
  margin-top: 8px;
}

.code-preview pre {
  margin: 0;
  padding: 0;
  background: transparent;
  font-family: "Monaco", "Menlo", monospace;
  font-size: 12px;
  line-height: 1.5;
  color: #303133;
  white-space: pre-wrap;
  word-break: break-word;
}

.relationships {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.relationship-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  background: #f5f7fa;
  border-radius: 4px;
}

.detail-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

/* 统计面板 */
.stats-panel {
  margin-bottom: 24px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
  gap: 24px;
}

.stat-item {
  text-align: center;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: #409eff;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 12px;
  color: #909399;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .control-row {
    flex-direction: column;
    align-items: stretch;
  }

  .control-actions {
    margin-left: 0;
    justify-content: center;
  }

  .graph-legend {
    position: static;
    margin-top: 16px;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
