<template>
  <div class="code-analysis-view">
    <div class="page-header">
      <h1 class="page-title">
        <el-icon><Document /></el-icon>
        代码分析
      </h1>
      <p class="page-description">深度分析代码结构，提取类、函数、变量等代码元素</p>
    </div>

    <!-- 分析控制面板 -->
    <div class="analysis-controls">
      <el-card>
        <div class="controls-row">
          <div class="control-group">
            <el-radio-group v-model="analysisMode" @change="handleModeChange">
              <el-radio-button value="file">单文件分析</el-radio-button>
              <el-radio-button value="project">项目分析</el-radio-button>
            </el-radio-group>
          </div>

          <div class="control-group" v-if="analysisMode === 'file'">
            <el-upload
              ref="fileUploadRef"
              :action="uploadUrl"
              :auto-upload="false"
              :on-change="handleFileSelect"
              :show-file-list="false"
              accept=".js,.jsx,.ts,.tsx,.vue,.java,.py,.cpp,.c,.h,.cs,.go,.php,.rb,.swift,.kt"
            >
              <el-button type="primary">
                <el-icon><Upload /></el-icon>
                选择文件
              </el-button>
            </el-upload>
          </div>

          <div class="control-group" v-if="analysisMode === 'project'">
            <el-input v-model="projectPath" placeholder="请输入项目路径" style="width: 300px">
              <template #prepend>项目路径</template>
            </el-input>
          </div>

          <div class="control-actions">
            <el-button type="success" @click="startAnalysis" :loading="analyzing">
              <el-icon><VideoPlay /></el-icon>
              {{ analyzing ? "分析中..." : "开始分析" }}
            </el-button>
            <el-button @click="clearResults" :disabled="!hasResults">
              <el-icon><Refresh /></el-icon>
              清除结果
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 分析结果 -->
    <div class="analysis-results" v-if="hasResults">
      <!-- 统计概览 -->
      <div class="results-overview">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>分析概览</span>
              <el-tag :type="getOverallQualityType(overallQuality)">
                质量评分: {{ overallQuality }}/100
              </el-tag>
            </div>
          </template>

          <div class="overview-grid">
            <div class="overview-item">
              <div class="item-value">{{ analysisResults.totalFiles }}</div>
              <div class="item-label">文件数量</div>
            </div>
            <div class="overview-item">
              <div class="item-value">{{ analysisResults.totalElements }}</div>
              <div class="item-label">代码元素</div>
            </div>
            <div class="overview-item">
              <div class="item-value">{{ analysisResults.totalIssues }}</div>
              <div class="item-label">发现问题</div>
            </div>
            <div class="overview-item">
              <div class="item-value">{{ analysisResults.avgComplexity.toFixed(1) }}</div>
              <div class="item-label">平均复杂度</div>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 详细结果标签页 -->
      <div class="results-tabs">
        <el-tabs v-model="activeTab" type="card">
          <!-- 代码元素 -->
          <el-tab-pane label="代码元素" name="elements">
            <div class="elements-section">
              <div class="section-header">
                <div class="filter-controls">
                  <el-select v-model="elementFilter" placeholder="筛选类型" style="width: 120px">
                    <el-option label="全部" value="all" />
                    <el-option label="函数" value="FUNCTION" />
                    <el-option label="类" value="CLASS" />
                    <el-option label="变量" value="VARIABLE" />
                    <el-option label="导入" value="IMPORT" />
                  </el-select>

                  <el-input
                    v-model="searchQuery"
                    placeholder="搜索代码元素..."
                    style="width: 200px"
                    @input="handleSearch"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                </div>
              </div>

              <el-table
                :data="filteredElements"
                stripe
                style="width: 100%"
                v-loading="loadingElements"
              >
                <el-table-column prop="name" label="名称" width="200">
                  <template #default="{ row }">
                    <div class="element-name">
                      <el-icon class="element-icon">
                        <component :is="getElementIcon(row.type)" />
                      </el-icon>
                      <span>{{ row.name }}</span>
                    </div>
                  </template>
                </el-table-column>

                <el-table-column prop="type" label="类型" width="100">
                  <template #default="{ row }">
                    <el-tag :type="getElementTagType(row.type)">{{ row.type }}</el-tag>
                  </template>
                </el-table-column>

                <el-table-column prop="filePath" label="文件路径" show-overflow-tooltip />

                <el-table-column prop="location" label="位置" width="120">
                  <template #default="{ row }">
                    <span>{{ row.startLine }}-{{ row.endLine }}</span>
                  </template>
                </el-table-column>

                <el-table-column prop="complexity" label="复杂度" width="80">
                  <template #default="{ row }">
                    <el-tag v-if="row.complexity" :type="getComplexityTagType(row.complexity)">
                      {{ row.complexity }}
                    </el-tag>
                    <span v-else>-</span>
                  </template>
                </el-table-column>

                <el-table-column label="操作" width="200">
                  <template #default="{ row }">
                    <el-button type="primary" text size="small" @click="viewElementDetails(row)">
                      <el-icon><View /></el-icon>
                      查看
                    </el-button>
                    <el-button type="success" text size="small" @click="generateElementDoc(row)">
                      <el-icon><EditPen /></el-icon>
                      生成文档
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </el-tab-pane>

          <!-- 代码问题 -->
          <el-tab-pane label="代码问题" name="issues">
            <div class="issues-section">
              <div class="section-header">
                <div class="filter-controls">
                  <el-select v-model="issueFilter" placeholder="筛选严重程度" style="width: 120px">
                    <el-option label="全部" value="all" />
                    <el-option label="严重" value="CRITICAL" />
                    <el-option label="高" value="HIGH" />
                    <el-option label="中" value="MEDIUM" />
                    <el-option label="低" value="LOW" />
                  </el-select>
                </div>
              </div>

              <el-table :data="filteredIssues" stripe style="width: 100%">
                <el-table-column prop="severity" label="严重程度" width="100">
                  <template #default="{ row }">
                    <el-tag :type="getSeverityTagType(row.severity)">{{ row.severity }}</el-tag>
                  </template>
                </el-table-column>

                <el-table-column prop="type" label="问题类型" width="120">
                  <template #default="{ row }">
                    <el-tag>{{ row.type }}</el-tag>
                  </template>
                </el-table-column>

                <el-table-column prop="message" label="问题描述" show-overflow-tooltip />

                <el-table-column prop="filePath" label="文件" show-overflow-tooltip />

                <el-table-column prop="startLine" label="行号" width="80" />

                <el-table-column label="操作" width="150">
                  <template #default="{ row }">
                    <el-button type="primary" text size="small" @click="viewIssueDetails(row)">
                      <el-icon><View /></el-icon>
                      查看详情
                    </el-button>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </el-tab-pane>

          <!-- 代码指标 -->
          <el-tab-pane label="代码指标" name="metrics">
            <div class="metrics-section">
              <div class="metrics-grid">
                <el-card class="metric-card" v-for="metric in codeMetrics" :key="metric.name">
                  <div class="metric-header">
                    <el-icon :size="24" :color="metric.color">
                      <component :is="metric.icon" />
                    </el-icon>
                    <span class="metric-name">{{ metric.name }}</span>
                  </div>
                  <div class="metric-value">{{ metric.value }}</div>
                  <div class="metric-description">{{ metric.description }}</div>
                  <el-progress
                    :percentage="metric.percentage"
                    :color="metric.color"
                    :stroke-width="6"
                  />
                </el-card>
              </div>
            </div>
          </el-tab-pane>
        </el-tabs>
      </div>
    </div>

    <!-- 元素详情对话框 -->
    <el-dialog
      v-model="showElementDialog"
      :title="`${selectedElement?.type} - ${selectedElement?.name}`"
      width="800px"
    >
      <div v-if="selectedElement" class="element-details">
        <div class="detail-section">
          <h3>基本信息</h3>
          <el-descriptions :column="2" border>
            <el-descriptions-item label="名称">{{ selectedElement.name }}</el-descriptions-item>
            <el-descriptions-item label="类型">{{ selectedElement.type }}</el-descriptions-item>
            <el-descriptions-item label="文件路径">{{
              selectedElement.filePath
            }}</el-descriptions-item>
            <el-descriptions-item label="位置">
              第 {{ selectedElement.startLine }}-{{ selectedElement.endLine }} 行
            </el-descriptions-item>
            <el-descriptions-item label="复杂度" v-if="selectedElement.complexity">
              {{ selectedElement.complexity }}
            </el-descriptions-item>
          </el-descriptions>
        </div>

        <div class="detail-section" v-if="selectedElement.source">
          <h3>源代码</h3>
          <el-card class="code-preview">
            <pre><code>{{ selectedElement.source }}</code></pre>
          </el-card>
        </div>

        <div class="detail-section" v-if="elementDocumentation">
          <h3>AI 生成文档</h3>
          <div class="documentation-content" v-html="elementDocumentation"></div>
        </div>
      </div>
    </el-dialog>

    <!-- 问题详情对话框 -->
    <el-dialog v-model="showIssueDialog" title="问题详情" width="600px">
      <div v-if="selectedIssue" class="issue-details">
        <el-descriptions :column="1" border>
          <el-descriptions-item label="严重程度">
            <el-tag :type="getSeverityTagType(selectedIssue.severity)">
              {{ selectedIssue.severity }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="问题类型">{{ selectedIssue.type }}</el-descriptions-item>
          <el-descriptions-item label="问题描述">{{ selectedIssue.message }}</el-descriptions-item>
          <el-descriptions-item label="文件路径">{{ selectedIssue.filePath }}</el-descriptions-item>
          <el-descriptions-item label="行号">{{ selectedIssue.startLine }}</el-descriptions-item>
          <el-descriptions-item label="修复建议" v-if="selectedIssue.suggestion">
            {{ selectedIssue.suggestion }}
          </el-descriptions-item>
        </el-descriptions>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { ElMessage } from "element-plus";
import type { UploadInstance, UploadRawFile } from "element-plus";
import { codeAnalysisApi, documentationApi } from "../services/api.mock";
import { useVisualizationStore } from "../stores/visualization";

// 响应式数据
const analysisMode = ref("file");
const projectPath = ref("");
const analyzing = ref(false);
const hasResults = ref(false);
const activeTab = ref("elements");
const elementFilter = ref("all");
const issueFilter = ref("all");
const searchQuery = ref("");
const loadingElements = ref(false);
const overallQuality = ref(85);

// 对话框状态
const showElementDialog = ref(false);
const showIssueDialog = ref(false);
const selectedElement = ref<any>(null);
const selectedIssue = ref<any>(null);
const elementDocumentation = ref("");

// 上传相关
const fileUploadRef = ref<UploadInstance>();
const uploadUrl = "/api/code/analyze/file"; // Use relative path for Vite proxy
const selectedFile = ref<UploadRawFile | null>(null);
const visualizationStore = useVisualizationStore();

// 分析结果数据
const analysisResults = ref({
  totalFiles: 0,
  totalElements: 0,
  totalIssues: 0,
  avgComplexity: 0,
});

// 模拟代码元素数据
const codeElements = ref<any[]>([
  {
    id: "1",
    name: "getUserInfo",
    type: "FUNCTION",
    filePath: "src/services/userService.ts",
    startLine: 15,
    endLine: 28,
    complexity: 3,
    source: `function getUserInfo(userId: string): Promise<User> {
  if (!userId) {
    throw new Error('需要提供用户ID');
  }

  return database.findUser(userId)
    .then(user => {
      if (!user) {
        throw new Error('未找到用户');
      }
      return user;
    });
}`,
  },
  {
    id: "2",
    name: "UserService",
    type: "CLASS",
    filePath: "src/services/userService.ts",
    startLine: 5,
    endLine: 50,
    complexity: 8,
    source: `class UserService {
  constructor(private database: Database) {}

  async createUser(userData: UserData): Promise<User> {
    // 实现
  }

  async updateUser(id: string, data: Partial<UserData>): Promise<User> {
    // 实现
  }
}`,
  },
]);

// 模拟代码问题数据
const codeIssues = ref<any[]>([
  {
    id: "1",
    type: "安全",
    severity: "HIGH",
    message: "使用了不安全的eval()函数",
    filePath: "src/utils/parser.js",
    startLine: 23,
    suggestion: "避免使用eval()，考虑使用JSON.parse()或Function构造函数",
  },
  {
    id: "2",
    type: "性能",
    severity: "MEDIUM",
    message: "循环中存在不必要的DOM查询",
    filePath: "src/components/DataTable.vue",
    startLine: 45,
    suggestion: "将DOM查询移到循环外部，缓存查询结果",
  },
]);

// 代码指标数据
const codeMetrics = ref([
  {
    name: "代码行数",
    value: "2,847",
    description: "有效代码行数",
    percentage: 75,
    color: "#409EFF",
    icon: "Document",
  },
  {
    name: "圈复杂度",
    value: "4.2",
    description: "平均圈复杂度",
    percentage: 60,
    color: "#67C23A",
    icon: "Connection",
  },
  {
    name: "可维护性指数",
    value: "78",
    description: "代码可维护性评分",
    percentage: 78,
    color: "#E6A23C",
    icon: "Tools",
  },
  {
    name: "技术债务",
    value: "12小时",
    description: "估算修复时间",
    percentage: 25,
    color: "#F56C6C",
    icon: "Warning",
  },
]);

// 计算属性
const filteredElements = computed(() => {
  let elements = codeElements.value;

  if (elementFilter.value !== "all") {
    elements = elements.filter((el) => el.type === elementFilter.value);
  }

  if (searchQuery.value) {
    elements = elements.filter((el) =>
      el.name.toLowerCase().includes(searchQuery.value.toLowerCase())
    );
  }

  return elements;
});

const filteredIssues = computed(() => {
  let issues = codeIssues.value;

  if (issueFilter.value !== "all") {
    issues = issues.filter((issue) => issue.severity === issueFilter.value);
  }

  return issues;
});

// 方法
const handleModeChange = () => {
  clearResults();
};

const handleFileSelect = (file: any) => {
  selectedFile.value = file.raw;
};

const startAnalysis = async () => {
  if (analysisMode.value === "file" && !selectedFile.value) {
    ElMessage.warning("请先选择要分析的文件");
    return;
  }

  if (analysisMode.value === "project" && !projectPath.value) {
    ElMessage.warning("请输入项目路径");
    return;
  }

  analyzing.value = true;
  hasResults.value = false;

  try {
    if (analysisMode.value === "file") {
      await visualizationStore.uploadAndAnalyzeFile(selectedFile.value as File);
    } else {
      // For project analysis, we might need a different store action
      // For now, let's assume it follows a similar pattern or needs to be implemented
      ElMessage.warning("项目分析功能正在开发中");
      analyzing.value = false;
      return;
    }

    // The store now handles polling, so we can simplify this component
    // We can watch the store's status to update the UI
    const unwatch = watch(
      () => visualizationStore.status,
      (newStatus: string) => {
        if (newStatus === "completed" || newStatus === "failed") {
          analyzing.value = false;
          if (newStatus === "completed" && visualizationStore.analysisId) {
            fetchAnalysisResults(visualizationStore.analysisId);
          }
          unwatch(); // Stop watching once the process is finished
        }
      }
    );
  } catch (error: any) {
    ElMessage.error(`分析失败: ${error.response?.data?.error || error.message}`);
    console.error("Analysis error:", error);
    analyzing.value = false;
  }
};

// This function is now handled by the store, so we can remove it or simplify it.
/* const pollAnalysisStatus = async (analysisId: string) => {
  const maxAttempts = 30;
  let attempts = 0;

  const poll = async () => {
    if (attempts >= maxAttempts) {
      ElMessage.warning("分析超时，请稍后在列表页查看结果");
      analyzing.value = false;
      return;
    }

    try {
      const res = await codeAnalysisApi.getStatus(analysisId);
      if (res.success && res.data) {
        if (res.data.status === 'completed') {
          ElMessage.success("分析完成！正在获取结果...");
          await fetchAnalysisResults(analysisId);
          analyzing.value = false;
        } else if (res.data.status === 'failed') {
          ElMessage.error(`分析失败: ${res.data.error}`);
          analyzing.value = false;
        } else {
          attempts++;
          setTimeout(poll, 3000);
        }
      } else {
        throw new Error(res.error || '无法获取分析状态');
      }
    } catch (error) {
      console.error("Status polling error:", error);
      ElMessage.error("获取分析状态失败");
      analyzing.value = false;
    }
  };

  setTimeout(poll, 1000);
}; */

const fetchAnalysisResults = async (analysisId: string) => {
  try {
    const res = await codeAnalysisApi.getResults(analysisId);
    if (res.success && res.data) {
      const data = res.data;
      analysisResults.value = {
        totalFiles: data.stats.fileCount || 0,
        totalElements: data.stats.elementCount || 0,
        totalIssues: data.issues.length || 0,
        avgComplexity: data.stats.avgComplexity || 0,
      };
      codeElements.value = data.elements || [];
      codeIssues.value = data.issues || [];
      hasResults.value = true;
    } else {
      throw new Error(res.error || "获取结果失败");
    }
  } catch (error) {
    console.error("Fetch results error:", error);
    ElMessage.error("获取分析结果失败");
  }
};

const clearResults = () => {
  hasResults.value = false;
  analysisResults.value = {
    totalFiles: 0,
    totalElements: 0,
    totalIssues: 0,
    avgComplexity: 0,
  };
  selectedFile.value = null;
  fileUploadRef.value?.clearFiles();
};

const handleSearch = () => {
  // 搜索逻辑已在计算属性中实现
};

const viewElementDetails = async (element: any) => {
  selectedElement.value = element;
  showElementDialog.value = true;

  // 模拟生成文档
  elementDocumentation.value = "正在生成文档...";

  try {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    elementDocumentation.value = `
      <h4>功能描述</h4>
      <p>该${element.type}用于处理用户相关的业务逻辑。</p>

      <h4>参数说明</h4>
      <ul>
        <li><code>userId</code>: 用户ID，字符串类型</li>
      </ul>

      <h4>返回值</h4>
      <p>返回Promise&lt;User&gt;类型的用户对象。</p>

      <h4>使用示例</h4>
      <pre><code>const user = await getUserInfo('12345');</code></pre>
    `;
  } catch (error) {
    elementDocumentation.value = "文档生成失败";
  }
};

const generateElementDoc = async (element: any) => {
  ElMessage.info("正在为 " + element.name + " 生成文档...");

  try {
    const analysisId = visualizationStore.analysisId;
    if (!analysisId) {
      ElMessage.error("无有效的分析会话ID");
      return;
    }
    // For now, let's assume we generate docs for the whole file/analysis
    // A more specific API might be needed for single elements
    const res = await documentationApi.generateDocumentation(analysisId);
    if (res.success) {
      ElMessage.success("文档已成功生成，请在文档页面查看。");
    } else {
      throw new Error(res.error || "文档生成请求失败");
    }
  } catch (error: any) {
    ElMessage.error(`文档生成失败: ${error.message}`);
  }
};

const viewIssueDetails = (issue: any) => {
  selectedIssue.value = issue;
  showIssueDialog.value = true;
};

// 工具方法
const getOverallQualityType = (quality: number) => {
  if (quality >= 80) return "success";
  if (quality >= 60) return "warning";
  return "danger";
};

const getElementIcon = (type: string) => {
  const iconMap: Record<string, string> = {
    FUNCTION: "Operation",
    CLASS: "Collection",
    VARIABLE: "Coin",
    IMPORT: "Download",
    EXPORT: "Upload",
  };
  return iconMap[type] || "Document";
};

const getElementTagType = (type: string) => {
  const typeMap: Record<string, string> = {
    FUNCTION: "primary",
    CLASS: "success",
    VARIABLE: "warning",
    IMPORT: "info",
    EXPORT: "info",
  };
  return typeMap[type] || "";
};

const getComplexityTagType = (complexity: number) => {
  if (complexity <= 3) return "success";
  if (complexity <= 6) return "warning";
  return "danger";
};

const getSeverityTagType = (severity: string) => {
  const typeMap: Record<string, string> = {
    CRITICAL: "danger",
    HIGH: "danger",
    MEDIUM: "warning",
    LOW: "info",
  };
  return typeMap[severity] || "";
};

// 组件挂载
onMounted(() => {
  // 初始化逻辑
});
</script>

<style scoped>
.code-analysis-view {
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
.analysis-controls {
  margin-bottom: 24px;
}

.controls-row {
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

.control-actions {
  margin-left: auto;
  display: flex;
  gap: 12px;
}

/* 结果概览 */
.results-overview {
  margin-bottom: 24px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 24px;
}

.overview-item {
  text-align: center;
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
}

.item-value {
  font-size: 24px;
  font-weight: 600;
  color: #409eff;
  margin-bottom: 4px;
}

.item-label {
  font-size: 12px;
  color: #909399;
}

/* 结果标签页 */
.results-tabs {
  margin-bottom: 24px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.filter-controls {
  display: flex;
  gap: 12px;
  align-items: center;
}

/* 代码元素 */
.element-name {
  display: flex;
  align-items: center;
  gap: 8px;
}

.element-icon {
  color: #909399;
}

/* 代码指标 */
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}

.metric-card {
  text-align: center;
}

.metric-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-bottom: 16px;
}

.metric-name {
  font-weight: 500;
  color: #303133;
}

.metric-value {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #409eff;
}

.metric-description {
  font-size: 12px;
  color: #909399;
  margin-bottom: 16px;
}

/* 详情对话框 */
.element-details,
.issue-details {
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

.documentation-content {
  line-height: 1.6;
}

.documentation-content h4 {
  color: #303133;
  margin: 16px 0 8px 0;
}

.documentation-content code {
  background: #f5f7fa;
  padding: 2px 4px;
  border-radius: 3px;
  font-family: "Monaco", "Menlo", monospace;
}

.documentation-content pre {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 6px;
  overflow-x: auto;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .controls-row {
    flex-direction: column;
    align-items: stretch;
  }

  .control-actions {
    margin-left: 0;
    justify-content: center;
  }

  .overview-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .metrics-grid {
    grid-template-columns: 1fr;
  }

  .filter-controls {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
