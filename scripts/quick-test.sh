#!/bin/bash

BASE_URL="http://localhost:3000"

echo "=========================================="
echo "留痕完整性校验 API - 快速测试脚本"
echo "=========================================="

echo ""
echo "1. 健康检查..."
curl -s "${BASE_URL}/health" | jq .

echo ""
echo "2. 获取消毒区域列表..."
curl -s "${BASE_URL}/api/areas" | jq .

echo ""
echo "3. 创建消毒区域..."
AREA_RESPONSE=$(curl -s -X POST "${BASE_URL}/api/areas" \
  -H "Content-Type: application/json" \
  -d '{
    "area_code": "AREA-SCRIPT-001",
    "area_name": "脚本测试区域",
    "area_level": "level_2",
    "frequency_per_day": 3,
    "responsible_person": "测试负责人",
    "location": "测试位置"
  }')
echo "$AREA_RESPONSE" | jq .
AREA_ID=$(echo "$AREA_RESPONSE" | jq -r '.id')

echo ""
echo "4. 获取消毒区域详情 (ID: ${AREA_ID})..."
curl -s "${BASE_URL}/api/areas/${AREA_ID}" | jq .

echo ""
echo "5. 更新消毒区域..."
curl -s -X PUT "${BASE_URL}/api/areas/${AREA_ID}" \
  -H "Content-Type: application/json" \
  -d '{
    "area_name": "更新后的脚本测试区域",
    "frequency_per_day": 4
  }' | jq .

echo ""
echo "6. 创建消毒物料..."
MATERIAL_RESPONSE=$(curl -s -X POST "${BASE_URL}/api/materials" \
  -H "Content-Type: application/json" \
  -d '{
    "material_code": "MAT-SCRIPT-001",
    "material_name": "脚本测试消毒液",
    "batch_number": "BATCH-SCRIPT-001",
    "production_date": "2024-01-01",
    "expiration_date": "2024-12-31",
    "quantity": 100,
    "unit": "瓶",
    "responsible_person": "测试负责人",
    "supplier": "测试供应商"
  }')
echo "$MATERIAL_RESPONSE" | jq .
MATERIAL_ID=$(echo "$MATERIAL_RESPONSE" | jq -r '.id')

echo ""
echo "7. 创建执行计划..."
PLAN_RESPONSE=$(curl -s -X POST "${BASE_URL}/api/plans" \
  -H "Content-Type: application/json" \
  -d "{
    \"area_id\": \"${AREA_ID}\",
    \"plan_date\": \"2024-01-20\",
    \"time_slot\": \"morning\",
    \"executor\": \"测试执行人\"
  }")
echo "$PLAN_RESPONSE" | jq .
PLAN_ID=$(echo "$PLAN_RESPONSE" | jq -r '.id')

echo ""
echo "8. 创建留痕记录..."
RECORD_RESPONSE=$(curl -s -X POST "${BASE_URL}/api/trace-records" \
  -H "Content-Type: application/json" \
  -d "{
    \"area_id\": \"${AREA_ID}\",
    \"plan_id\": \"${PLAN_ID}\",
    \"material_id\": \"${MATERIAL_ID}\",
    \"executor\": \"测试执行人\",
    \"execution_time\": \"2024-01-20T08:30:00Z\",
    \"material_batch\": \"BATCH-SCRIPT-001\",
    \"quantity_used\": 5,
    \"review_result\": \"passed\",
    \"notes\": \"脚本测试留痕记录\"
  }")
echo "$RECORD_RESPONSE" | jq .
RECORD_ID=$(echo "$RECORD_RESPONSE" | jq -r '.id')

echo ""
echo "9. 计算计划完成率..."
curl -s -X POST "${BASE_URL}/api/calculate/completion-rate" \
  -H "Content-Type: application/json" \
  -d '{
    "date_from": "2024-01-01",
    "date_to": "2024-01-31"
  }' | jq .

echo ""
echo "10. 计算留痕完整率..."
curl -s -X POST "${BASE_URL}/api/calculate/integrity-rate" \
  -H "Content-Type: application/json" \
  -d '{
    "date_from": "2024-01-01",
    "date_to": "2024-01-31"
  }' | jq .

echo ""
echo "11. 获取统计总览..."
curl -s "${BASE_URL}/api/statistics/overview" | jq .

echo ""
echo "12. 更新消毒区域状态..."
curl -s -X PATCH "${BASE_URL}/api/areas/${AREA_ID}/status" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "inactive"
  }' | jq .

echo ""
echo "=========================================="
echo "测试完成!"
echo "=========================================="
