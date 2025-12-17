<template>
  <div class="documentation-view">
    <div class="page-header">
      <h1 class="page-title">
        <el-icon><EditPen /></el-icon>
        智能文档生成
      </h1>
      <p class="page-description">利用AI技术自动生成高质量的代码文档</p>
    </div>

    <!-- 文档生成控制面板 -->
    <div class="generation-controls">
      <el-card>
        <div class="controls-row">
          <div class="control-group">
            <el-radio-group v-model="docMode" @change="handleModeChange">
              <el-radio-button value="element">单个元素</el-radio-button>
              <el-radio-button value="file">整个文件</el-radio-button>
              <el-radio-button value="project">项目文档</el-radio-button>
            </el-radio-group>
          </div>

          <div class="control-group" v-if="docMode === 'element'">
            <el-select
              v-model="selectedElementId"
              placeholder="选择代码元素"
              style="width: 200px"
              filterable
            >
              <el-option
                v-for="element in availableElements"
                :key="element.id"
                :label="`${element.name} (${element.type})`"
                :value="element.id"
              />
            </el-select>
          </div>

          <div class="control-group" v-if="docMode === 'file'">
            <el-input v-model="filePath" placeholder="请输入文件路径" style="width: 300px">
              <template #prepend>文件路径</template>
            </el-input>
          </div>

          <div class="control-actions">
            <el-button type="primary" @click="generateDocumentation" :loading="generating">
              <el-icon><MagicStick /></el-icon>
              {{ generating ? "生成中..." : "生成文档" }}
            </el-button>
            <el-button @click="clearDocumentation" :disabled="!hasDocumentation">
              <el-icon><Refresh /></el-icon>
              清除
            </el-button>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 文档配置 -->
    <div class="doc-config" v-if="hasDocumentation || generating">
      <el-card>
        <template #header>
          <span>文档配置</span>
        </template>

        <div class="config-row">
          <div class="config-group">
            <label>文档语言：</label>
            <el-select v-model="docLanguage" style="width: 120px">
              <el-option label="中文" value="zh" />
              <el-option label="English" value="en" />
            </el-select>
          </div>

          <div class="config-group">
            <label>文档格式：</label>
            <el-select v-model="docFormat" style="width: 120px">
              <el-option label="Markdown" value="markdown" />
              <el-option label="HTML" value="html" />
              <el-option label="纯文本" value="text" />
            </el-select>
          </div>

          <div class="config-group">
            <label>详细程度：</label>
            <el-select v-model="docDetail" style="width: 120px">
              <el-option label="简洁" value="brief" />
              <el-option label="标准" value="standard" />
              <el-option label="详细" value="detailed" />
            </el-select>
          </div>

          <div class="config-group">
            <el-checkbox v-model="includeExamples">包含示例</el-checkbox>
          </div>

          <div class="config-group">
            <el-checkbox v-model="includeTypeInfo">包含类型信息</el-checkbox>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 文档预览和编辑 -->
    <div class="documentation-content" v-if="hasDocumentation">
      <el-row :gutter="24">
        <!-- 左侧：文档结构树 -->
        <el-col :span="6">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>文档结构</span>
                <el-button type="primary" text @click="expandAll">
                  <el-icon><Expand /></el-icon>
                  展开全部
                </el-button>
              </div>
            </template>

            <el-tree
              :data="documentStructure"
              :props="treeProps"
              :default-expand-all="false"
              @node-click="handleNodeClick"
              ref="docTreeRef"
            >
              <template #default="{ node, data }">
                <div class="tree-node">
                  <el-icon class="node-icon">
                    <component :is="getNodeIcon(data.type)" />
                  </el-icon>
                  <span class="node-label">{{ data.label }}</span>
                  <el-tag v-if="data.status" :type="getStatusTagType(data.status)" size="small">
                    {{ data.status }}
                  </el-tag>
                </div>
              </template>
            </el-tree>
          </el-card>
        </el-col>

        <!-- 右侧：文档编辑器 -->
        <el-col :span="18">
          <el-card>
            <template #header>
              <div class="card-header">
                <span>{{ currentSection || "文档内容" }}</span>
                <div class="header-actions">
                  <el-button-group>
                    <el-button
                      @click="previewMode = 'edit'"
                      :type="previewMode === 'edit' ? 'primary' : ''"
                    >
                      <el-icon><Edit /></el-icon>
                      编辑
                    </el-button>
                    <el-button
                      @click="previewMode = 'preview'"
                      :type="previewMode === 'preview' ? 'primary' : ''"
                    >
                      <el-icon><View /></el-icon>
                      预览
                    </el-button>
                    <el-button
                      @click="previewMode = 'split'"
                      :type="previewMode === 'split' ? 'primary' : ''"
                    >
                      <el-icon><Grid /></el-icon>
                      分屏
                    </el-button>
                  </el-button-group>

                  <el-button type="success" @click="exportDocumentation">
                    <el-icon><Download /></el-icon>
                    导出
                  </el-button>
                </div>
              </div>
            </template>

            <div class="editor-container">
              <!-- 编辑模式 -->
              <div v-if="previewMode === 'edit'" class="edit-mode">
                <el-input
                  v-model="currentDocContent"
                  type="textarea"
                  :rows="20"
                  placeholder="在此编辑文档内容..."
                  @input="handleContentChange"
                />
              </div>

              <!-- 预览模式 -->
              <div v-if="previewMode === 'preview'" class="preview-mode">
                <div class="markdown-preview" v-html="renderedContent"></div>
              </div>

              <!-- 分屏模式 -->
              <div v-if="previewMode === 'split'" class="split-mode">
                <div class="split-editor">
                  <el-input
                    v-model="currentDocContent"
                    type="textarea"
                    :rows="18"
                    placeholder="在此编辑文档内容..."
                    @input="handleContentChange"
                  />
                </div>
                <div class="split-preview">
                  <div class="markdown-preview" v-html="renderedContent"></div>
                </div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <!-- 文档模板库 -->
    <div class="template-library" v-if="!hasDocumentation">
      <el-card>
        <template #header>
          <span>文档模板库</span>
        </template>

        <div class="templates-grid">
          <div
            class="template-card"
            v-for="template in documentTemplates"
            :key="template.id"
            @click="selectTemplate(template)"
          >
            <div class="template-icon">
              <el-icon :size="32" :color="template.color">
                <component :is="template.icon" />
              </el-icon>
            </div>
            <h3 class="template-title">{{ template.title }}</h3>
            <p class="template-description">{{ template.description }}</p>
            <div class="template-tags">
              <el-tag v-for="tag in template.tags" :key="tag" size="small">{{ tag }}</el-tag>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 导出选项对话框 -->
    <el-dialog v-model="showExportDialog" title="导出文档" width="500px">
      <div class="export-options">
        <div class="option-group">
          <label>导出格式：</label>
          <el-radio-group v-model="exportFormat">
            <el-radio value="markdown">Markdown (.md)</el-radio>
            <el-radio value="html">HTML (.html)</el-radio>
            <el-radio value="pdf">PDF (.pdf)</el-radio>
            <el-radio value="docx">Word (.docx)</el-radio>
          </el-radio-group>
        </div>

        <div class="option-group">
          <label>包含内容：</label>
          <el-checkbox-group v-model="exportIncludes">
            <el-checkbox value="toc">目录</el-checkbox>
            <el-checkbox value="examples">代码示例</el-checkbox>
            <el-checkbox value="diagrams">图表</el-checkbox>
            <el-checkbox value="metadata">元数据</el-checkbox>
          </el-checkbox-group>
        </div>
      </div>

      <template #footer>
        <el-button @click="showExportDialog = false">取消</el-button>
        <el-button type="primary" @click="confirmExport" :loading="exporting">
          {{ exporting ? "导出中..." : "确认导出" }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { ElMessage } from "element-plus";
import { marked } from "marked";

// 响应式数据
const docMode = ref("element");
const selectedElementId = ref("");
const filePath = ref("");
const generating = ref(false);
const hasDocumentation = ref(false);
const previewMode = ref("edit");
const currentSection = ref("");
const currentDocContent = ref("");

// 文档配置
const docLanguage = ref("zh");
const docFormat = ref("markdown");
const docDetail = ref("standard");
const includeExamples = ref(true);
const includeTypeInfo = ref(true);

// 导出相关
const showExportDialog = ref(false);
const exporting = ref(false);
const exportFormat = ref("markdown");
const exportIncludes = ref(["toc", "examples"]);

// 树形组件
const docTreeRef = ref();
const treeProps = {
  children: "children",
  label: "label",
};

// 可用的代码元素
const availableElements = ref([
  { id: "1", name: "getUserInfo", type: "函数" },
  { id: "2", name: "UserService", type: "类" },
  { id: "3", name: "validateEmail", type: "函数" },
  { id: "4", name: "User", type: "接口" },
]);

// 文档结构
const documentStructure = ref([
  {
    id: "1",
    label: "概述",
    type: "section",
    status: "completed",
    children: [
      { id: "1-1", label: "功能描述", type: "content", status: "completed" },
      { id: "1-2", label: "使用场景", type: "content", status: "completed" },
    ],
  },
  {
    id: "2",
    label: "API参考",
    type: "section",
    status: "in-progress",
    children: [
      { id: "2-1", label: "方法列表", type: "content", status: "completed" },
      { id: "2-2", label: "参数说明", type: "content", status: "in-progress" },
      { id: "2-3", label: "返回值", type: "content", status: "pending" },
    ],
  },
  {
    id: "3",
    label: "示例代码",
    type: "section",
    status: "pending",
    children: [
      { id: "3-1", label: "基本用法", type: "content", status: "pending" },
      { id: "3-2", label: "高级用法", type: "content", status: "pending" },
    ],
  },
]);

// 文档模板
const documentTemplates = ref([
  {
    id: "api",
    title: "API文档",
    description: "适用于函数、方法、类的API文档",
    icon: "Operation",
    color: "#409EFF",
    tags: ["API", "函数", "方法"],
  },
  {
    id: "readme",
    title: "README文档",
    description: "项目介绍和使用说明文档",
    icon: "Document",
    color: "#67C23A",
    tags: ["项目", "介绍", "使用"],
  },
  {
    id: "guide",
    title: "使用指南",
    description: "详细的使用教程和最佳实践",
    icon: "Monitor",
    color: "#E6A23C",
    tags: ["教程", "指南", "实践"],
  },
  {
    id: "architecture",
    title: "架构文档",
    description: "系统架构和设计文档",
    icon: "Connection",
    color: "#F56C6C",
    tags: ["架构", "设计", "系统"],
  },
]);

// 计算属性
const renderedContent = computed(() => {
  if (currentDocContent.value) {
    return marked.parse(currentDocContent.value);
  }
  return "";
});

// 方法
const handleModeChange = () => {
  clearDocumentation();
};

const generateDocumentation = async () => {
  if (docMode.value === "element" && !selectedElementId.value) {
    ElMessage.warning("请选择要生成文档的代码元素");
    return;
  }

  if (docMode.value === "file" && !filePath.value) {
    ElMessage.warning("请输入文件路径");
    return;
  }

  generating.value = true;

  try {
    // 模拟文档生成过程
    await new Promise((resolve) => setTimeout(resolve, 3000));

    // 生成示例文档内容
    const selectedElement = availableElements.value.find((el) => el.id === selectedElementId.value);

    currentDocContent.value = `# 函数: ${selectedElement?.name || "获取用户信息"}



## 概述

\`${
      selectedElement?.name
    }\` 函数是用户服务模块的核心功能，负责从数据源中检索特定用户的详细信息。它被设计为健壮、高效且安全，支持多种查询选项以满足不同的业务需求。

此函数首先会验证输入参数的有效性，然后与数据库进行异步通信。它还内置了缓存机制以优化重复查询的性能。

---

## 参数

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| \`userId\` | \`string\` | **是** | 要检索的用户的唯一标识符。不能为空或只包含空格。 |
| \`options\` | \`object\` | 否 | 一个包含查询选项的对象，用于定制返回的数据。 |
| \`options.includeProfile\` | \`boolean\` | 否 | 如果为 \`true\`，则在返回的用户对象中包含完整的用户个人资料。默认为 \`false\`。 |
| \`options.useCache\` | \`boolean\` | 否 | 如果为 \`true\`，则尝试从缓存中获取数据，以提高性能。默认为 \`true\`。 |

---

## 返回值

(\`Promise<User>\`): 一个解析为 \`User\` 对象的 Promise。

### User 对象结构

\`\`\`typescript
interface User {
  id: string;          // 用户ID
  username: string;      // 用户名
  email: string;         // 电子邮箱
  createdAt: Date;       // 创建时间
  profile?: UserProfile; // 可选的用户个人资料
}
\`\`\`

---

## 抛出异常

- \`TypeError\`: 如果 \`userId\` 不是一个有效的字符串。
- \`Error\`: 如果 \`userId\` 未提供或在数据库中找不到对应的用户。

---

## 使用示例

### 1. 基本用法

这是获取用户基本信息的最简单方式。

\`\`\`typescript
import { ${selectedElement?.name} } from './userService';

async function fetchUser(id: string) {
  try {
    const user = await ${selectedElement?.name}(id);
    console.log('成功获取用户:', user);
  } catch (error) {
    console.error('获取用户失败:', error.message);
  }
}

fetchUser('user-12345');
\`\`\`

### 2. 高级用法 (包含个人资料)

传递 \`options\` 对象以获取更详细的用户数据。

\`\`\`typescript
async function fetchDetailedUser(id: string) {
  try {
    const user = await ${selectedElement?.name}(id, { includeProfile: true, useCache: false });
    console.log('用户的详细信息:', user);
  } catch (error) {
    console.error('获取详细信息失败:', error.message);
  }
}

fetchDetailedUser('user-67890');
\`\`\`

---

## 性能考量

- 此函数包含一个内部缓存（TTL: 5分钟）以减少数据库负载。可以通过设置 \`options.useCache\` 为 \`false\` 来绕过缓存。
- 当请求完整的个人资料时 (\`includeProfile: true\`)，由于需要额外的数据连接，响应时间可能会稍长。

## 安全注意事项

- \`userId\` 参数在传递给数据库查询之前会进行严格的清理，以防止SQL注入攻击。
- 返回的 \`User\` 对象会省略密码哈希和其他敏感字段。
`;

    hasDocumentation.value = true;
    currentSection.value = selectedElement?.name || "生成的文档";
    ElMessage.success("文档生成完成！");
  } catch (error) {
    ElMessage.error("文档生成失败，请重试");
    console.error("Generation error:", error);
  } finally {
    generating.value = false;
  }
};

const clearDocumentation = () => {
  hasDocumentation.value = false;
  currentDocContent.value = "";
  currentSection.value = "";
};

const handleNodeClick = (data: any) => {
  currentSection.value = data.label;
  // 这里可以加载对应章节的内容
};

const expandAll = () => {
  docTreeRef.value?.expandAll();
};

const handleContentChange = () => {
  // 实时保存或其他处理
};

const selectTemplate = (template: any) => {
  ElMessage.info(`选择了模板：${template.title}`);
  // 这里可以加载模板内容
};

const exportDocumentation = () => {
  showExportDialog.value = true;
};

const confirmExport = async () => {
  exporting.value = true;

  try {
    // 模拟导出过程
    await new Promise((resolve) => setTimeout(resolve, 2000));

    ElMessage.success(`文档已导出为 ${exportFormat.value} 格式`);
    showExportDialog.value = false;
  } catch (error) {
    ElMessage.error("导出失败，请重试");
  } finally {
    exporting.value = false;
  }
};

// 工具方法
const getNodeIcon = (type: string) => {
  const iconMap: Record<string, string> = {
    section: "Folder",
    content: "Document",
    example: "Code",
  };
  return iconMap[type] || "Document";
};

const getStatusTagType = (status: string) => {
  const typeMap: Record<string, string> = {
    completed: "success",
    "in-progress": "warning",
    pending: "info",
  };
  return typeMap[status] || "";
};

// 组件挂载
onMounted(() => {
  // 初始化逻辑
});
</script>

<style scoped>
.documentation-view {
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
.generation-controls {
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

/* 文档配置 */
.doc-config {
  margin-bottom: 24px;
}

.config-row {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.config-group {
  display: flex;
  align-items: center;
  gap: 8px;
}

.config-group label {
  font-weight: 500;
  color: #606266;
  white-space: nowrap;
}

/* 文档内容 */
.documentation-content {
  margin-bottom: 24px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.header-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

/* 文档树 */
.tree-node {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
}

.node-icon {
  color: #909399;
  font-size: 14px;
}

.node-label {
  flex: 1;
  font-size: 14px;
}

/* 编辑器 */
.editor-container {
  min-height: 500px;
}

.split-mode {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  height: 500px;
}

.split-editor,
.split-preview {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
}

.split-preview {
  padding: 12px;
  overflow-y: auto;
}

.preview-mode,
.markdown-preview {
  min-height: 500px;
  padding: 16px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #fff;
}

:deep(.markdown-preview h1) {
  font-size: 2em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
  margin-bottom: 16px;
}
:deep(.markdown-preview h2) {
  font-size: 1.5em;
  border-bottom: 1px solid #eaecef;
  padding-bottom: 0.3em;
  margin-top: 24px;
  margin-bottom: 16px;
}
:deep(.markdown-preview p) {
  line-height: 1.6;
  margin-bottom: 16px;
}
:deep(.markdown-preview code) {
  background-color: rgba(27, 31, 35, 0.05);
  border-radius: 3px;
  font-size: 85%;
  margin: 0;
  padding: 0.2em 0.4em;
  font-family: SFMono-Regular, Consolas, Liberation Mono, Menlo, monospace;
}
:deep(.markdown-preview pre > code) {
  background-color: transparent;
  border-radius: 0;
  font-size: 100%;
  margin: 0;
  padding: 0;
}
:deep(.markdown-preview pre) {
  background-color: #f6f8fa;
  border-radius: 3px;
  font-size: 85%;
  line-height: 1.45;
  overflow: auto;
  padding: 16px;
}
:deep(.markdown-preview table) {
  border-collapse: collapse;
  width: 100%;
  margin-bottom: 16px;
}
:deep(.markdown-preview th, .markdown-preview td) {
  border: 1px solid #dfe2e5;
  padding: 6px 13px;
}
:deep(.markdown-preview th) {
  font-weight: 600;
}

/* 模板库 */
.template-library {
  margin-bottom: 24px;
}

.templates-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 24px;
}

.template-card {
  padding: 24px;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.template-card:hover {
  border-color: #409eff;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.15);
  transform: translateY(-2px);
}

.template-icon {
  margin-bottom: 16px;
}

.template-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.template-description {
  font-size: 14px;
  color: #606266;
  line-height: 1.5;
  margin-bottom: 16px;
}

.template-tags {
  display: flex;
  gap: 8px;
  justify-content: center;
  flex-wrap: wrap;
}

/* 导出选项 */
.export-options {
  padding: 16px 0;
}

.option-group {
  margin-bottom: 20px;
}

.option-group label {
  display: block;
  font-weight: 500;
  color: #303133;
  margin-bottom: 8px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .controls-row,
  .config-row {
    flex-direction: column;
    align-items: stretch;
  }

  .control-actions,
  .header-actions {
    margin-left: 0;
    justify-content: center;
  }

  .split-mode {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr 1fr;
  }

  .templates-grid {
    grid-template-columns: 1fr;
  }
}
</style>
