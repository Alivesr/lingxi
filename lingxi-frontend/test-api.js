// 简单的API连接测试脚本
// 在浏览器控制台中运行此脚本来测试API连接

const testApiConnection = async () => {
  const API_BASE_URL = 'http://localhost:3000';
  
  console.log('🔍 Testing API connection...');
  
  try {
    // 测试健康检查端点
    const healthResponse = await fetch(`${API_BASE_URL}/health`);
    const healthData = await healthResponse.json();
    
    console.log('✅ Health check response:', healthData);
    
    if (healthData.status === 'OK') {
      console.log('🎉 Backend server is running successfully!');
      console.log(`📍 API URL: ${API_BASE_URL}`);
      console.log(`⏰ Uptime: ${healthData.uptime} seconds`);
      console.log(`🌍 Environment: ${healthData.environment}`);
    } else {
      console.log('⚠️ Backend server responded but with unexpected status:', healthData);
    }
    
  } catch (error) {
    console.error('❌ Failed to connect to backend:', error);
    console.log('\n💡 Please make sure:');
    console.log('1. Backend server is running on port 3000');
    console.log('2. MongoDB is running (if required)');
    console.log('3. No firewall blocking the connection');
    console.log('\n🚀 To start backend, run: cd lingxi-backend && npm run dev');
  }
};

// 测试文件上传端点（不需要实际上传文件）
const testFileUploadEndpoint = async () => {
  const API_BASE_URL = 'http://localhost:3000';
  
  try {
    const response = await fetch(`${API_BASE_URL}/api/code/analyze/file`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    // 应该返回400错误，因为没有文件，但这证明端点存在
    if (response.status === 400) {
      console.log('✅ File upload endpoint is accessible');
    } else {
      console.log('⚠️ Unexpected response from file upload endpoint:', response.status);
    }
  } catch (error) {
    console.error('❌ File upload endpoint not accessible:', error);
  }
};

// 运行测试
console.log('🧪 Starting API tests...\n');
testApiConnection().then(() => {
  console.log('\n');
  testFileUploadEndpoint();
});
