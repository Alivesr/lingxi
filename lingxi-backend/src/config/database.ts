import neo4j from "neo4j-driver";
import Redis from "ioredis";

// Neo4j 连接配置
export const createNeo4jDriver = () => {
  const uri = process.env.NEO4J_URI || "bolt://localhost:7687";
  const username = process.env.NEO4J_USERNAME || "neo4j";
  const password = process.env.NEO4J_PASSWORD || "password";

  return neo4j.driver(uri, neo4j.auth.basic(username, password));
};

// Redis 连接配置
export const createRedisClient = () => {
  return new Redis({
    host: process.env.REDIS_HOST || "localhost",
    port: parseInt(process.env.REDIS_PORT || "6379"),
    password: process.env.REDIS_PASSWORD || undefined,
    maxRetriesPerRequest: 3,
  });
};

// 数据库初始化
export const initializeDatabase = async () => {
  const driver = createNeo4jDriver();

  try {
    // 测试 Neo4j 连接
    const session = driver.session();
    await session.run("RETURN 1");
    await session.close();
    console.log("✅ Neo4j connection established");

    // 创建索引和约束
    const writeSession = driver.session();
    await writeSession.run(`
      CREATE CONSTRAINT unique_file_path IF NOT EXISTS 
      FOR (f:File) REQUIRE f.path IS UNIQUE
    `);
    await writeSession.run(`
      CREATE CONSTRAINT unique_function_signature IF NOT EXISTS 
      FOR (fn:Function) REQUIRE (fn.name, fn.file_path) IS UNIQUE
    `);
    await writeSession.run(`
      CREATE CONSTRAINT unique_class_name IF NOT EXISTS 
      FOR (c:Class) REQUIRE (c.name, c.file_path) IS UNIQUE
    `);
    await writeSession.close();

    console.log("✅ Neo4j indexes and constraints created");
  } catch (error) {
    console.error("❌ Neo4j connection failed:", error);
  }

  // 测试 Redis 连接
  const redis = createRedisClient();
  try {
    await redis.ping();
    console.log("✅ Redis connection established");
  } catch (error) {
    console.error("❌ Redis connection failed:", error);
  }

  return { driver, redis };
};

