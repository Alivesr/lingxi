import { Request, Response } from "express";
import { CodeParserService } from "../services/CodeParserService";
import { Neo4jService } from "../services/Neo4jService";
import { LLMService } from "../services/LLMService";
import * as fs from "fs";
import * as path from "path";

export class CodeAnalysisController {
  private codeParser: CodeParserService;
  private neo4jService: Neo4jService;
  private llmService: LLMService;

  constructor() {
    this.codeParser = new CodeParserService();
    this.neo4jService = new Neo4jService();
    this.llmService = new LLMService();
  }

  /**
   * 上传并分析单个文件
   */
  analyzeFile = async (req: Request, res: Response) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "请上传文件",
        });
      }

      const filePath = req.file.path;
      const originalName = req.file.originalname;

      // 解析文件
      const analysisResult = await this.codeParser.parseFile(filePath);

      // 保存到图数据库
      await this.neo4jService.saveAnalysisResult(analysisResult);

      // 清理临时文件
      fs.unlinkSync(filePath);

      res.json({
        success: true,
        message: "文件分析完成",
        data: {
          fileName: originalName,
          language: analysisResult.language,
          elements: analysisResult.elements.length,
          relationships: analysisResult.relationships.length,
          metrics: analysisResult.metrics,
          issues: analysisResult.issues,
        },
      });
    } catch (error) {
      console.error("Error analyzing file:", error);
      res.status(500).json({
        success: false,
        message: "文件分析失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 分析项目目录
   */
  analyzeProject = async (req: Request, res: Response) => {
    try {
      const { projectPath } = req.body;

      if (!projectPath) {
        return res.status(400).json({
          success: false,
          message: "请提供项目路径",
        });
      }

      if (!fs.existsSync(projectPath)) {
        return res.status(400).json({
          success: false,
          message: "项目路径不存在",
        });
      }

      // 解析整个项目
      const analysisResults = await this.codeParser.parseProject(projectPath);

      // 保存所有结果到图数据库
      for (const result of analysisResults) {
        await this.neo4jService.saveAnalysisResult(result);
      }

      // 统计信息
      const totalElements = analysisResults.reduce(
        (sum, result) => sum + result.elements.length,
        0
      );
      const totalIssues = analysisResults.reduce(
        (sum, result) => sum + result.issues.length,
        0
      );

      res.json({
        success: true,
        message: "项目分析完成",
        data: {
          totalFiles: analysisResults.length,
          totalElements,
          totalIssues,
          languages: [...new Set(analysisResults.map((r) => r.language))],
        },
      });
    } catch (error) {
      console.error("Error analyzing project:", error);
      res.status(500).json({
        success: false,
        message: "项目分析失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 获取代码元素列表
   */
  getCodeElements = async (req: Request, res: Response) => {
    try {
      const { filePath, type } = req.query;

      const elements = await this.neo4jService.getCodeElements(
        filePath as string,
        type as any
      );

      res.json({
        success: true,
        data: elements,
      });
    } catch (error) {
      console.error("Error getting code elements:", error);
      res.status(500).json({
        success: false,
        message: "获取代码元素失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 获取函数调用图
   */
  getFunctionCallGraph = async (req: Request, res: Response) => {
    try {
      const { functionName } = req.query;

      const callGraph = await this.neo4jService.getFunctionCallGraph(
        functionName as string
      );

      res.json({
        success: true,
        data: callGraph,
      });
    } catch (error) {
      console.error("Error getting function call graph:", error);
      res.status(500).json({
        success: false,
        message: "获取函数调用图失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 获取类继承关系
   */
  getClassHierarchy = async (req: Request, res: Response) => {
    try {
      const hierarchy = await this.neo4jService.getClassHierarchy();

      res.json({
        success: true,
        data: hierarchy,
      });
    } catch (error) {
      console.error("Error getting class hierarchy:", error);
      res.status(500).json({
        success: false,
        message: "获取类继承关系失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 获取依赖关系
   */
  getDependencies = async (req: Request, res: Response) => {
    try {
      const { filePath } = req.query;

      const dependencies = await this.neo4jService.getDependencies(
        filePath as string
      );

      res.json({
        success: true,
        data: dependencies,
      });
    } catch (error) {
      console.error("Error getting dependencies:", error);
      res.status(500).json({
        success: false,
        message: "获取依赖关系失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 获取代码统计信息
   */
  getCodeStatistics = async (req: Request, res: Response) => {
    try {
      const statistics = await this.neo4jService.getCodeStatistics();

      res.json({
        success: true,
        data: statistics,
      });
    } catch (error) {
      console.error("Error getting code statistics:", error);
      res.status(500).json({
        success: false,
        message: "获取代码统计信息失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 生成代码文档
   */
  generateDocumentation = async (req: Request, res: Response) => {
    try {
      const { elementId, context } = req.body;

      if (!elementId) {
        return res.status(400).json({
          success: false,
          message: "请提供代码元素ID",
        });
      }

      // 获取代码元素
      const elements = await this.neo4jService.getCodeElements();
      const element = elements.find((e) => e.id === elementId);

      if (!element) {
        return res.status(404).json({
          success: false,
          message: "未找到指定的代码元素",
        });
      }

      // 生成文档
      const documentation = await this.llmService.generateDocumentation(
        element,
        context
      );

      res.json({
        success: true,
        data: {
          elementId,
          elementName: element.name,
          documentation,
        },
      });
    } catch (error) {
      console.error("Error generating documentation:", error);
      res.status(500).json({
        success: false,
        message: "生成文档失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 安全风险分析
   */
  analyzeSecurityRisks = async (req: Request, res: Response) => {
    try {
      const { code, filePath } = req.body;

      if (!code) {
        return res.status(400).json({
          success: false,
          message: "请提供要分析的代码",
        });
      }

      const risks = await this.llmService.analyzeSecurityRisks(code, filePath);

      res.json({
        success: true,
        data: {
          risksCount: risks.length,
          risks,
        },
      });
    } catch (error) {
      console.error("Error analyzing security risks:", error);
      res.status(500).json({
        success: false,
        message: "安全风险分析失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 代码质量评估
   */
  assessCodeQuality = async (req: Request, res: Response) => {
    try {
      const { code, metrics } = req.body;

      if (!code) {
        return res.status(400).json({
          success: false,
          message: "请提供要评估的代码",
        });
      }

      const assessment = await this.llmService.assessCodeQuality(code, metrics);

      res.json({
        success: true,
        data: assessment,
      });
    } catch (error) {
      console.error("Error assessing code quality:", error);
      res.status(500).json({
        success: false,
        message: "代码质量评估失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 生成优化建议
   */
  generateOptimizationSuggestions = async (req: Request, res: Response) => {
    try {
      const { code, performanceMetrics } = req.body;

      if (!code) {
        return res.status(400).json({
          success: false,
          message: "请提供要优化的代码",
        });
      }

      const suggestions = await this.llmService.generateOptimizationSuggestions(
        code,
        performanceMetrics
      );

      res.json({
        success: true,
        data: {
          suggestionsCount: suggestions.length,
          suggestions,
        },
      });
    } catch (error) {
      console.error("Error generating optimization suggestions:", error);
      res.status(500).json({
        success: false,
        message: "生成优化建议失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };

  /**
   * 解释代码逻辑
   */
  explainCode = async (req: Request, res: Response) => {
    try {
      const { code, context } = req.body;

      if (!code) {
        return res.status(400).json({
          success: false,
          message: "请提供要解释的代码",
        });
      }

      const explanation = await this.llmService.explainCode(code, context);

      res.json({
        success: true,
        data: {
          code,
          explanation,
        },
      });
    } catch (error) {
      console.error("Error explaining code:", error);
      res.status(500).json({
        success: false,
        message: "代码解释失败",
        error: error instanceof Error ? error.message : String(error),
      });
    }
  };
}

