import { Router } from "express";
import multer from "multer";
import { CodeAnalysisController } from "../controllers/CodeAnalysisController";
import * as path from "path";

const router = Router();
const controller = new CodeAnalysisController();

// 配置文件上传
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname)
    );
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB
  },
  fileFilter: (req, file, cb) => {
    const allowedExtensions = [
      ".js",
      ".jsx",
      ".ts",
      ".tsx",
      ".vue",
      ".java",
      ".py",
      ".cpp",
      ".c",
      ".h",
      ".cs",
      ".go",
      ".php",
      ".rb",
      ".swift",
      ".kt",
    ];
    const fileExtension = path.extname(file.originalname).toLowerCase();

    if (allowedExtensions.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error("不支持的文件类型"));
    }
  },
});

// 文件分析路由
router.post("/analyze/file", upload.single("file"), controller.analyzeFile);

// 项目分析路由
router.post("/analyze/project", controller.analyzeProject);

// 查询路由
router.get("/elements", controller.getCodeElements);
router.get("/call-graph", controller.getFunctionCallGraph);
router.get("/class-hierarchy", controller.getClassHierarchy);
router.get("/dependencies", controller.getDependencies);
router.get("/statistics", controller.getCodeStatistics);

// AI 功能路由
router.post("/generate/documentation", controller.generateDocumentation);
router.post("/analyze/security", controller.analyzeSecurityRisks);
router.post("/assess/quality", controller.assessCodeQuality);
router.post(
  "/optimize/suggestions",
  controller.generateOptimizationSuggestions
);
router.post("/explain/code", controller.explainCode);

export default router;

