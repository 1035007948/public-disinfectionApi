#!/bin/bash

echo "=========================================="
echo "留痕完整性校验 API - 数据库初始化脚本"
echo "=========================================="

echo ""
echo "检查 Docker 是否运行..."
if ! docker info > /dev/null 2>&1; then
    echo "错误: Docker 未运行，请先启动 Docker"
    exit 1
fi

echo "Docker 运行正常"

echo ""
echo "启动 PostgreSQL 容器..."
docker-compose up -d

echo ""
echo "等待数据库启动..."
sleep 5

echo ""
echo "检查数据库连接..."
until docker exec disinfection-trace-db pg_isready -U postgres; do
    echo "等待数据库就绪..."
    sleep 2
done

echo ""
echo "数据库已就绪"

echo ""
echo "安装依赖..."
npm install

echo ""
echo "初始化数据库表结构..."
npm run db:init

echo ""
echo "导入种子数据..."
npm run seed

echo ""
echo "=========================================="
echo "初始化完成!"
echo "启动开发服务器: npm run dev"
echo "API 文档: http://localhost:3000/docs"
echo "=========================================="
