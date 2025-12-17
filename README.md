# 代码灵犀 (Lingxi Code Analyzer)

<div align="center">

![Logo](https://img.shields.io/badge/Code-Lingxi-blue?style=for-the-badge&logo=code&logoColor=white)

**智能代码分析与知识图谱构建工具**

[![Vue](https://img.shields.io/badge/Vue-3.5-4FC08D?style=flat-square&logo=vue.js)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-22.x-339933?style=flat-square&logo=node.js)](https://nodejs.org/)
[![Neo4j](https://img.shields.io/badge/Neo4j-5.x-008CC1?style=flat-square&logo=neo4j)](https://neo4j.com/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

</div>

## ✨ 项目简介

代码灵犀是一个基于现代 Web 技术栈构建的智能代码分析平台，旨在通过先进的 AST 解析技术和 AI 大模型，为开发者提供深度的代码结构分析、自动化文档生成、安全风险检测和知识图谱可视化服务。

### 🎯 核心功能

- **🔍 智能代码分析**: 基于 AST 技术深度解析代码结构，提取类、函数、变量等代码元素
- **🕸️ 知识图谱构建**: 自动构建代码关系网络，可视化展示项目架构和依赖关系
- **📚 AI 文档生成**: 利用大语言模型自动生成高质量的技术文档和 API 说明
- **🛡️ 安全风险检测**: 智能识别潜在安全漏洞，提供专业的修复建议
- **📊 代码质量评估**: 多维度分析代码质量，给出改进建议和最佳实践
- **🎨 交互式可视化**: 提供直观的图形界面展示分析结果

## 🏗️ 技术架构

### 前端技术栈

- **Vue 3** + **TypeScript**: 现代化前端框架
- **Element Plus**: 企业级 UI 组件库
- **Vite**: 快速构建工具
- **Pinia**: 状态管理
- **D3.js / Vis.js**: 数据可视化和图谱渲染
- **Monaco Editor**: 代码编辑器

### 后端技术栈

- **Node.js** + **Express**: 轻量级 Web 服务器
- **TypeScript**: 类型安全的 JavaScript
- **Neo4j**: 图数据库存储知识图谱
- **Redis**: 缓存和会话管理
- **Babel**: JavaScript/TypeScript 代码解析
- **OpenAI API**: 大语言模型服务

### 支持的编程语言

- JavaScript / TypeScript
- Vue.js 单文件组件
- Java
- Python
- C/C++
- C#
- Go
- PHP
- Ruby
- Swift
- Kotlin

## 🚀 快速开始

### 环境要求

- **Node.js**: >= 18.0.0
- **pnpm**: >= 8.0.0 (推荐) 或 npm >= 9.0.0
- **Neo4j**: >= 5.0.0
- **Redis**: >= 6.0.0

### 安装依赖

```bash
# 克隆项目
git clone https://github.com/your-username/lingxi-code-analyzer.git
cd lingxi-code-analyzer

# 安装前端依赖
cd lingxi-frontend
pnpm install

# 安装后端依赖
cd ../lingxi-backend
npm install
```

### 环境配置

1. **后端环境配置**

在 `lingxi-backend` 目录下创建 `.env` 文件：

```bash
# 服务器配置
PORT=3000
NODE_ENV=development

# Neo4j 图数据库配置
NEO4J_URI=bolt://localhost:7687
NEO4J_USERNAME=neo4j
NEO4J_PASSWORD=your_password

# Redis 缓存配置
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# OpenAI API 配置
OPENAI_API_KEY=your_openai_api_key
OPENAI_BASE_URL=https://api.openai.com/v1

# 文件上传配置
UPLOAD_MAX_SIZE=50MB
```

2. **启动数据库服务**

```bash
# 启动 Neo4j (使用 Docker)
docker run -d \
  --name neo4j \
  -p 7474:7474 -p 7687:7687 \
  -e NEO4J_AUTH=neo4j/password \
  neo4j:latest

# 启动 Redis (使用 Docker)
docker run -d \
  --name redis \
  -p 6379:6379 \
  redis:latest
```

### 运行项目

```bash
# 方法1: 使用启动脚本 (Windows)
./start-dev.bat

# 方法2: 手动启动
# 启动后端服务
cd lingxi-backend
npm run dev

# 启动前端服务 (新终端窗口)
cd lingxi-frontend
pnpm dev
```

访问 http://localhost:5173 查看前端界面
访问 http://localhost:3000 查看后端 API

## 📖 使用指南

### 1. 代码分析

#### 单文件分析

1. 点击导航栏的"代码分析"
2. 选择"单文件分析"模式
3. 上传代码文件或粘贴代码
4. 点击"开始分析"查看结果

#### 项目分析

1. 选择"项目分析"模式
2. 输入项目根目录路径
3. 系统将递归分析所有支持的代码文件

### 2. 知识图谱

1. 进入"知识图谱"页面
2. 选择图谱类型（函数调用图、类继承图、模块依赖图）
3. 选择布局算法和筛选条件
4. 交互式探索代码关系网络

### 3. 文档生成

1. 访问"文档生成"页面
2. 选择生成模式（单个元素、整个文件、项目文档）
3. 配置文档参数（语言、格式、详细程度）
4. AI 自动生成并支持在线编辑

### 4. 安全检测

1. 进入"安全检测"页面
2. 输入要检测的代码或文件路径
3. 选择扫描级别和风险类型
4. 查看详细的安全风险报告和修复建议

## 🔧 API 文档

### 代码分析 API

```bash
# 分析单个文件
POST /api/code/analyze/file
Content-Type: multipart/form-data

# 分析项目
POST /api/code/analyze/project
{
  "projectPath": "/path/to/project"
}

# 获取代码元素
GET /api/code/elements?filePath=xxx&type=FUNCTION

# 获取函数调用图
GET /api/code/call-graph?functionName=xxx
```

### AI 服务 API

```bash
# 生成文档
POST /api/code/generate/documentation
{
  "elementId": "xxx",
  "context": "optional context"
}

# 安全风险分析
POST /api/code/analyze/security
{
  "code": "code snippet",
  "filePath": "/path/to/file"
}

# 代码质量评估
POST /api/code/assess/quality
{
  "code": "code snippet",
  "metrics": {...}
}
```

## 🛠️ 开发指南

### 项目结构

```
lingxi/
├── lingxi-frontend/          # Vue 前端项目
│   ├── src/
│   │   ├── components/       # 通用组件
│   │   ├── views/           # 页面组件
│   │   ├── router/          # 路由配置
│   │   ├── stores/          # 状态管理
│   │   └── utils/           # 工具函数
│   └── ...
├── lingxi-backend/          # Node.js 后端项目
│   ├── src/
│   │   ├── controllers/     # 控制器
│   │   ├── services/        # 业务逻辑
│   │   ├── models/          # 数据模型
│   │   ├── routes/          # 路由定义
│   │   ├── config/          # 配置文件
│   │   └── utils/           # 工具函数
│   └── ...
└── README.md
```

### 代码规范

- 使用 **ESLint** + **Prettier** 进行代码格式化
- 遵循 **TypeScript** 严格模式
- 采用 **Conventional Commits** 规范提交消息
- 使用 **Husky** + **lint-staged** 进行提交前检查

### 扩展开发

#### 添加新的编程语言支持

1. 在 `CodeParserService.ts` 中添加语言检测逻辑
2. 实现对应的 AST 解析方法
3. 更新前端的文件类型过滤器

#### 集成新的 AI 模型

1. 在 `LLMService.ts` 中添加新的模型配置
2. 实现对应的 API 调用方法
3. 更新提示词模板

## 🧪 测试

```bash
# 运行前端测试
cd lingxi-frontend
pnpm test

# 运行后端测试
cd lingxi-backend
npm test

# 运行端到端测试
npm run test:e2e
```

## 📦 部署

### Docker 部署

```bash
# 构建镜像
docker-compose build

# 启动服务
docker-compose up -d
```

### 生产环境部署

```bash
# 构建前端
cd lingxi-frontend
pnpm build

# 构建后端
cd lingxi-backend
npm run build

# 启动生产服务
npm start
```

## 🤝 贡献指南

我们欢迎所有形式的贡献！请遵循以下步骤：

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

### 贡献类型

- 🐛 Bug 修复
- ✨ 新功能开发
- 📚 文档改进
- 🎨 UI/UX 优化
- ⚡ 性能优化
- 🔧 工具和配置改进

## 📋 更新日志

### v1.0.0 (2024-03-20)

**新功能**

- ✨ 基础代码分析功能
- ✨ 知识图谱可视化
- ✨ AI 文档生成
- ✨ 安全风险检测
- ✨ 多语言支持

**技术实现**

- 🏗️ 前后端分离架构
- 🏗️ Neo4j 图数据库集成
- 🏗️ OpenAI API 集成
- 🏗️ 现代化 UI 界面

## 🐛 已知问题

- [ ] Tree-sitter 在 Windows 环境下编译问题
- [ ] 大型项目分析性能优化
- [ ] 图谱渲染在移动端的适配

## 🗺️ 路线图

### v1.1.0 (计划中)

- [ ] 支持更多编程语言
- [ ] 代码重构建议
- [ ] 团队协作功能
- [ ] 插件系统

### v1.2.0 (计划中)

- [ ] 代码相似度检测
- [ ] 自动化测试生成
- [ ] CI/CD 集成
- [ ] 移动端支持

## 📄 许可证

本项目基于 [MIT 许可证](LICENSE) 开源。

## 🙏 致谢

感谢以下开源项目的支持：

- [Vue.js](https://vuejs.org/) - 渐进式 JavaScript 框架
- [Element Plus](https://element-plus.org/) - Vue 3 组件库
- [Neo4j](https://neo4j.com/) - 图数据库
- [Babel](https://babeljs.io/) - JavaScript 编译器
- [D3.js](https://d3js.org/) - 数据可视化库

## 📞 联系我们

- **项目主页**: https://github.com/your-username/lingxi-code-analyzer
- **问题反馈**: https://github.com/your-username/lingxi-code-analyzer/issues
- **讨论交流**: https://github.com/your-username/lingxi-code-analyzer/discussions

---

<div align="center">

**如果这个项目对您有帮助，请给我们一个 ⭐ Star！**

Made with ❤️ by the Lingxi Team

</div>
