import OpenAI from "openai";
import {
  BaseCodeElement,
  CodeIssue,
  IssueType,
  IssueSeverity,
} from "../models/CodeElement";

export class LLMService {
  private openai: OpenAI;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      baseURL: process.env.OPENAI_BASE_URL || "https://api.openai.com/v1",
    });
  }

  /**
   * 生成代码文档
   */
  async generateDocumentation(
    element: BaseCodeElement,
    context?: string
  ): Promise<string> {
    try {
      const prompt = this.buildDocumentationPrompt(element, context);

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "你是一个专业的代码文档生成助手。请根据提供的代码生成清晰、专业的中文文档。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 1000,
        temperature: 0.3,
      });

      return completion.choices[0]?.message?.content || "无法生成文档";
    } catch (error) {
      console.error("Error generating documentation:", error);
      return "文档生成失败";
    }
  }

  /**
   * 分析代码安全风险
   */
  async analyzeSecurityRisks(
    code: string,
    filePath: string
  ): Promise<CodeIssue[]> {
    try {
      const prompt = this.buildSecurityAnalysisPrompt(code, filePath);

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "你是一个专业的代码安全分析师。请分析代码中的潜在安全风险，并以JSON格式返回结果。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 1500,
        temperature: 0.1,
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) return [];

      try {
        const analysisResult = JSON.parse(response);
        return this.parseSecurityIssues(analysisResult, filePath);
      } catch (parseError) {
        console.error("Error parsing security analysis result:", parseError);
        return [];
      }
    } catch (error) {
      console.error("Error analyzing security risks:", error);
      return [];
    }
  }

  /**
   * 代码质量评估
   */
  async assessCodeQuality(
    code: string,
    metrics: any
  ): Promise<{
    score: number;
    suggestions: string[];
    issues: CodeIssue[];
  }> {
    try {
      const prompt = this.buildQualityAssessmentPrompt(code, metrics);

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "你是一个专业的代码质量评估师。请分析代码质量并提供改进建议，以JSON格式返回结果。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 1500,
        temperature: 0.2,
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        return { score: 0, suggestions: [], issues: [] };
      }

      try {
        const result = JSON.parse(response);
        return {
          score: result.score || 0,
          suggestions: result.suggestions || [],
          issues: this.parseQualityIssues(result.issues || []),
        };
      } catch (parseError) {
        console.error("Error parsing quality assessment result:", parseError);
        return { score: 0, suggestions: [], issues: [] };
      }
    } catch (error) {
      console.error("Error assessing code quality:", error);
      return { score: 0, suggestions: [], issues: [] };
    }
  }

  /**
   * 生成代码优化建议
   */
  async generateOptimizationSuggestions(
    code: string,
    performanceMetrics?: any
  ): Promise<string[]> {
    try {
      const prompt = this.buildOptimizationPrompt(code, performanceMetrics);

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "你是一个专业的代码优化专家。请分析代码并提供具体的优化建议。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 1000,
        temperature: 0.3,
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) return [];

      // 解析建议列表
      const suggestions = response
        .split("\n")
        .filter(
          (line) => line.trim().startsWith("-") || line.trim().match(/^\d+\./)
        )
        .map((line) => line.replace(/^[-\d.]\s*/, "").trim())
        .filter((suggestion) => suggestion.length > 0);

      return suggestions;
    } catch (error) {
      console.error("Error generating optimization suggestions:", error);
      return [];
    }
  }

  /**
   * 解释代码逻辑
   */
  async explainCode(code: string, context?: string): Promise<string> {
    try {
      const prompt = `请解释以下代码的功能和逻辑：

${context ? `上下文信息：${context}\n` : ""}

代码：
\`\`\`
${code}
\`\`\`

请用中文详细解释这段代码的作用、主要逻辑和关键点。`;

      const completion = await this.openai.chat.completions.create({
        model: "gpt-3.5-turbo",
        messages: [
          {
            role: "system",
            content:
              "你是一个专业的代码解释助手。请用清晰易懂的中文解释代码的功能和逻辑。",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 1000,
        temperature: 0.3,
      });

      return completion.choices[0]?.message?.content || "无法解释代码";
    } catch (error) {
      console.error("Error explaining code:", error);
      return "代码解释失败";
    }
  }

  /**
   * 构建文档生成提示
   */
  private buildDocumentationPrompt(
    element: BaseCodeElement,
    context?: string
  ): string {
    return `请为以下${element.type}生成专业的中文文档：

名称: ${element.name}
类型: ${element.type}
文件路径: ${element.filePath}
${context ? `上下文: ${context}` : ""}

代码:
\`\`\`
${element.source}
\`\`\`

请生成包含以下内容的文档：
1. 功能描述
2. 参数说明（如适用）
3. 返回值说明（如适用）
4. 使用示例（如适用）
5. 注意事项`;
  }

  /**
   * 构建安全分析提示
   */
  private buildSecurityAnalysisPrompt(code: string, filePath: string): string {
    return `请分析以下代码的安全风险，并以JSON格式返回结果：

文件路径: ${filePath}

代码:
\`\`\`
${code}
\`\`\`

请返回JSON格式的分析结果，格式如下：
{
  "risks": [
    {
      "type": "安全风险类型",
      "severity": "严重程度(CRITICAL/HIGH/MEDIUM/LOW)",
      "message": "风险描述",
      "line": "行号",
      "suggestion": "修复建议"
    }
  ]
}`;
  }

  /**
   * 构建质量评估提示
   */
  private buildQualityAssessmentPrompt(code: string, metrics: any): string {
    return `请评估以下代码的质量并提供改进建议：

代码指标:
- 代码行数: ${metrics.linesOfCode}
- 圈复杂度: ${metrics.cyclomaticComplexity}
- 可维护性指数: ${metrics.maintainabilityIndex}

代码:
\`\`\`
${code}
\`\`\`

请返回JSON格式的评估结果，格式如下：
{
  "score": 质量分数(0-100),
  "suggestions": ["改进建议1", "改进建议2"],
  "issues": [
    {
      "type": "问题类型",
      "severity": "严重程度",
      "message": "问题描述",
      "suggestion": "解决建议"
    }
  ]
}`;
  }

  /**
   * 构建优化建议提示
   */
  private buildOptimizationPrompt(
    code: string,
    performanceMetrics?: any
  ): string {
    return `请分析以下代码并提供性能优化建议：

${performanceMetrics ? `性能指标: ${JSON.stringify(performanceMetrics)}` : ""}

代码:
\`\`\`
${code}
\`\`\`

请提供具体的优化建议，包括：
1. 性能优化点
2. 内存使用优化
3. 算法复杂度改进
4. 最佳实践建议`;
  }

  /**
   * 解析安全问题
   */
  private parseSecurityIssues(
    analysisResult: any,
    filePath: string
  ): CodeIssue[] {
    const issues: CodeIssue[] = [];

    if (analysisResult.risks && Array.isArray(analysisResult.risks)) {
      for (const risk of analysisResult.risks) {
        issues.push({
          id: Math.random().toString(36).substr(2, 9),
          type: IssueType.SECURITY,
          severity: this.parseSeverity(risk.severity),
          message: risk.message || "安全风险",
          filePath,
          startLine: parseInt(risk.line) || 0,
          endLine: parseInt(risk.line) || 0,
          suggestion: risk.suggestion,
        });
      }
    }

    return issues;
  }

  /**
   * 解析质量问题
   */
  private parseQualityIssues(issues: any[]): CodeIssue[] {
    return issues.map((issue) => ({
      id: Math.random().toString(36).substr(2, 9),
      type: this.parseIssueType(issue.type),
      severity: this.parseSeverity(issue.severity),
      message: issue.message || "代码质量问题",
      filePath: "",
      startLine: 0,
      endLine: 0,
      suggestion: issue.suggestion,
    }));
  }

  /**
   * 解析严重程度
   */
  private parseSeverity(severity: string): IssueSeverity {
    switch (severity?.toUpperCase()) {
      case "CRITICAL":
        return IssueSeverity.CRITICAL;
      case "HIGH":
        return IssueSeverity.HIGH;
      case "MEDIUM":
        return IssueSeverity.MEDIUM;
      case "LOW":
        return IssueSeverity.LOW;
      default:
        return IssueSeverity.INFO;
    }
  }

  /**
   * 解析问题类型
   */
  private parseIssueType(type: string): IssueType {
    switch (type?.toUpperCase()) {
      case "SECURITY":
        return IssueType.SECURITY;
      case "PERFORMANCE":
        return IssueType.PERFORMANCE;
      case "MAINTAINABILITY":
        return IssueType.MAINTAINABILITY;
      case "RELIABILITY":
        return IssueType.RELIABILITY;
      case "COMPLEXITY":
        return IssueType.COMPLEXITY;
      default:
        return IssueType.STYLE;
    }
  }
}

