<template>
  <div class="security-view">
    <div class="page-header">
      <h1 class="page-title">
        <el-icon><Shield /></el-icon>
        安全检测
      </h1>
      <p class="page-description">智能识别代码安全风险，提供专业的修复建议</p>
    </div>

    <!-- 安全检测控制面板 -->
    <div class="security-controls">
      <el-card>
        <div class="controls-row">
          <div class="control-group">
            <el-radio-group v-model="scanMode" @change="handleModeChange">
              <el-radio-button value="code">代码片段</el-radio-button>
              <el-radio-button value="file">单个文件</el-radio-button>
              <el-radio-button value="project">整个项目</el-radio-button>
            </el-radio-group>
          </div>

          <div class="control-group">
            <el-select v-model="scanLevel" placeholder="扫描级别" style="width: 120px">
              <el-option label="快速" value="fast" />
              <el-option label="标准" value="standard" />
              <el-option label="深度" value="deep" />
            </el-select>
          </div>

          <div class="control-group">
            <el-select v-model="riskTypes" multiple placeholder="风险类型" style="width: 200px">
              <el-option label="注入攻击" value="injection" />
              <el-option label="XSS漏洞" value="xss" />
              <el-option label="权限绕过" value="auth" />
              <el-option label="敏感信息" value="sensitive" />
              <el-option label="加密问题" value="crypto" />
            </el-select>
          </div>

          <div class="control-actions">
            <el-button type="danger" @click="startSecurityScan" :loading="scanning">
              <el-icon><Search /></el-icon>
              {{ scanning ? "扫描中..." : "开始扫描" }}
            </el-button>
            <el-button @click="clearResults" :disabled="!hasResults">
              <el-icon><Refresh /></el-icon>
              清除结果
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 代码输入区域 -->
    <div class="code-input-section" v-if="scanMode === 'code'">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>代码输入</span>
            <div class="input-actions">
              <el-button type="primary" text @click="pasteCode">
                <el-icon><CopyDocument /></el-icon>
                粘贴代码
              </el-button>
              <el-button type="primary" text @click="clearCode">
                <el-icon><Delete /></el-icon>
                清空
              </el-button>
            </div>
          </div>
        </template>

        <el-input
          v-model="codeInput"
          type="textarea"
          :rows="12"
          placeholder="请粘贴或输入要检测的代码..."
          class="code-textarea"
        />
      </el-card>
    </div>

    <!-- 文件/项目路径输入 -->
    <div class="path-input-section" v-if="scanMode !== 'code'">
      <el-card>
        <template #header>
          <span>{{ scanMode === "file" ? "文件路径" : "项目路径" }}</span>
        </template>

        <el-input
          v-model="targetPath"
          :placeholder="scanMode === 'file' ? '请输入文件路径...' : '请输入项目根目录路径...'"
        >
          <template #prepend>路径</template>
          <template #append>
            <el-button @click="browsePath">
              <el-icon><Folder /></el-icon>
              浏览
            </el-button>
          </template>
        </el-input>
      </el-card>
    </div>

    <!-- 扫描结果 -->
    <div class="security-results" v-if="hasResults">
      <!-- 安全概览 -->
      <div class="security-overview">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>安全概览</span>
              <el-tag :type="getOverallSecurityType(securityScore)" size="large">
                安全评分: {{ securityScore }}/100
              </el-tag>
            </div>
          </template>

          <div class="overview-grid">
            <div class="overview-item critical">
              <div class="item-icon">
                <el-icon><Warning /></el-icon>
              </div>
              <div class="item-content">
                <div class="item-value">{{ scanResults.critical }}</div>
                <div class="item-label">严重风险</div>
              </div>
            </div>

            <div class="overview-item high">
              <div class="item-icon">
                <el-icon><WarningFilled /></el-icon>
              </div>
              <div class="item-content">
                <div class="item-value">{{ scanResults.high }}</div>
                <div class="item-label">高风险</div>
              </div>
            </div>

            <div class="overview-item medium">
              <div class="item-icon">
                <el-icon><InfoFilled /></el-icon>
              </div>
              <div class="item-content">
                <div class="item-value">{{ scanResults.medium }}</div>
                <div class="item-label">中风险</div>
              </div>
            </div>

            <div class="overview-item low">
              <div class="item-icon">
                <el-icon><Check /></el-icon>
              </div>
              <div class="item-content">
                <div class="item-value">{{ scanResults.low }}</div>
                <div class="item-label">低风险</div>
              </div>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 风险详情 -->
      <div class="risk-details">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>风险详情</span>
              <div class="filter-controls">
                <el-select v-model="riskFilter" placeholder="筛选风险" style="width: 120px">
                  <el-option label="全部" value="all" />
                  <el-option label="严重" value="CRITICAL" />
                  <el-option label="高" value="HIGH" />
                  <el-option label="中" value="MEDIUM" />
                  <el-option label="低" value="LOW" />
                </el-select>

                <el-input v-model="riskSearchQuery" placeholder="搜索风险..." style="width: 200px">
                  <template #prefix>
                    <el-icon><Search /></el-icon>
                  </template>
                </el-input>
              </div>
            </div>
          </template>

          <div class="risk-list">
            <div
              class="risk-item"
              v-for="risk in filteredRisks"
              :key="risk.id"
              :class="`risk-${risk.severity.toLowerCase()}`"
            >
              <div class="risk-header">
                <div class="risk-title">
                  <el-icon class="risk-icon">
                    <component :is="getRiskIcon(risk.type)" />
                  </el-icon>
                  <span class="risk-name">{{ risk.title }}</span>
                  <el-tag :type="getSeverityTagType(risk.severity)">
                    {{ risk.severity }}
                  </el-tag>
                </div>

                <div class="risk-actions">
                  <el-button type="primary" text @click="viewRiskDetails(risk)">
                    <el-icon><View /></el-icon>
                    详情
                  </el-button>
                  <el-button type="success" text @click="generateFix(risk)">
                    <el-icon><Tools /></el-icon>
                    修复建议
                  </el-button>
                </div>
              </div>

              <div class="risk-description">{{ risk.description }}</div>

              <div class="risk-location" v-if="risk.location">
                <el-icon><Location /></el-icon>
                <span>{{ risk.location.file }}:{{ risk.location.line }}</span>
              </div>

              <div class="risk-code" v-if="risk.codeSnippet">
                <pre><code>{{ risk.codeSnippet }}</code></pre>
              </div>
            </div>
          </div>
        </el-card>
      </div>

      <!-- 修复建议 -->
      <div class="fix-suggestions" v-if="selectedRisk">
        <el-card>
          <template #header>
            <span>修复建议 - {{ selectedRisk.title }}</span>
          </template>

          <div class="fix-content">
            <div class="fix-section">
              <h3>问题分析</h3>
              <p>{{ selectedRisk.analysis }}</p>
            </div>

            <div class="fix-section">
              <h3>修复方案</h3>
              <div class="fix-options">
                <div class="fix-option" v-for="fix in selectedRisk.fixes" :key="fix.id">
                  <div class="fix-header">
                    <h4>{{ fix.title }}</h4>
                    <el-tag
                      :type="
                        fix.difficulty === 'easy'
                          ? 'success'
                          : fix.difficulty === 'medium'
                          ? 'warning'
                          : 'danger'
                      "
                    >
                      {{
                        fix.difficulty === "easy"
                          ? "简单"
                          : fix.difficulty === "medium"
                          ? "中等"
                          : "复杂"
                      }}
                    </el-tag>
                  </div>
                  <p>{{ fix.description }}</p>

                  <div class="fix-code" v-if="fix.codeExample">
                    <h5>修复代码示例：</h5>
                    <pre><code>{{ fix.codeExample }}</code></pre>
                  </div>
                </div>
              </div>
            </div>

            <div class="fix-section">
              <h3>预防措施</h3>
              <ul>
                <li v-for="prevention in selectedRisk.prevention" :key="prevention">
                  {{ prevention }}
                </li>
              </ul>
            </div>
          </div>
        </el-card>
      </div>
    </div>

    <!-- 风险详情对话框 -->
    <el-dialog v-model="showRiskDialog" :title="dialogRisk?.title" width="800px">
      <div v-if="dialogRisk" class="risk-dialog-content">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="风险类型">{{ dialogRisk.type }}</el-descriptions-item>
          <el-descriptions-item label="严重程度">
            <el-tag :type="getSeverityTagType(dialogRisk.severity)">
              {{ dialogRisk.severity }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="影响范围">{{ dialogRisk.impact }}</el-descriptions-item>
          <el-descriptions-item label="CVSS评分" v-if="dialogRisk.cvss">{{
            dialogRisk.cvss
          }}</el-descriptions-item>
          <el-descriptions-item label="文件位置" span="2" v-if="dialogRisk.location">
            {{ dialogRisk.location.file }}:{{ dialogRisk.location.line }}
          </el-descriptions-item>
        </el-descriptions>

        <div class="dialog-section" v-if="dialogRisk.codeSnippet">
          <h3>问题代码</h3>
          <pre><code>{{ dialogRisk.codeSnippet }}</code></pre>
        </div>

        <div class="dialog-section">
          <h3>详细描述</h3>
          <p>{{ dialogRisk.detailedDescription }}</p>
        </div>

        <div class="dialog-section" v-if="dialogRisk.references">
          <h3>参考资料</h3>
          <ul>
            <li v-for="ref in dialogRisk.references" :key="ref.url">
              <a :href="ref.url" target="_blank">{{ ref.title }}</a>
            </li>
          </ul>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { ElMessage } from "element-plus";

// 响应式数据
const scanMode = ref("code");
const scanLevel = ref("standard");
const riskTypes = ref(["injection", "xss", "auth"]);
const scanning = ref(false);
const hasResults = ref(false);
const securityScore = ref(75);
const codeInput = ref("");
const targetPath = ref("");
const riskFilter = ref("all");
const riskSearchQuery = ref("");
const selectedRisk = ref(null);
const showRiskDialog = ref(false);
const dialogRisk = ref(null);

// 扫描结果数据
const scanResults = ref({
  critical: 2,
  high: 5,
  medium: 12,
  low: 8,
});

// 模拟风险数据
const securityRisks = ref([
  {
    id: "1",
    title: "SQL注入漏洞",
    type: "injection",
    severity: "CRITICAL",
    description: "在用户输入处理中发现SQL注入漏洞，可能导致数据库被恶意访问",
    location: { file: "src/api/user.js", line: 23 },
    impact: "数据泄露、数据篡改",
    cvss: "9.1",
    codeSnippet: `const query = "SELECT * FROM users WHERE id = " + userId;
database.query(query);`,
    analysis: "直接将用户输入拼接到SQL查询中，没有进行参数化处理，存在SQL注入风险。",
    fixes: [
      {
        id: "1",
        title: "使用参数化查询",
        difficulty: "easy",
        description: "使用预处理语句和参数绑定来防止SQL注入",
        codeExample: `const query = "SELECT * FROM users WHERE id = ?";
database.query(query, [userId]);`,
      },
    ],
    prevention: [
      "始终使用参数化查询或预处理语句",
      "对用户输入进行严格验证和过滤",
      "使用ORM框架来减少直接SQL操作",
    ],
    detailedDescription:
      "SQL注入是一种常见的Web应用程序安全漏洞，攻击者可以通过在输入字段中插入恶意SQL代码来操纵数据库查询。",
    references: [
      {
        title: "OWASP SQL注入防护指南",
        url: "https://owasp.org/www-community/attacks/SQL_Injection",
      },
    ],
  },
  {
    id: "2",
    title: "跨站脚本攻击(XSS)",
    type: "xss",
    severity: "HIGH",
    description: "用户输入未经过滤直接输出到页面，存在XSS攻击风险",
    location: { file: "src/components/UserProfile.vue", line: 45 },
    impact: "会话劫持、页面篡改",
    cvss: "7.2",
    codeSnippet: `<div v-html="userInput"></div>`,
    analysis: "直接使用v-html指令渲染用户输入，没有进行XSS过滤，存在安全风险。",
    fixes: [
      {
        id: "1",
        title: "使用文本插值",
        difficulty: "easy",
        description: "使用双花括号文本插值替代v-html",
        codeExample: `<div>{{ userInput }}</div>`,
      },
      {
        id: "2",
        title: "HTML转义",
        difficulty: "medium",
        description: "对HTML特殊字符进行转义处理",
        codeExample: `<div v-html="escapeHtml(userInput)"></div>`,
      },
    ],
    prevention: [
      "避免使用v-html指令渲染用户输入",
      "对用户输入进行HTML转义",
      "使用内容安全策略(CSP)",
    ],
    detailedDescription:
      "跨站脚本攻击允许攻击者在其他用户的浏览器中执行恶意脚本，可能导致会话劫持、数据窃取等安全问题。",
    references: [
      {
        title: "OWASP XSS防护指南",
        url: "https://owasp.org/www-community/attacks/xss/",
      },
    ],
  },
]);

// 计算属性
const filteredRisks = computed(() => {
  let risks = securityRisks.value;

  if (riskFilter.value !== "all") {
    risks = risks.filter((risk) => risk.severity === riskFilter.value);
  }

  if (riskSearchQuery.value) {
    risks = risks.filter(
      (risk) =>
        risk.title.toLowerCase().includes(riskSearchQuery.value.toLowerCase()) ||
        risk.description.toLowerCase().includes(riskSearchQuery.value.toLowerCase())
    );
  }

  return risks;
});

// 方法
const handleModeChange = () => {
  clearResults();
};

const startSecurityScan = async () => {
  if (scanMode.value === "code" && !codeInput.value.trim()) {
    ElMessage.warning("请输入要检测的代码");
    return;
  }

  if (scanMode.value !== "code" && !targetPath.value.trim()) {
    ElMessage.warning("请输入文件或项目路径");
    return;
  }

  scanning.value = true;

  try {
    // 模拟扫描过程
    await new Promise((resolve) => setTimeout(resolve, 3000));

    hasResults.value = true;
    ElMessage.success("安全扫描完成！");
  } catch (error) {
    ElMessage.error("扫描失败，请重试");
    console.error("Scan error:", error);
  } finally {
    scanning.value = false;
  }
};

const clearResults = () => {
  hasResults.value = false;
  selectedRisk.value = null;
  codeInput.value = "";
  targetPath.value = "";
};

const pasteCode = async () => {
  try {
    const text = await navigator.clipboard.readText();
    codeInput.value = text;
    ElMessage.success("代码已粘贴");
  } catch (error) {
    ElMessage.error("粘贴失败，请手动输入");
  }
};

const clearCode = () => {
  codeInput.value = "";
};

const browsePath = () => {
  ElMessage.info("文件浏览功能开发中...");
};

const viewRiskDetails = (risk: any) => {
  dialogRisk.value = risk;
  showRiskDialog.value = true;
};

const generateFix = (risk: any) => {
  selectedRisk.value = risk;
  ElMessage.success("已生成修复建议");
};

// 工具方法
const getOverallSecurityType = (score: number) => {
  if (score >= 80) return "success";
  if (score >= 60) return "warning";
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

const getRiskIcon = (type: string) => {
  const iconMap: Record<string, string> = {
    injection: "Warning",
    xss: "View",
    auth: "Lock",
    sensitive: "Key",
    crypto: "Lock",
  };
  return iconMap[type] || "Warning";
};

// 组件挂载
onMounted(() => {
  // 初始化逻辑
});
</script>

<style scoped>
.security-view {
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
.security-controls {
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

/* 代码输入区域 */
.code-input-section,
.path-input-section {
  margin-bottom: 24px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.input-actions {
  display: flex;
  gap: 8px;
}

.code-textarea {
  font-family: "Monaco", "Menlo", monospace;
}

/* 安全概览 */
.security-overview {
  margin-bottom: 24px;
}

.overview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 24px;
}

.overview-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  border-radius: 8px;
  background: #f5f7fa;
}

.overview-item.critical {
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a52 100%);
  color: white;
}

.overview-item.high {
  background: linear-gradient(135deg, #ffa726 0%, #ff9800 100%);
  color: white;
}

.overview-item.medium {
  background: linear-gradient(135deg, #42a5f5 0%, #2196f3 100%);
  color: white;
}

.overview-item.low {
  background: linear-gradient(135deg, #66bb6a 0%, #4caf50 100%);
  color: white;
}

.item-icon {
  font-size: 24px;
}

.item-value {
  font-size: 28px;
  font-weight: 600;
  margin-bottom: 4px;
}

.item-label {
  font-size: 14px;
  opacity: 0.9;
}

/* 风险详情 */
.risk-details {
  margin-bottom: 24px;
}

.filter-controls {
  display: flex;
  gap: 12px;
  align-items: center;
}

.risk-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.risk-item {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 16px;
  transition: all 0.3s ease;
}

.risk-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.risk-item.risk-critical {
  border-left: 4px solid #f56c6c;
}

.risk-item.risk-high {
  border-left: 4px solid #e6a23c;
}

.risk-item.risk-medium {
  border-left: 4px solid #409eff;
}

.risk-item.risk-low {
  border-left: 4px solid #67c23a;
}

.risk-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.risk-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.risk-icon {
  color: #909399;
}

.risk-name {
  font-weight: 600;
  color: #303133;
}

.risk-actions {
  display: flex;
  gap: 8px;
}

.risk-description {
  color: #606266;
  line-height: 1.5;
  margin-bottom: 8px;
}

.risk-location {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #909399;
  margin-bottom: 12px;
}

.risk-code {
  background: #f5f7fa;
  border-radius: 4px;
  padding: 8px;
  overflow-x: auto;
}

.risk-code pre {
  margin: 0;
  font-family: "Monaco", "Menlo", monospace;
  font-size: 12px;
  color: #303133;
}

/* 修复建议 */
.fix-suggestions {
  margin-bottom: 24px;
}

.fix-content {
  padding: 16px 0;
}

.fix-section {
  margin-bottom: 24px;
}

.fix-section h3 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 8px;
}

.fix-options {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.fix-option {
  background: #f5f7fa;
  border-radius: 8px;
  padding: 16px;
}

.fix-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.fix-header h4 {
  margin: 0;
  color: #303133;
}

.fix-code {
  margin-top: 12px;
}

.fix-code h5 {
  margin: 0 0 8px 0;
  font-size: 14px;
  color: #606266;
}

.fix-code pre {
  background: #ffffff;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 8px;
  margin: 0;
  font-family: "Monaco", "Menlo", monospace;
  font-size: 12px;
  overflow-x: auto;
}

.fix-section ul {
  padding-left: 20px;
}

.fix-section li {
  margin-bottom: 4px;
  color: #606266;
}

/* 对话框 */
.risk-dialog-content {
  padding: 16px 0;
}

.dialog-section {
  margin: 24px 0;
}

.dialog-section h3 {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 12px;
  border-bottom: 1px solid #f0f0f0;
  padding-bottom: 8px;
}

.dialog-section pre {
  background: #f5f7fa;
  border-radius: 4px;
  padding: 12px;
  font-family: "Monaco", "Menlo", monospace;
  font-size: 12px;
  overflow-x: auto;
}

.dialog-section ul {
  padding-left: 20px;
}

.dialog-section a {
  color: #409eff;
  text-decoration: none;
}

.dialog-section a:hover {
  text-decoration: underline;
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

  .risk-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .risk-actions {
    align-self: flex-end;
  }

  .filter-controls {
    flex-direction: column;
    align-items: stretch;
  }

  .fix-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
}
</style>
