import { Driver, Session } from "neo4j-driver";
import { createNeo4jDriver } from "../config/database";
import {
  BaseCodeElement,
  Relationship,
  CodeAnalysisResult,
  CodeElementType,
} from "../models/CodeElement";

export class Neo4jService {
  private driver: Driver;

  constructor() {
    this.driver = createNeo4jDriver();
  }

  /**
   * 保存代码分析结果到图数据库
   */
  async saveAnalysisResult(result: CodeAnalysisResult): Promise<void> {
    const session = this.driver.session();

    try {
      // 开始事务
      await session.executeWrite(async (tx) => {
        // 1. 创建文件节点
        await tx.run(
          `
          MERGE (f:File {path: $filePath})
          SET f.language = $language,
              f.updatedAt = datetime()
        `,
          {
            filePath: result.filePath,
            language: result.language,
          }
        );

        // 2. 保存代码元素
        for (const element of result.elements) {
          await this.saveCodeElement(tx, element);
        }

        // 3. 保存关系
        for (const relationship of result.relationships) {
          await this.saveRelationship(tx, relationship);
        }

        // 4. 保存代码指标
        await tx.run(
          `
          MATCH (f:File {path: $filePath})
          SET f.linesOfCode = $linesOfCode,
              f.cyclomaticComplexity = $cyclomaticComplexity,
              f.maintainabilityIndex = $maintainabilityIndex,
              f.technicalDebt = $technicalDebt
        `,
          {
            filePath: result.filePath,
            linesOfCode: result.metrics.linesOfCode,
            cyclomaticComplexity: result.metrics.cyclomaticComplexity,
            maintainabilityIndex: result.metrics.maintainabilityIndex,
            technicalDebt: result.metrics.technicalDebt,
          }
        );

        // 5. 保存代码问题
        for (const issue of result.issues) {
          await tx.run(
            `
            CREATE (i:Issue {
              id: $id,
              type: $type,
              severity: $severity,
              message: $message,
              filePath: $filePath,
              startLine: $startLine,
              endLine: $endLine,
              rule: $rule,
              suggestion: $suggestion,
              createdAt: datetime()
            })
            WITH i
            MATCH (f:File {path: $filePath})
            CREATE (f)-[:HAS_ISSUE]->(i)
          `,
            {
              id: issue.id,
              type: issue.type,
              severity: issue.severity,
              message: issue.message,
              filePath: issue.filePath,
              startLine: issue.startLine,
              endLine: issue.endLine,
              rule: issue.rule || null,
              suggestion: issue.suggestion || null,
            }
          );
        }
      });
    } catch (error) {
      console.error("Error saving analysis result:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * 保存代码元素
   */
  private async saveCodeElement(
    tx: any,
    element: BaseCodeElement
  ): Promise<void> {
    const nodeLabel = this.getNodeLabel(element.type);

    await tx.run(
      `
      CREATE (e:${nodeLabel} {
        id: $id,
        name: $name,
        type: $type,
        filePath: $filePath,
        startLine: $startLine,
        endLine: $endLine,
        startColumn: $startColumn,
        endColumn: $endColumn,
        source: $source,
        documentation: $documentation,
        complexity: $complexity,
        createdAt: datetime(),
        updatedAt: datetime()
      })
      WITH e
      MATCH (f:File {path: $filePath})
      CREATE (f)-[:CONTAINS]->(e)
    `,
      {
        id: element.id,
        name: element.name,
        type: element.type,
        filePath: element.filePath,
        startLine: element.startLine,
        endLine: element.endLine,
        startColumn: element.startColumn,
        endColumn: element.endColumn,
        source: element.source,
        documentation: element.documentation || null,
        complexity: element.complexity || null,
      }
    );
  }

  /**
   * 保存关系
   */
  private async saveRelationship(
    tx: any,
    relationship: Relationship
  ): Promise<void> {
    await tx.run(
      `
      MATCH (source {id: $sourceId})
      MATCH (target {id: $targetId})
      CREATE (source)-[r:${relationship.type} {
        id: $id,
        properties: $properties,
        createdAt: datetime()
      }]->(target)
    `,
      {
        id: relationship.id,
        sourceId: relationship.source,
        targetId: relationship.target,
        properties: relationship.properties || {},
      }
    );
  }

  /**
   * 获取节点标签
   */
  private getNodeLabel(type: CodeElementType): string {
    const labelMap: Record<CodeElementType, string> = {
      [CodeElementType.FILE]: "File",
      [CodeElementType.CLASS]: "Class",
      [CodeElementType.INTERFACE]: "Interface",
      [CodeElementType.FUNCTION]: "Function",
      [CodeElementType.METHOD]: "Method",
      [CodeElementType.VARIABLE]: "Variable",
      [CodeElementType.PROPERTY]: "Property",
      [CodeElementType.IMPORT]: "Import",
      [CodeElementType.EXPORT]: "Export",
      [CodeElementType.COMMENT]: "Comment",
    };
    return labelMap[type] || "CodeElement";
  }

  /**
   * 查询代码元素
   */
  async getCodeElements(
    filePath?: string,
    type?: CodeElementType
  ): Promise<BaseCodeElement[]> {
    const session = this.driver.session();

    try {
      let query = "MATCH (e:CodeElement)";
      const params: any = {};

      if (filePath) {
        query += " WHERE e.filePath = $filePath";
        params.filePath = filePath;
      }

      if (type) {
        query += filePath ? " AND e.type = $type" : " WHERE e.type = $type";
        params.type = type;
      }

      query += " RETURN e ORDER BY e.startLine";

      const result = await session.run(query, params);

      return result.records.map((record) => {
        const node = record.get("e");
        return {
          id: node.properties.id,
          name: node.properties.name,
          type: node.properties.type,
          filePath: node.properties.filePath,
          startLine: node.properties.startLine.toNumber(),
          endLine: node.properties.endLine.toNumber(),
          startColumn: node.properties.startColumn.toNumber(),
          endColumn: node.properties.endColumn.toNumber(),
          source: node.properties.source,
          documentation: node.properties.documentation,
          complexity: node.properties.complexity?.toNumber(),
          createdAt: new Date(node.properties.createdAt),
          updatedAt: new Date(node.properties.updatedAt),
        };
      });
    } catch (error) {
      console.error("Error querying code elements:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * 查询函数调用关系
   */
  async getFunctionCallGraph(functionName?: string): Promise<any> {
    const session = this.driver.session();

    try {
      let query = `
        MATCH (caller:Function)-[r:CALLS]->(callee:Function)
      `;
      const params: any = {};

      if (functionName) {
        query +=
          " WHERE caller.name = $functionName OR callee.name = $functionName";
        params.functionName = functionName;
      }

      query += `
        RETURN caller.name as callerName, 
               callee.name as calleeName,
               caller.filePath as callerFile,
               callee.filePath as calleeFile
      `;

      const result = await session.run(query, params);

      return result.records.map((record) => ({
        caller: record.get("callerName"),
        callee: record.get("calleeName"),
        callerFile: record.get("callerFile"),
        calleeFile: record.get("calleeFile"),
      }));
    } catch (error) {
      console.error("Error querying function call graph:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * 查询类继承关系
   */
  async getClassHierarchy(): Promise<any> {
    const session = this.driver.session();

    try {
      const result = await session.run(`
        MATCH (child:Class)-[r:EXTENDS]->(parent:Class)
        RETURN child.name as childName,
               parent.name as parentName,
               child.filePath as childFile,
               parent.filePath as parentFile
      `);

      return result.records.map((record) => ({
        child: record.get("childName"),
        parent: record.get("parentName"),
        childFile: record.get("childFile"),
        parentFile: record.get("parentFile"),
      }));
    } catch (error) {
      console.error("Error querying class hierarchy:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * 查询依赖关系
   */
  async getDependencies(filePath?: string): Promise<any> {
    const session = this.driver.session();

    try {
      let query = `
        MATCH (file:File)-[r:DEPENDS_ON]->(dependency:File)
      `;
      const params: any = {};

      if (filePath) {
        query += " WHERE file.path = $filePath";
        params.filePath = filePath;
      }

      query += `
        RETURN file.path as filePath,
               dependency.path as dependencyPath,
               r.type as dependencyType
      `;

      const result = await session.run(query, params);

      return result.records.map((record) => ({
        file: record.get("filePath"),
        dependency: record.get("dependencyPath"),
        type: record.get("dependencyType"),
      }));
    } catch (error) {
      console.error("Error querying dependencies:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * 获取代码统计信息
   */
  async getCodeStatistics(): Promise<any> {
    const session = this.driver.session();

    try {
      const result = await session.run(`
        MATCH (f:File)
        OPTIONAL MATCH (f)-[:CONTAINS]->(fn:Function)
        OPTIONAL MATCH (f)-[:CONTAINS]->(c:Class)
        OPTIONAL MATCH (f)-[:HAS_ISSUE]->(i:Issue)
        RETURN 
          count(DISTINCT f) as totalFiles,
          count(DISTINCT fn) as totalFunctions,
          count(DISTINCT c) as totalClasses,
          count(DISTINCT i) as totalIssues,
          avg(f.linesOfCode) as avgLinesOfCode,
          avg(f.cyclomaticComplexity) as avgComplexity
      `);

      const record = result.records[0];
      return {
        totalFiles: record.get("totalFiles").toNumber(),
        totalFunctions: record.get("totalFunctions").toNumber(),
        totalClasses: record.get("totalClasses").toNumber(),
        totalIssues: record.get("totalIssues").toNumber(),
        avgLinesOfCode: record.get("avgLinesOfCode"),
        avgComplexity: record.get("avgComplexity"),
      };
    } catch (error) {
      console.error("Error getting code statistics:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * 清理指定文件的数据
   */
  async cleanFileData(filePath: string): Promise<void> {
    const session = this.driver.session();

    try {
      await session.executeWrite(async (tx) => {
        // 删除文件相关的所有节点和关系
        await tx.run(
          `
          MATCH (f:File {path: $filePath})
          OPTIONAL MATCH (f)-[:CONTAINS]->(e)
          OPTIONAL MATCH (f)-[:HAS_ISSUE]->(i:Issue)
          DETACH DELETE f, e, i
        `,
          { filePath }
        );
      });
    } catch (error) {
      console.error("Error cleaning file data:", error);
      throw error;
    } finally {
      await session.close();
    }
  }

  /**
   * 关闭数据库连接
   */
  async close(): Promise<void> {
    await this.driver.close();
  }
}

