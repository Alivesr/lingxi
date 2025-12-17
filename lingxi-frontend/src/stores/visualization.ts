import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { ElMessage } from 'element-plus';
import { codeAnalysisApi } from '../services/api';

// 定义分析状态的类型
type AnalysisStatus = 'idle' | 'uploading' | 'processing' | 'completed' | 'failed';

export const useVisualizationStore = defineStore('visualization', () => {
  // State
  const analysisId = ref<string | null>(null);
  const status = ref<AnalysisStatus>('idle');
  const errorMessage = ref<string | null>(null);
  const lastFileUploaded = ref<File | null>(null);

  let pollTimer: number | undefined;

  // Getters
  const isLoading = computed(() => status.value === 'uploading' || status.value === 'processing');
  const analysisCompleted = computed(() => status.value === 'completed');

  // Actions

  /**
   * 停止轮询分析状态
   */
  const stopPolling = () => {
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = undefined;
    }
  };

  /**
   * 轮询分析状态
   * @param id - 要轮询的分析ID
   */
  const pollAnalysisStatus = async (id: string) => {
    stopPolling(); // 确保只有一个轮询在运行

    const maxAttempts = 30; // 最多轮询30次 (30 * 2s = 1 minute)
    let attempts = 0;

    const poll = async () => {
      if (analysisId.value !== id) {
        // 如果开始了新的分析，则停止当前轮询
        return;
      }

      try {
        const response = await codeAnalysisApi.getStatus(id);
        if (response.success && response.data) {
          switch (response.data.status) {
            case 'completed':
              status.value = 'completed';
              ElMessage.success('代码分析完成！');
              stopPolling();
              break;
            case 'failed':
              status.value = 'failed';
              errorMessage.value = response.data.error || '分析失败，请稍后重试。';
              ElMessage.error(`分析失败: ${errorMessage.value}`);
              stopPolling();
              break;
            case 'processing':
              status.value = 'processing';
              attempts++;
              if (attempts < maxAttempts) {
                pollTimer = setTimeout(poll, 2000);
              } else {
                ElMessage.warning('分析超时，请稍后手动查看结果。');
                status.value = 'failed'; // 标记为失败或超时状态
                errorMessage.value = '分析超时。';
                stopPolling();
              }
              break;
          }
        } else {
          throw new Error(response.error || '无法获取分析状态');
        }
      } catch (error: any) {
        console.error('Status check error:', error);
        status.value = 'failed';
        errorMessage.value = error.message || '检查分析状态时发生网络错误。';
        stopPolling();
      }
    };

    poll();
  };

  /**
   * 上传文件并开始分析
   * @param file - 要上传的文件
   */
  const uploadAndAnalyzeFile = async (file: File) => {
    stopPolling(); // 开始新的上传时，停止旧的轮询

    status.value = 'uploading';
    errorMessage.value = null;
    analysisId.value = null;
    lastFileUploaded.value = file;

    try {
      const response = await codeAnalysisApi.uploadFile(file);
      if (response.success && response.data?.analysisId) {
        analysisId.value = response.data.analysisId;
        status.value = 'processing';
        ElMessage.success('文件上传成功，后台分析中...');
        pollAnalysisStatus(analysisId.value);
      } else {
        throw new Error(response.error || '上传失败，未返回分析ID。');
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      status.value = 'failed';
      errorMessage.value = error.response?.data?.error || error.message || '未知上传错误';
      ElMessage.error(`文件上传失败: ${errorMessage.value}`);
    }
  };

  /**
   * 重置状态以便进行新的分析
   */
  const resetState = () => {
    stopPolling();
    analysisId.value = null;
    status.value = 'idle';
    errorMessage.value = null;
    lastFileUploaded.value = null;
  };

  return {
    // State
    analysisId,
    status,
    errorMessage,
    lastFileUploaded,

    // Getters
    isLoading,
    analysisCompleted,

    // Actions
    uploadAndAnalyzeFile,
    resetState,
  };
});
