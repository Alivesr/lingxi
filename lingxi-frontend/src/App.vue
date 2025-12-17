<template>
  <div id="app">
    <el-container class="app-container">
      <!-- 顶部导航栏 -->
      <el-header class="app-header">
        <div class="header-content">
          <div class="logo">
            <el-icon :size="28" color="#409EFF">
              <DataAnalysis />
            </el-icon>
            <h1 class="logo-text">代码灵犀</h1>
          </div>
          <nav class="nav-menu">
            <router-link to="/" class="nav-item">
              <el-icon><House /></el-icon>
              首页
            </router-link>
            <router-link to="/analysis" class="nav-item">
              <el-icon><Document /></el-icon>
              代码分析
            </router-link>
            <router-link to="/visualization" class="nav-item">
              <el-icon><Share /></el-icon>
              知识图谱
            </router-link>
            <router-link to="/documentation" class="nav-item">
              <el-icon><EditPen /></el-icon>
              文档生成
            </router-link>
            <router-link to="/security" class="nav-item">
              <el-icon><Shield /></el-icon>
              安全检测
            </router-link>
          </nav>
          <div class="header-actions">
            <el-button type="primary" @click="showUploadDialog">
              <el-icon><Upload /></el-icon>
              上传文件
            </el-button>
          </div>
        </div>
      </el-header>

      <!-- 主内容区域 -->
      <el-main class="app-main">
        <router-view />
      </el-main>
    </el-container>

    <!-- 文件上传对话框 -->
    <el-dialog
      v-model="uploadDialogVisible"
      title="上传代码文件"
      width="600px"
      :before-close="handleCloseUpload"
    >
      <el-upload
        ref="uploadRef"
        :auto-upload="false"
        :on-change="handleFileChange"
        :accept="acceptedFileTypes"
        drag
      >
        <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
        <div class="el-upload__text">将文件拖到此处，或<em>点击上传</em></div>
        <template #tip>
          <div class="el-upload__tip">
            支持 .js, .ts, .jsx, .tsx, .vue, .java, .py, .cpp, .c, .h, .cs, .go, .php, .rb, .swift,
            .kt 等文件
          </div>
        </template>
      </el-upload>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="uploadDialogVisible = false">取消</el-button>
          <el-button type="primary" @click="submitUpload" :loading="isLoading">
            {{ isLoading ? "分析中..." : "开始分析" }}
          </el-button>
        </span>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { ElMessage } from 'element-plus';
import type { UploadInstance, UploadRawFile } from 'element-plus';
import { useVisualizationStore } from './stores/visualization';

const visualizationStore = useVisualizationStore();

// 对话框可见性
const uploadDialogVisible = ref(false);
const uploadRef = ref<UploadInstance>();

// 从 store 获取加载状态
const isLoading = computed(() => visualizationStore.isLoading);

// 支持的文件类型
const acceptedFileTypes = ".js,.jsx,.ts,.tsx,.vue,.java,.py,.cpp,.c,.h,.cs,.go,.php,.rb,.swift,.kt";

// 显示上传对话框
const showUploadDialog = () => {
  visualizationStore.resetState(); // 重置状态以进行新的上传
  uploadDialogVisible.value = true;
};

// 关闭上传对话框
const handleCloseUpload = () => {
  uploadDialogVisible.value = false;
  uploadRef.value?.clearFiles();
};

// 提交上传
const submitUpload = () => {
  // el-upload 组件实例通过 fileList 属性暴露文件列表
  const fileList = (uploadRef.value as any)?.fileList;
  if (!fileList || fileList.length === 0) {
    ElMessage.warning('请选择要上传的文件');
    return;
  }

  // 我们只处理第一个文件，因为后端目前只支持单文件分析
  const fileToUpload = fileList[0].raw as UploadRawFile;
  if (fileToUpload) {
    visualizationStore.uploadAndAnalyzeFile(fileToUpload);
  }
};

// 监听分析完成状态，完成后自动关闭对话框
watch(
  () => visualizationStore.analysisCompleted,
  (completed) => {
    if (completed) {
      // 延迟关闭，让用户看到成功消息
      setTimeout(() => {
        handleCloseUpload();
      }, 1500);
    }
  }
);

// 监听上传组件中的文件列表，以确保我们只处理一个文件
const handleFileChange = (file: any, fileList: any[]) => {
  if (fileList.length > 1) {
    // 如果用户尝试添加多个文件，则只保留最新的一个
    uploadRef.value?.clearFiles();
    uploadRef.value?.handleStart(file.raw);
    ElMessage.info('当前仅支持单文件分析，已保留最新选择的文件。');
  }
};
</script>

<style scoped>
.app-container {
  width: 100%;
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.app-header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.1);
  flex-shrink: 0;
  height: 60px;
  display: flex;
  align-items: center;
}

.header-content {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 24px;
  height: 100%;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.logo-text {
  font-size: 24px;
  font-weight: 600;
  margin: 0;
  background: linear-gradient(45deg, #ffffff, #e3f2fd);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.nav-menu {
  display: flex;
  gap: 24px;
  flex: 1;
  justify-content: center;
}

.nav-item {
  display: flex;
  align-items: center;
  gap: 6px;
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  padding: 8px 16px;
  border-radius: 6px;
  transition: all 0.3s ease;
  font-weight: 500;
  white-space: nowrap;
}

.nav-item:hover,
.nav-item.router-link-active {
  color: white;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}

.app-main {
  background: #f5f7fa;
  flex: 1;
  overflow-y: auto;
  padding: 0;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

/* 上传组件样式优化 */
:deep(.el-upload) {
  width: 100%;
}

:deep(.el-upload-dragger) {
  width: 100%;
  height: 180px;
  border: 2px dashed #d9d9d9;
  border-radius: 8px;
  background: #fafafa;
  transition: all 0.3s ease;
}

:deep(.el-upload-dragger:hover) {
  border-color: #409eff;
  background: #f0f9ff;
}

:deep(.el-icon--upload) {
  font-size: 48px;
  color: #c0c4cc;
  margin-bottom: 16px;
}

:deep(.el-upload__text) {
  color: #606266;
  font-size: 14px;
}

:deep(.el-upload__tip) {
  color: #909399;
  font-size: 12px;
  margin-top: 8px;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .header-content {
    padding: 0 16px;
  }

  .nav-menu {
    gap: 16px;
  }

  .nav-item {
    padding: 6px 12px;
    font-size: 14px;
  }

  .logo-text {
    font-size: 20px;
  }
}

@media (max-width: 640px) {
  .nav-menu {
    display: none;
  }

  .header-content {
    justify-content: space-between;
  }
}
</style>
