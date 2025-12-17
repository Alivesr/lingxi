# Frontend-Backend API 集成说明

## 概述

本项目已完成前端与后端的真实 API 集成，替换了之前的模拟数据。现在前端可以直接调用后端接口进行代码分析、可视化等操作。

## 架构变更

### 1. 新增文件

- `src/services/api.ts` - API 服务层，封装了所有后端接口调用
- `src/stores/visualization.ts` - Pinia 状态管理，管理分析状态
- `.env` 和 `.env.development` - 环境配置文件

### 2. 修改文件

- `src/App.vue` - 更新文件上传功能，使用真实 API
- `src/views/VisualizationView.vue` - 更新可视化组件，从 API 获取数据

## API 端点

### 代码分析 API

- `POST /api/code/analyze/file` - 上传文件进行分析
- `POST /api/code/analyze/project` - 分析项目
- `GET /api/code/analyze/status/:analysisId` - 获取分析状态
- `GET /api/code/analyze/results/:analysisId` - 获取分析结果
- `GET /api/code/analyze/list` - 获取分析列表
- `DELETE /api/code/analyze/:analysisId` - 删除分析

### 可视化 API

- `POST /api/visualization/knowledge-graph` - 生成知识图谱
- `POST /api/visualization/dependency-graph` - 生成依赖图
- `POST /api/visualization/call-graph` - 生成调用图
- `POST /api/visualization/class-diagram` - 生成类图
- `GET /api/visualization/stats/:analysisId` - 获取图谱统计
- `GET /api/visualization/search` - 搜索节点
- `GET /api/visualization/node/:nodeId` - 获取节点详情

### 安全检测 API

- `POST /api/security/scan` - 扫描安全问题
- `GET /api/security/report/:analysisId` - 获取安全报告

### 文档生成 API

- `POST /api/documentation/generate` - 生成文档
- `GET /api/documentation/:docId` - 获取文档

## 使用方法

### 1. 启动后端服务

```bash
cd lingxi-backend
npm install
npm run dev
```

后端服务将在 `http://localhost:3000` 启动。

### 2. 启动前端服务

```bash
cd lingxi-frontend
npm install
npm run dev
```

前端服务将在 `http://localhost:5173` 启动。

### 3. 使用功能

1. **上传文件**: 点击右上角的"上传文件"按钮，选择支持的代码文件
2. **查看分析**: 文件上传后会自动开始分析，完成后会通知用户
3. **知识图谱**: 在"知识图谱"页面查看代码的可视化表示
4. **切换视图**: 可以切换不同的图谱类型（函数调用图、类继承图等）

## 环境配置

### 前端环境变量

- `VITE_API_BASE_URL` - 后端 API 基础 URL（默认: http://localhost:3000）
- `VITE_NODE_ENV` - 环境标识（默认: development）

### 后端环境变量

参考 `lingxi-backend/.env.example` 文件配置：
- 数据库连接
- 文件上传设置
- 安全配置
- 日志配置

## 错误处理

前端实现了完善的错误处理机制：

1. **网络错误**: 自动重试和用户友好的错误提示
2. **API 错误**: 显示后端返回的具体错误信息
3. **超时处理**: 设置合理的请求超时时间
4. **状态轮询**: 文件分析完成后自动更新界面

## 开发调试

### 测试 API 连接

在浏览器控制台运行 `test-api.js` 脚本来测试 API 连接：

```javascript
// 复制 test-api.js 内容到浏览器控制台执行
```

### 查看网络请求

打开浏览器开发者工具的 Network 标签页，可以看到所有的 API 请求和响应。

### 调试模式

在 `.env.development` 中设置 `VITE_DEBUG=true` 启用调试模式，会在控制台输出详细的 API 调用信息。

## 注意事项

1. **CORS 配置**: 后端已配置允许前端域名的跨域请求
2. **文件大小限制**: 默认最大文件大小为 10MB
3. **支持格式**: 支持 .js, .ts, .jsx, .tsx, .vue, .java, .py, .cpp 等代码文件
4. **分析时间**: 复杂文件的分析可能需要较长时间，请耐心等待

## 下一步开发

1. **实时通信**: 可以考虑使用 WebSocket 实现分析进度实时更新
2. **缓存优化**: 对分析结果进行本地缓存
3. **批量处理**: 支持多文件同时上传和分析
4. **导出功能**: 完善图谱和报告的导出功能
