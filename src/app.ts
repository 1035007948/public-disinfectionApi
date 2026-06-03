import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { pool, initializeDatabase } from './db';
import { registerRoutes } from './routes';
import config from './config';

const fastify = Fastify({
  logger: {
    level: config.app.nodeEnv === 'development' ? 'debug' : 'info',
    transport: config.app.nodeEnv === 'development' 
      ? { target: 'pino-pretty', options: { colorize: true } }
      : undefined,
  },
});

async function start(): Promise<void> {
  try {
    await fastify.register(helmet, { global: true });
    
    await fastify.register(cors, {
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    });

    await fastify.register(swagger, {
      openapi: {
        openapi: '3.0.0',
        info: {
          title: '留痕完整性校验 API',
          description: '机构消毒计划执行与留痕复核系统 - 领域规则 API',
          version: '1.0.0',
        },
        servers: [
          { url: `http://localhost:${config.app.port}`, description: '开发服务器' },
        ],
        tags: [
          { name: '消毒区域', description: '消毒区域管理相关接口' },
          { name: '执行计划', description: '执行计划管理相关接口' },
          { name: '消毒物料', description: '消毒物料管理相关接口' },
          { name: '留痕记录', description: '留痕记录管理相关接口' },
          { name: '复核任务', description: '复核任务管理相关接口' },
          { name: '异常照片备注', description: '异常照片备注管理相关接口' },
          { name: '整改项', description: '整改项管理相关接口' },
          { name: '规则配置', description: '规则配置相关接口' },
          { name: '领域计算', description: '领域专属计算接口' },
          { name: '统计汇总', description: '指标汇总接口' },
        ],
      },
    });

    await fastify.register(swaggerUi, {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: true,
      },
      staticCSP: true,
    });

    await registerRoutes(fastify);

    fastify.get('/health', async () => ({
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    }));

    fastify.get('/', async () => ({
      name: '留痕完整性校验 API',
      version: '1.0.0',
      description: '机构消毒计划执行与留痕复核系统',
      docs: '/docs',
      health: '/health',
    }));

    fastify.addHook('onClose', async () => {
      await pool.end();
    });

    await initializeDatabase();

    await fastify.listen({ port: config.app.port, host: config.app.host });
    
    console.log(`
╔════════════════════════════════════════════════════════════╗
║           留痕完整性校验 API 启动成功                        ║
╠════════════════════════════════════════════════════════════╣
║  服务地址: http://localhost:${config.app.port}                       ║
║  API文档:  http://localhost:${config.app.port}/docs                  ║
║  健康检查: http://localhost:${config.app.port}/health                ║
╚════════════════════════════════════════════════════════════╝
    `);
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

start();
