#!/bin/bash

echo "=========================================="
echo "留痕完整性校验 API - 数据重置脚本"
echo "=========================================="

echo ""
echo "警告: 此操作将清空所有数据并重新导入种子数据"
read -p "确定要继续吗? (y/N): " confirm

if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
    echo "操作已取消"
    exit 0
fi

echo ""
echo "重置数据库..."
npm run db:reset

echo ""
echo "重新导入种子数据..."
npm run seed

echo ""
echo "=========================================="
echo "数据重置完成!"
echo "=========================================="
