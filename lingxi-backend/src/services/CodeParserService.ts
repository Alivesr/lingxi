import { parse } from "@babel/parser";
import traverse from "@babel/traverse";
import * as t from "@babel/types";
import * as fs from "fs";
import * as path from "path";
import {
  CodeAnalysisResult,
  BaseCodeElement,
  CodeElementType,
  FunctionNode,
  ClassNode,
  VariableNode,
  ImportNode,
  ExportNode,
  Relationship,
  RelationshipType,
  CodeMetrics,
  CodeIssue,
  IssueType,
  IssueSeverity,
} from "../models/CodeElement";

export class CodeParserService {
  private generateId(): string {
    return Math.random().toString(36).substr(2, 9);
  }

  /**
   * 解析单个文件
   */
  async parseFile(filePath: string): Promise<CodeAnalysisResult> {
    try {
      const content = fs.readFileSync(filePath, "utf-8");
      const language = this.detectLanguage(filePath);

      if (language === "javascript" || language === "typescript") {
        return this.parseJavaScriptFile(filePath, content, language);
      }

      // 其他语言的解析可以在这里扩展
      throw new Error(`Unsupported language: ${language}`);
    } catch (error) {
      console.error(`Error parsing file ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * 检测文件语言
   */
  private detectLanguage(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    const langMap: Record<string, string> = {
      ".js": "javascript",
      ".jsx": "javascript",
      ".ts": "typescript",
      ".tsx": "typescript",
      ".vue": "vue",
      ".java": "java",
      ".py": "python",
      ".cpp": "cpp",
      ".c": "c",
      ".h": "c",
      ".cs": "csharp",
      ".go": "go",
      ".php": "php",
      ".rb": "ruby",
      ".swift": "swift",
      ".kt": "kotlin",
    };
    return langMap[ext] || "unknown";
  }

  /**
   * 解析 JavaScript/TypeScript 文件
   */
  private parseJavaScriptFile(
    filePath: string,
    content: string,
    language: string
  ): CodeAnalysisResult {
    const elements: BaseCodeElement[] = [];
    const relationships: Relationship[] = [];
    const issues: CodeIssue[] = [];

    try {
      // 解析 AST
      const ast = parse(content, {
        sourceType: "module",
        plugins: [
          "typescript",
          "jsx",
          "decorators-legacy",
          "classProperties",
          "asyncGenerators",
          "functionBind",
          "exportDefaultFrom",
          "exportNamespaceFrom",
          "dynamicImport",
          "nullishCoalescingOperator",
          "optionalChaining",
        ],
      });

      // 遍历 AST 节点
      traverse(ast, {
        // 函数声明
        FunctionDeclaration: (path) => {
          const node = path.node;
          const functionElement: FunctionNode = {
            id: this.generateId(),
            name: node.id?.name || "anonymous",
            type: CodeElementType.FUNCTION,
            filePath,
            startLine: node.loc?.start.line || 0,
            endLine: node.loc?.end.line || 0,
            startColumn: node.loc?.start.column || 0,
            endColumn: node.loc?.end.column || 0,
            source: content.slice(node.start || 0, node.end || 0),
            createdAt: new Date(),
            updatedAt: new Date(),
            isAsync: node.async,
            isExported: this.isExported(path),
            parameters: node.params.map((param) => this.parseParameter(param)),
            returnType: this.getReturnType(node),
            isArrowFunction: false,
            isGenerator: node.generator,
          };
          elements.push(functionElement);
        },

        // 箭头函数
        ArrowFunctionExpression: (path) => {
          const node = path.node;
          const parent = path.parent;
          let name = "anonymous";

          if (t.isVariableDeclarator(parent) && t.isIdentifier(parent.id)) {
            name = parent.id.name;
          }

          const functionElement: FunctionNode = {
            id: this.generateId(),
            name,
            type: CodeElementType.FUNCTION,
            filePath,
            startLine: node.loc?.start.line || 0,
            endLine: node.loc?.end.line || 0,
            startColumn: node.loc?.start.column || 0,
            endColumn: node.loc?.end.column || 0,
            source: content.slice(node.start || 0, node.end || 0),
            createdAt: new Date(),
            updatedAt: new Date(),
            isAsync: node.async,
            isExported: false,
            parameters: node.params.map((param) => this.parseParameter(param)),
            returnType: undefined,
            isArrowFunction: true,
            isGenerator: node.generator,
          };
          elements.push(functionElement);
        },

        // 类声明
        ClassDeclaration: (path) => {
          const node = path.node;
          const classElement: ClassNode = {
            id: this.generateId(),
            name: node.id?.name || "anonymous",
            type: CodeElementType.CLASS,
            filePath,
            startLine: node.loc?.start.line || 0,
            endLine: node.loc?.end.line || 0,
            startColumn: node.loc?.start.column || 0,
            endColumn: node.loc?.end.column || 0,
            source: content.slice(node.start || 0, node.end || 0),
            createdAt: new Date(),
            updatedAt: new Date(),
            isAbstract: false,
            isExported: this.isExported(path),
            superClass: node.superClass
              ? this.getNodeName(node.superClass)
              : undefined,
            interfaces: [],
            methods: [],
            properties: [],
            constructors: [],
          };
          elements.push(classElement);
        },

        // 变量声明
        VariableDeclarator: (path) => {
          const node = path.node;
          if (t.isIdentifier(node.id)) {
            const parent = path.parent;
            const variableElement: VariableNode = {
              id: this.generateId(),
              name: node.id.name,
              type: CodeElementType.VARIABLE,
              filePath,
              startLine: node.loc?.start.line || 0,
              endLine: node.loc?.end.line || 0,
              startColumn: node.loc?.start.column || 0,
              endColumn: node.loc?.end.column || 0,
              source: content.slice(node.start || 0, node.end || 0),
              createdAt: new Date(),
              updatedAt: new Date(),
              isConst:
                t.isVariableDeclaration(parent) && parent.kind === "const",
              isLet: t.isVariableDeclaration(parent) && parent.kind === "let",
              isVar: t.isVariableDeclaration(parent) && parent.kind === "var",
              isExported: this.isExported(path),
              valueType: this.getValueType(node.init),
              initialValue: node.init
                ? content.slice(node.init.start || 0, node.init.end || 0)
                : undefined,
            };
            elements.push(variableElement);
          }
        },

        // 导入声明
        ImportDeclaration: (path) => {
          const node = path.node;
          const importElement: ImportNode = {
            id: this.generateId(),
            name: `import from ${node.source.value}`,
            type: CodeElementType.IMPORT,
            filePath,
            startLine: node.loc?.start.line || 0,
            endLine: node.loc?.end.line || 0,
            startColumn: node.loc?.start.column || 0,
            endColumn: node.loc?.end.column || 0,
            source: content.slice(node.start || 0, node.end || 0),
            createdAt: new Date(),
            updatedAt: new Date(),
            importedNames: node.specifiers.map((spec) => {
              if (t.isImportDefaultSpecifier(spec)) return "default";
              if (t.isImportNamespaceSpecifier(spec)) return "*";
              return spec.imported.name;
            }),
            isDefaultImport: node.specifiers.some(t.isImportDefaultSpecifier),
            isNamespaceImport: node.specifiers.some(
              t.isImportNamespaceSpecifier
            ),
          };
          elements.push(importElement);
        },

        // 函数调用 - 用于建立调用关系
        CallExpression: (path) => {
          const node = path.node;
          const callerName = this.getNodeName(node.callee);
          if (callerName) {
            // 这里可以建立函数调用关系
            // 需要更复杂的逻辑来确定调用者和被调用者
          }
        },
      });

      // 计算代码指标
      const metrics = this.calculateMetrics(content, elements);

      // 检测代码问题
      const detectedIssues = this.detectIssues(content, elements);
      issues.push(...detectedIssues);

      return {
        filePath,
        language,
        elements,
        relationships,
        metrics,
        issues,
      };
    } catch (error) {
      console.error(`Error parsing JavaScript file ${filePath}:`, error);
      throw error;
    }
  }

  /**
   * 检查节点是否被导出
   */
  private isExported(path: any): boolean {
    const parent = path.parent;
    return (
      t.isExportNamedDeclaration(parent) || t.isExportDefaultDeclaration(parent)
    );
  }

  /**
   * 解析参数
   */
  private parseParameter(param: any): any {
    if (t.isIdentifier(param)) {
      return {
        name: param.name,
        type: undefined,
        isOptional: false,
        defaultValue: undefined,
        isRest: false,
      };
    }
    if (t.isRestElement(param)) {
      return {
        name: t.isIdentifier(param.argument) ? param.argument.name : "rest",
        type: undefined,
        isOptional: false,
        defaultValue: undefined,
        isRest: true,
      };
    }
    return {
      name: "unknown",
      type: undefined,
      isOptional: false,
      defaultValue: undefined,
      isRest: false,
    };
  }

  /**
   * 获取返回类型
   */
  private getReturnType(node: any): string | undefined {
    if (node.returnType && t.isTSTypeAnnotation(node.returnType)) {
      return "typescript_type";
    }
    return undefined;
  }

  /**
   * 获取节点名称
   */
  private getNodeName(node: any): string | undefined {
    if (t.isIdentifier(node)) return node.name;
    if (t.isMemberExpression(node)) {
      const object = this.getNodeName(node.object);
      const property = this.getNodeName(node.property);
      return object && property ? `${object}.${property}` : undefined;
    }
    return undefined;
  }

  /**
   * 获取值类型
   */
  private getValueType(node: any): string | undefined {
    if (!node) return undefined;
    if (t.isStringLiteral(node)) return "string";
    if (t.isNumericLiteral(node)) return "number";
    if (t.isBooleanLiteral(node)) return "boolean";
    if (t.isArrayExpression(node)) return "array";
    if (t.isObjectExpression(node)) return "object";
    if (t.isFunctionExpression(node) || t.isArrowFunctionExpression(node))
      return "function";
    return "unknown";
  }

  /**
   * 计算代码指标
   */
  private calculateMetrics(
    content: string,
    elements: BaseCodeElement[]
  ): CodeMetrics {
    const lines = content.split("\n");
    const linesOfCode = lines.filter(
      (line) => line.trim() && !line.trim().startsWith("//")
    ).length;

    return {
      linesOfCode,
      cyclomaticComplexity: this.calculateCyclomaticComplexity(content),
      maintainabilityIndex: this.calculateMaintainabilityIndex(
        linesOfCode,
        elements.length
      ),
      technicalDebt: 0,
      duplicateLines: 0,
    };
  }

  /**
   * 计算圈复杂度
   */
  private calculateCyclomaticComplexity(content: string): number {
    // 简化的圈复杂度计算
    const complexityKeywords = [
      "if",
      "else",
      "while",
      "for",
      "switch",
      "case",
      "catch",
      "&&",
      "||",
      "?",
    ];
    let complexity = 1; // 基础复杂度

    complexityKeywords.forEach((keyword) => {
      const regex = new RegExp(`\\b${keyword}\\b`, "g");
      const matches = content.match(regex);
      if (matches) {
        complexity += matches.length;
      }
    });

    return complexity;
  }

  /**
   * 计算可维护性指数
   */
  private calculateMaintainabilityIndex(
    linesOfCode: number,
    elementCount: number
  ): number {
    // 简化的可维护性指数计算
    const baseScore = 100;
    const locPenalty = linesOfCode * 0.01;
    const complexityPenalty = elementCount * 0.1;

    return Math.max(0, baseScore - locPenalty - complexityPenalty);
  }

  /**
   * 检测代码问题
   */
  private detectIssues(
    content: string,
    elements: BaseCodeElement[]
  ): CodeIssue[] {
    const issues: CodeIssue[] = [];

    // 检测安全问题
    if (content.includes("eval(")) {
      issues.push({
        id: this.generateId(),
        type: IssueType.SECURITY,
        severity: IssueSeverity.HIGH,
        message: "使用 eval() 函数存在安全风险",
        filePath: elements[0]?.filePath || "",
        startLine: 0,
        endLine: 0,
        rule: "no-eval",
        suggestion: "避免使用 eval()，考虑使用更安全的替代方案",
      });
    }

    // 检测性能问题
    if (content.includes("console.log")) {
      issues.push({
        id: this.generateId(),
        type: IssueType.PERFORMANCE,
        severity: IssueSeverity.LOW,
        message: "生产代码中包含 console.log",
        filePath: elements[0]?.filePath || "",
        startLine: 0,
        endLine: 0,
        rule: "no-console",
        suggestion: "移除或使用适当的日志库替换 console.log",
      });
    }

    return issues;
  }

  /**
   * 解析整个项目目录
   */
  async parseProject(projectPath: string): Promise<CodeAnalysisResult[]> {
    const results: CodeAnalysisResult[] = [];
    const supportedExtensions = [".js", ".jsx", ".ts", ".tsx", ".vue"];

    const walkDir = (dir: string) => {
      const files = fs.readdirSync(dir);

      for (const file of files) {
        const fullPath = path.join(dir, file);
        const stat = fs.statSync(fullPath);

        if (
          stat.isDirectory() &&
          !file.startsWith(".") &&
          file !== "node_modules"
        ) {
          walkDir(fullPath);
        } else if (
          stat.isFile() &&
          supportedExtensions.includes(path.extname(file))
        ) {
          try {
            const result = this.parseFile(fullPath);
            results.push(result);
          } catch (error) {
            console.error(`Failed to parse ${fullPath}:`, error);
          }
        }
      }
    };

    walkDir(projectPath);
    return results;
  }
}

