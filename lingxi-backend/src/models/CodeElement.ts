// 代码元素的基础接口定义
export interface BaseCodeElement {
  id: string;
  name: string;
  type: CodeElementType;
  filePath: string;
  startLine: number;
  endLine: number;
  startColumn: number;
  endColumn: number;
  source: string;
  documentation?: string;
  complexity?: number;
  createdAt: Date;
  updatedAt: Date;
}

// 代码元素类型枚举
export enum CodeElementType {
  FILE = "FILE",
  CLASS = "CLASS",
  INTERFACE = "INTERFACE",
  FUNCTION = "FUNCTION",
  METHOD = "METHOD",
  VARIABLE = "VARIABLE",
  PROPERTY = "PROPERTY",
  IMPORT = "IMPORT",
  EXPORT = "EXPORT",
  COMMENT = "COMMENT",
}

// 文件节点
export interface FileNode extends BaseCodeElement {
  type: CodeElementType.FILE;
  extension: string;
  size: number;
  encoding: string;
  language: string;
  imports: ImportNode[];
  exports: ExportNode[];
}

// 类节点
export interface ClassNode extends BaseCodeElement {
  type: CodeElementType.CLASS;
  isAbstract: boolean;
  isExported: boolean;
  superClass?: string;
  interfaces: string[];
  methods: MethodNode[];
  properties: PropertyNode[];
  constructors: MethodNode[];
}

// 接口节点
export interface InterfaceNode extends BaseCodeElement {
  type: CodeElementType.INTERFACE;
  isExported: boolean;
  extends: string[];
  methods: MethodSignature[];
  properties: PropertySignature[];
}

// 函数节点
export interface FunctionNode extends BaseCodeElement {
  type: CodeElementType.FUNCTION;
  isAsync: boolean;
  isExported: boolean;
  parameters: Parameter[];
  returnType?: string;
  isArrowFunction: boolean;
  isGenerator: boolean;
}

// 方法节点
export interface MethodNode extends BaseCodeElement {
  type: CodeElementType.METHOD;
  isAsync: boolean;
  isStatic: boolean;
  isPrivate: boolean;
  isProtected: boolean;
  isPublic: boolean;
  parameters: Parameter[];
  returnType?: string;
  isConstructor: boolean;
  isGetter: boolean;
  isSetter: boolean;
}

// 变量节点
export interface VariableNode extends BaseCodeElement {
  type: CodeElementType.VARIABLE;
  isConst: boolean;
  isLet: boolean;
  isVar: boolean;
  isExported: boolean;
  valueType?: string;
  initialValue?: string;
}

// 属性节点
export interface PropertyNode extends BaseCodeElement {
  type: CodeElementType.PROPERTY;
  isStatic: boolean;
  isPrivate: boolean;
  isProtected: boolean;
  isPublic: boolean;
  isReadonly: boolean;
  propertyType?: string;
  defaultValue?: string;
}

// 导入节点
export interface ImportNode extends BaseCodeElement {
  type: CodeElementType.IMPORT;
  source: string;
  importedNames: string[];
  isDefaultImport: boolean;
  isNamespaceImport: boolean;
  alias?: string;
}

// 导出节点
export interface ExportNode extends BaseCodeElement {
  type: CodeElementType.EXPORT;
  exportedNames: string[];
  isDefaultExport: boolean;
  isNamedExport: boolean;
  source?: string;
}

// 关系类型
export enum RelationshipType {
  CONTAINS = "CONTAINS",
  CALLS = "CALLS",
  EXTENDS = "EXTENDS",
  IMPLEMENTS = "IMPLEMENTS",
  IMPORTS = "IMPORTS",
  EXPORTS = "EXPORTS",
  REFERENCES = "REFERENCES",
  DEPENDS_ON = "DEPENDS_ON",
  OVERRIDES = "OVERRIDES",
  INSTANTIATES = "INSTANTIATES",
}

// 关系接口
export interface Relationship {
  id: string;
  type: RelationshipType;
  source: string; // 源节点ID
  target: string; // 目标节点ID
  properties?: Record<string, any>;
  createdAt: Date;
}

// 参数接口
export interface Parameter {
  name: string;
  type?: string;
  isOptional: boolean;
  defaultValue?: string;
  isRest: boolean;
}

// 方法签名
export interface MethodSignature {
  name: string;
  parameters: Parameter[];
  returnType?: string;
  isOptional: boolean;
}

// 属性签名
export interface PropertySignature {
  name: string;
  type?: string;
  isOptional: boolean;
  isReadonly: boolean;
}

// 代码分析结果
export interface CodeAnalysisResult {
  filePath: string;
  language: string;
  elements: BaseCodeElement[];
  relationships: Relationship[];
  metrics: CodeMetrics;
  issues: CodeIssue[];
}

// 代码指标
export interface CodeMetrics {
  linesOfCode: number;
  cyclomaticComplexity: number;
  maintainabilityIndex: number;
  technicalDebt: number;
  duplicateLines: number;
  testCoverage?: number;
}

// 代码问题
export interface CodeIssue {
  id: string;
  type: IssueType;
  severity: IssueSeverity;
  message: string;
  filePath: string;
  startLine: number;
  endLine: number;
  rule?: string;
  suggestion?: string;
}

// 问题类型
export enum IssueType {
  SECURITY = "SECURITY",
  PERFORMANCE = "PERFORMANCE",
  MAINTAINABILITY = "MAINTAINABILITY",
  RELIABILITY = "RELIABILITY",
  STYLE = "STYLE",
  COMPLEXITY = "COMPLEXITY",
}

// 问题严重性
export enum IssueSeverity {
  CRITICAL = "CRITICAL",
  HIGH = "HIGH",
  MEDIUM = "MEDIUM",
  LOW = "LOW",
  INFO = "INFO",
}

