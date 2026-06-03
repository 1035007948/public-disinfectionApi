# 留痕完整性校验 API

机构消毒计划执行与留痕复核系统 - 领域规则 API

## 项目简介

本项目是面向"机构消毒计划执行与留痕复核"的领域规则 API，重点是后端校验留痕完整性、频次和物料批次。系统服务于后勤主管、保洁组长、质控专员，帮助完成排布消毒计划、核对留痕完整性、触发整改复核，解决留痕缺项、区域重复遗漏等真实运营问题。

### 核心功能

- **消毒区域管理**: 区域等级划分、消毒频次配置、责任人分配
- **执行计划管理**: 计划排布、批量导入、状态流转
- **消毒物料管理**: 物料批次追踪、过期预警、消耗统计
- **留痕记录管理**: 执行记录、完整性校验、异常标记
- **复核任务管理**: 任务分配、复核流程、结果记录
- **整改闭环管理**: 整改项跟踪、闭环时长计算
- **领域计算**: 计划完成率、留痕完整率、整改闭环时长评分

### 业务规则

1. **消毒计划覆盖规则**: 消毒计划需覆盖区域等级和频次，连续遗漏会提升整改等级
2. **留痕完整性规则**: 留痕记录必须包含执行人、时间、物料批次和复核结果
3. **物料批次规则**: 物料批次过期时不能绑定到执行记录，并生成更换提醒
4. **整改闭环规则**: 整改闭环时长按发现时间到复核通过时间计算

## 技术栈

- **运行时**: Node.js 18+
- **Web框架**: Fastify 4.x
- **语言**: TypeScript 5.x
- **数据库**: PostgreSQL 15+
- **ORM**: 原生 pg 驱动

## 快速开始

### 1. 环境准备

确保已安装:
- Node.js 18+
- npm 或 yarn

### 2. 安装依赖

```bash
npm install
```

或使用本地 PostgreSQL，创建数据库:

```sql
CREATE DATABASE disinfection_trace;
```

### 4. 配置环境变量

复制环境变量示例文件:

```bash
cp .env.example .env
```

根据需要修改 `.env` 文件中的配置。

### 5. 初始化数据库

```bash
npm run db:init
```

### 6. 导入种子数据

```bash
npm run seed
```

### 7. 启动服务

开发模式（热重载）:

```bash
npm run dev
```

生产模式:

```bash
npm run build
npm start
```

服务启动后访问:
- API 服务: http://localhost:3000
- API 文档: http://localhost:3000/docs
- 健康检查: http://localhost:3000/health

## 常用命令

| 命令 | 说明 |
|------|------|
| `npm run dev` | 开发模式启动（热重载） |
| `npm run build` | 编译 TypeScript |
| `npm start` | 生产模式启动 |
| `npm run db:init` | 初始化数据库表结构 |
| `npm run db:reset` | 清空数据库所有表 |
| `npm run seed` | 导入种子数据 |
| `npm run seed:reset` | 重置数据库并重新导入种子数据 |
| `npm test` | 运行测试 |
| `npm run test:watch` | 监听模式运行测试 |
| `npm run test:coverage` | 运行测试并生成覆盖率报告 |
| `npm run lint` | 代码检查 |
| `npm run lint:fix` | 自动修复代码问题 |

## API 接口

### 消毒区域 `/api/areas`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/areas` | 获取区域列表 |
| GET | `/api/areas/:id` | 获取区域详情 |
| POST | `/api/areas` | 创建区域 |
| PUT | `/api/areas/:id` | 更新区域 |
| PATCH | `/api/areas/:id/status` | 更新区域状态 |

### 执行计划 `/api/plans`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/plans` | 获取计划列表 |
| GET | `/api/plans/:id` | 获取计划详情 |
| POST | `/api/plans` | 创建计划 |
| POST | `/api/plans/batch-import` | 批量导入计划 |
| PUT | `/api/plans/:id` | 更新计划 |
| PATCH | `/api/plans/:id/review` | 复核计划 |

### 消毒物料 `/api/materials`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/materials` | 获取物料列表（支持筛选） |
| GET | `/api/materials/:id` | 获取物料详情 |
| POST | `/api/materials` | 创建物料 |
| PUT | `/api/materials/:id` | 更新物料 |
| GET | `/api/materials/expiring` | 获取即将过期物料 |

### 留痕记录 `/api/trace-records`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/trace-records` | 获取记录列表 |
| GET | `/api/trace-records/:id` | 获取记录详情 |
| POST | `/api/trace-records` | 创建记录 |
| PUT | `/api/trace-records/:id` | 更新记录 |
| GET | `/api/trace-records/anomalies` | 异常聚合查询 |

### 复核任务 `/api/review-tasks`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/review-tasks` | 获取任务列表 |
| GET | `/api/review-tasks/:id` | 获取任务详情 |
| POST | `/api/review-tasks` | 创建任务 |
| PUT | `/api/review-tasks/:id` | 更新任务 |
| GET | `/api/review-tasks/history` | 历史记录查询 |

### 异常照片备注 `/api/anomaly-photos`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/anomaly-photos` | 获取列表 |
| POST | `/api/anomaly-photos` | 创建记录 |
| PATCH | `/api/anomaly-photos/:id/conclusion` | 处理结论 |

### 整改项 `/api/rectification-items`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/rectification-items` | 获取列表 |
| POST | `/api/rectification-items` | 创建整改项 |
| PATCH | `/api/rectification-items/:id/status` | 更新状态 |

### 规则配置 `/api/rules`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/rules` | 获取规则列表 |
| POST | `/api/rules` | 创建规则 |
| PATCH | `/api/rules/:id/toggle` | 启停规则 |

### 领域计算 `/api/calculate`

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/calculate/completion-rate` | 计划完成率计算 |
| POST | `/api/calculate/integrity-rate` | 留痕完整率计算 |
| POST | `/api/calculate/rectification-duration` | 整改闭环时长计算 |
| POST | `/api/calculate/material-consumption` | 物料消耗统计 |

### 统计汇总 `/api/statistics`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/statistics/overview` | 总览统计 |
| GET | `/api/statistics/area-summary` | 区域统计汇总 |
| GET | `/api/statistics/material-summary` | 物料统计汇总 |

### 导出 `/api/export`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/export/csv` | 导出 CSV |
| GET | `/api/export/json` | 导出 JSON |

### 审计 `/api/audit`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/api/audit/logs` | 审计日志查询 |

### Seed 重置 `/api/seed`

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/api/seed/reset` | 重置种子数据 |

## 测试

运行测试:

```bash
npm test
```

运行测试并查看覆盖率:

```bash
npm run test:coverage
```

## 开发指南

### 代码规范

项目使用 ESLint 进行代码检查:

```bash
npm run lint
npm run lint:fix
```

### 数据库重置

如需重置数据库并重新导入种子数据:

```bash
npm run seed:reset
```
