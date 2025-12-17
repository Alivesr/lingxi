<template>
  <div class="demo-view">
    <div class="page-header">
      <h1 class="page-title">
        <el-icon><Monitor /></el-icon>
        Demonstration Code
      </h1>
      <p class="page-description">This component is designed to showcase the capabilities of the code analysis tool.</p>
    </div>

    <el-card>
      <template #header>
        <span>User Profile Interaction</span>
      </template>
      <div class="profile-display">
        <p><strong>Username:</strong> {{ user.username }}</p>
        <p><strong>Email:</strong> {{ user.email }}</p>
        <p><strong>Status:</strong> <el-tag :type="statusTagType">{{ userStatus }}</el-tag></p>
      </div>
      <el-button type="primary" @click="fetchUserData" :loading="loading">Refresh Data</el-button>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import { ElMessage } from 'element-plus';

// --- VARIABLE ---
const loading = ref(false);

// --- CLASS DEFINITION ---
class UserProfile {
  id: string;
  username: string;
  email: string;

  constructor(id: string, username: string, email: string) {
    this.id = id;
    this.username = username;
    this.email = this.validateEmail(email);
  }

  /**
   * A simple email validator.
   * NOTE: This is a basic check and not comprehensive.
   * @param email The email string to validate.
   * @returns The validated email or a default.
   */
  private validateEmail(email: string): string {
    const emailRegex = /^[\s@]+@[\s@]+\.[\s@]+$/;
    if (!emailRegex.test(email)) {
      console.warn('Invalid email format provided.');
      return 'invalid@example.com';
    }
    return email;
  }
}

const user = ref(new UserProfile('uid-123', 'demo_user', 'demo@example.com'));

// --- COMPUTED PROPERTY (Acts like a variable) ---
const userStatus = computed(() => {
  return user.value.username === 'demo_user' ? 'Active' : 'Inactive';
});

const statusTagType = computed(() => {
  return userStatus.value === 'Active' ? 'success' : 'info';
});

// --- FUNCTION (Higher Complexity) ---
/**
 * Simulates fetching user data from an API.
 * This function has a higher cyclomatic complexity due to multiple conditional checks.
 */
async function fetchUserData() {
  if (loading.value) return;

  loading.value = true;
  ElMessage.info('Fetching new user data...');

  try {
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1500));

    const randomId = Math.floor(Math.random() * 1000);
    const response = {
      id: `uid-${randomId}`,
      username: `user_${randomId}`,
      email: `user_${randomId}@example.com`,
    };

    if (response && response.id) {
        user.value = new UserProfile(response.id, response.username, response.email);
        ElMessage.success('User data updated successfully!');
    } else {
        throw new Error('Invalid data format from API.');
    }
  } catch (error) {
    ElMessage.error('Failed to fetch user data.');
    console.error(error);
  } finally {
    loading.value = false;
  }
}

// --- FUNCTION (Potential Issue for Analysis) ---
/**
 * A function with a potential performance issue.
 * Using a loop with a DOM-related check inside is inefficient.
 */
function processLargeArray() {
  const largeArray = Array.from({ length: 10000 }, (_, i) => i + 1);
  let processedCount = 0;

  for (let i = 0; i < largeArray.length; i++) {
    // This check simulates a more complex, potentially slow operation
    if (document.querySelector('.demo-view')) {
      processedCount++;
    }
  }

  console.log(`Processed ${processedCount} items.`);
  return processedCount;
}

// Export for external use if needed, also detectable by analysis tool
export { UserProfile, processLargeArray };
</script>

<style scoped>
.demo-view {
  max-width: 1200px;
  margin: 0 auto;
  padding: 24px;
}

.page-header {
  margin-bottom: 24px;
}

.page-title {
  font-size: 28px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 8px;
}

.page-description {
  color: #606266;
  font-size: 16px;
}

.profile-display {
    margin-bottom: 16px;
}

.profile-display p {
    margin: 4px 0;
}
</style>
