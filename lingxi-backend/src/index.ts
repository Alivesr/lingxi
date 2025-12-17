import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";
import { initializeDatabase } from "./config/database";
import codeAnalysisRoutes from "./routes/codeAnalysis";

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// 创建上传目录
const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// 路由
app.use("/api/code", codeAnalysisRoutes);

// 健康检查
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    service: "lingxi-backend",
    version: "1.0.0",
  });
});

// 根路由
app.get("/", (req, res) => {
  res.json({
    message: "代码灵犀 - 智能代码分析与知识图谱构建工具 API",
    version: "1.0.0",
    docs: "/api/docs",
    health: "/health",
  });
});

// 错误处理中间件
app.use(
  (
    err: any,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error("Error:", err);

    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        success: false,
        message: "文件大小超过限制（最大50MB）",
      });
    }

    if (err.message === "不支持的文件类型") {
      return res.status(400).json({
        success: false,
        message: err.message,
      });
    }

    res.status(500).json({
      success: false,
      message: "服务器内部错误",
      error: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
);

// 404 处理
app.use("*", (req, res) => {
  res.status(404).json({
    success: false,
    message: "接口不存在",
    path: req.originalUrl,
  });
});

// 启动服务器
const startServer = async () => {
  try {
    console.log("🚀 正在启动代码灵犀后端服务...");

    // 初始化数据库连接
    console.log("📊 正在连接数据库...");
    await initializeDatabase();

    // 启动 HTTP 服务器
    app.listen(PORT, () => {
      console.log(`✅ 服务器已启动！`);
      console.log(`🌐 HTTP 服务: http://localhost:${PORT}`);
      console.log(`📚 API 文档: http://localhost:${PORT}/api/docs`);
      console.log(`💚 健康检查: http://localhost:${PORT}/health`);
      console.log(`🎯 环境: ${process.env.NODE_ENV || "development"}`);
    });
  } catch (error) {
    console.error("❌ 服务器启动失败:", error);
    process.exit(1);
  }
};

// 优雅关闭
process.on("SIGINT", () => {
  console.log("\n🔄 正在关闭服务器...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\n🔄 正在关闭服务器...");
  process.exit(0);
});

// 启动应用
startServer();

