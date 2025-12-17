<template>
  <div class="home-view">
    <!-- 欢迎区域 -->
    <div class="welcome-section">
      <div class="welcome-content">
        <h1 class="welcome-title">
          <el-icon class="title-icon"><DataAnalysis /></el-icon>
          代码灵犀
        </h1>
        <p class="welcome-subtitle">智能代码分析与知识图谱构建工具</p>
        <p class="welcome-description">
          通过先进的AST解析技术和AI大模型，为您的代码项目提供深度分析、
          自动化文档生成、安全风险检测和知识图谱可视化服务
        </p>
        <div class="welcome-actions">
          <el-button type="primary" size="large" @click="$router.push('/analysis')">
            <el-icon><Document /></el-icon>
            开始分析
          </el-button>
          <el-button size="large" @click="showFeatureDialog = true">
            <el-icon><InfoFilled /></el-icon>
            了解更多
          </el-button>
        </div>
      </div>
      <div class="welcome-visual">
        <div class="code-animation">
          <div
            class="code-line"
            v-for="(line, index) in codeLines"
            :key="index"
            :style="{ animationDelay: `${index * 0.2}s` }"
          >
            {{ line }}
          </div>
        </div>
      </div>
    </div>

    <!-- 功能特性 -->
    <div class="features-section">
      <h2 class="section-title">核心功能</h2>
      <div class="features-grid">
        <div class="feature-card" v-for="feature in features" :key="feature.id">
          <div class="feature-icon">
            <el-icon :size="40">
              <component :is="feature.icon" />
            </el-icon>
          </div>
          <h3 class="feature-title">{{ feature.title }}</h3>
          <p class="feature-description">{{ feature.description }}</p>
          <el-button
            type="primary"
            text
            @click="$router.push(feature.route)"
            class="feature-action"
          >
            立即体验 <el-icon><ArrowRight /></el-icon>
          </el-button>
        </div>
      </div>
    </div>

    <!-- 统计信息 -->
    <div class="statistics-section">
      <h2 class="section-title">实时统计</h2>
      <div class="statistics-grid">
        <div class="stat-card" v-for="stat in statistics" :key="stat.label">
          <div class="stat-value">{{ stat.value }}</div>
          <div class="stat-label">{{ stat.label }}</div>
        </div>
      </div>
    </div>

    <!-- 最近分析 -->
    <div class="recent-section">
      <h2 class="section-title">最近分析</h2>
      <el-table :data="recentAnalysis" stripe style="width: 100%" v-loading="loadingRecent">
        <el-table-column prop="fileName" label="文件名" width="200">
          <template #default="{ row }">
            <el-icon class="file-icon"><Document /></el-icon>
            {{ row.fileName }}
          </template>
        </el-table-column>
        <el-table-column prop="language" label="语言" width="120">
          <template #default="{ row }">
            <el-tag :type="getLanguageTagType(row.language)">{{ row.language }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="elements" label="代码元素" width="120" />
        <el-table-column prop="issues" label="问题数量" width="120">
          <template #default="{ row }">
            <el-tag :type="row.issues > 0 ? 'warning' : 'success'">{{ row.issues }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="analyzedAt" label="分析时间" />
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button type="primary" text size="small" @click="viewDetails(row)">
              <el-icon><View /></el-icon>
              查看详情
            </el-button>
            <el-button type="success" text size="small" @click="generateDoc(row)">
              <el-icon><EditPen /></el-icon>
              生成文档
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 功能介绍对话框 -->
    <el-dialog
      v-model="showFeatureDialog"
      title="功能特性介绍"
      width="800px"
      :before-close="() => (showFeatureDialog = false)"
    >
      <div class="feature-details">
        <div class="feature-detail" v-for="feature in features" :key="feature.id">
          <div class="detail-header">
            <el-icon :size="24"><component :is="feature.icon" /></el-icon>
            <h3>{{ feature.title }}</h3>
          </div>
          <p>{{ feature.detail }}</p>
          <ul>
            <li v-for="capability in feature.capabilities" :key="capability">{{ capability }}</li>
          </ul>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from "vue";
import { ElMessage } from "element-plus";

// 响应式数据
const showFeatureDialog = ref(false);
const loadingRecent = ref(true);
const statistics = ref([
  { label: "已分析文件", value: "0" },
  { label: "代码元素", value: "0" },
  { label: "发现问题", value: "0" },
  { label: "生成文档", value: "0" },
]);

// 代码动画行
const codeLines = ref([
  "function analyzeCode(file) {",
  "  const ast = parseAST(file);",
  "  const elements = extractElements(ast);",
  "  const graph = buildKnowledgeGraph(elements);",
  "  return { ast, elements, graph };",
  "}",
]);

// 功能特性
const features = ref([
  {
    id: 1,
    icon: "Document",
    title: "代码分析",
    description: "深度解析代码结构，提取类、函数、变量等元素",
    route: "/analysis",
    detail: "基于抽象语法树(AST)技术，支持多种编程语言的代码解析",
    capabilities: [
      "支持 JavaScript、TypeScript、Python、Java 等主流语言",
      "提取代码元素：类、函数、变量、导入导出关系",
      "计算代码复杂度和质量指标",
      "识别代码模式和反模式",
    ],
  },
  {
    id: 2,
    icon: "Share",
    title: "知识图谱",
    description: "构建代码关系网络，可视化项目结构",
    route: "/visualization",
    detail: "将代码元素及其关系构建成知识图谱，提供直观的可视化展示",
    capabilities: ["函数调用关系图谱", "类继承层次结构", "模块依赖关系网络", "交互式图谱探索"],
  },
  {
    id: 3,
    icon: "EditPen",
    title: "文档生成",
    description: "AI驱动的智能文档生成，提升开发效率",
    route: "/documentation",
    detail: "利用大语言模型理解代码逻辑，自动生成高质量的技术文档",
    capabilities: [
      "API 文档自动生成",
      "代码注释智能补全",
      "函数说明和使用示例",
      "项目架构文档生成",
    ],
  },
  {
    id: 4,
    icon: "Shield",
    title: "安全检测",
    description: "识别潜在安全风险，提供修复建议",
    route: "/security",
    detail: "结合静态分析和AI技术，全面检测代码中的安全隐患",
    capabilities: [
      "常见安全漏洞检测",
      "代码注入风险识别",
      "权限和认证问题分析",
      "安全最佳实践建议",
    ],
  },
]);

// 最近分析记录
const recentAnalysis = ref([]);

// 获取语言标签类型
const getLanguageTagType = (language: string) => {
  const typeMap: Record<string, string> = {
    javascript: "warning",
    typescript: "primary",
    python: "success",
    java: "danger",
    vue: "info",
  };
  return typeMap[language.toLowerCase()] || "";
};

// 查看详情
const viewDetails = (row: any) => {
  ElMessage.info("查看详情功能开发中...");
};

// 生成文档
const generateDoc = (row: any) => {
  ElMessage.info("文档生成功能开发中...");
};

// 加载统计数据
const loadStatistics = async () => {
  try {
    // 这里应该调用API获取真实数据
    // const response = await fetch('/api/code/statistics')
    // const data = await response.json()

    // 模拟数据
    setTimeout(() => {
      statistics.value = [
        { label: "已分析文件", value: "156" },
        { label: "代码元素", value: "2,834" },
        { label: "发现问题", value: "23" },
        { label: "生成文档", value: "89" },
      ];
    }, 1000);
  } catch (error) {
    console.error("Failed to load statistics:", error);
  }
};

// 加载最近分析
const loadRecentAnalysis = async () => {
  try {
    loadingRecent.value = true;

    // 模拟数据
    setTimeout(() => {
      recentAnalysis.value = [
        {
          fileName: "UserService.ts",
          language: "TypeScript",
          elements: 23,
          issues: 2,
          analyzedAt: "2024-03-20 14:30:25",
        },
        {
          fileName: "utils.js",
          language: "JavaScript",
          elements: 15,
          issues: 0,
          analyzedAt: "2024-03-20 12:15:10",
        },
        {
          fileName: "main.py",
          language: "Python",
          elements: 31,
          issues: 5,
          analyzedAt: "2024-03-19 16:45:33",
        },
      ];
      loadingRecent.value = false;
    }, 1500);
  } catch (error) {
    console.error("Failed to load recent analysis:", error);
    loadingRecent.value = false;
  }
};

// 组件挂载
onMounted(() => {
  loadStatistics();
  loadRecentAnalysis();
});
</script>

<style scoped>
.home-view {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
  min-height: 100%;
}

/* 欢迎区域 */
.welcome-section {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 60px;
  align-items: center;
  margin-bottom: 80px;
  padding: 40px 0;
}

.welcome-content {
  max-width: 500px;
}

.welcome-title {
  font-size: 48px;
  font-weight: 700;
  margin-bottom: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  display: flex;
  align-items: center;
  gap: 16px;
}

.title-icon {
  font-size: 48px !important;
  color: #667eea;
}

.welcome-subtitle {
  font-size: 20px;
  color: #606266;
  margin-bottom: 24px;
  font-weight: 500;
}

.welcome-description {
  font-size: 16px;
  line-height: 1.6;
  color: #909399;
  margin-bottom: 32px;
}

.welcome-actions {
  display: flex;
  gap: 16px;
}

/* 代码动画 */
.welcome-visual {
  display: flex;
  justify-content: center;
  align-items: center;
}

.code-animation {
  background: #1e1e1e;
  border-radius: 12px;
  padding: 24px;
  font-family: "Monaco", "Menlo", monospace;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  border: 1px solid #333;
}

.code-line {
  color: #d4d4d4;
  font-size: 14px;
  line-height: 1.6;
  opacity: 0;
  animation: fadeInUp 0.8s ease forwards;
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 功能特性 */
.features-section {
  margin-bottom: 80px;
}

.section-title {
  font-size: 32px;
  font-weight: 600;
  text-align: center;
  margin-bottom: 48px;
  color: #303133;
}

.features-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 32px;
}

.feature-card {
  background: white;
  border-radius: 16px;
  padding: 32px 24px;
  text-align: center;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  transition: all 0.3s ease;
  border: 1px solid #f0f0f0;
}

.feature-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.15);
}

.feature-icon {
  color: #667eea;
  margin-bottom: 20px;
}

.feature-title {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 12px;
  color: #303133;
}

.feature-description {
  color: #606266;
  line-height: 1.6;
  margin-bottom: 20px;
}

.feature-action {
  display: flex;
  align-items: center;
  gap: 4px;
}

/* 统计信息 */
.statistics-section {
  margin-bottom: 80px;
}

.statistics-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 24px;
}

.stat-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 32px 24px;
  border-radius: 16px;
  text-align: center;
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.3);
}

.stat-value {
  font-size: 36px;
  font-weight: 700;
  margin-bottom: 8px;
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
}

/* 最近分析 */
.recent-section {
  margin-bottom: 40px;
}

.file-icon {
  margin-right: 8px;
  color: #909399;
}

/* 功能详情对话框 */
.feature-details {
  max-height: 500px;
  overflow-y: auto;
}

.feature-detail {
  margin-bottom: 32px;
  padding-bottom: 24px;
  border-bottom: 1px solid #f0f0f0;
}

.feature-detail:last-child {
  border-bottom: none;
}

.detail-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}

.detail-header h3 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.feature-detail p {
  color: #606266;
  line-height: 1.6;
  margin-bottom: 16px;
}

.feature-detail ul {
  color: #909399;
  padding-left: 20px;
}

.feature-detail li {
  margin-bottom: 4px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .welcome-section {
    grid-template-columns: 1fr;
    gap: 40px;
    text-align: center;
  }

  .welcome-title {
    font-size: 36px;
    justify-content: center;
  }

  .features-grid {
    grid-template-columns: 1fr;
  }

  .statistics-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
