## 1. 架构设计

```mermaid
graph TD
    A["浏览器前端 (React+Vite)"] --> B["本地数据存储 (localStorage)"]
    A --> C["状态管理 (useState/useReducer)"]
    A --> D["路由系统 (react-router-dom)"]
    A --> E["UI组件库 (TailwindCSS)"]
    A --> F["图表库 (recharts)"]
    A --> G["打印功能 (window.print + CSS)"]
```

## 2. 技术描述

- **前端框架**: React@18 + TypeScript
- **构建工具**: Vite@5
- **样式方案**: TailwindCSS@3
- **路由管理**: react-router-dom@6
- **图表库**: recharts@2
- **图标**: Lucide React
- **数据存储**: 浏览器 localStorage（无需后端，数据持久化在本地）
- **数据Mock**: 内置示例数据，首次加载自动初始化

## 3. 路由定义

| 路由 | 页面 | 用途 |
|-------|---------|------|
| /dashboard | 仪表盘 | 首页概览、数据统计、库存预警 |
| /repairs | 维修记录列表 | 查看所有维修记录、筛选搜索 |
| /repairs/new | 新增维修单 | 录入新的维修记录 |
| /repairs/:id | 维修单详情 | 查看详细信息、打印修车单 |
| /inventory | 配件库存 | 配件列表、库存管理、入库操作 |
| /inventory/new | 新增配件 | 添加新配件信息 |
| /reports | 统计报表 | 故障统计、配件使用、营收统计 |

## 4. 数据模型

### 4.1 实体关系图

```mermaid
erDiagram
    VEHICLE ||--o{ REPAIR_ORDER : has
    REPAIR_ORDER ||--o{ REPAIR_ITEM : contains
    PART ||--o{ REPAIR_ITEM : used_in
    PART ||--o{ STOCK_LOG : has

    VEHICLE {
        string id PK
        string plate_number "车牌号"
        string owner_phone "车主电话"
        string owner_name "车主姓名(可选)"
        datetime created_at
        datetime updated_at
    }

    REPAIR_ORDER {
        string id PK
        string vehicle_id FK
        string plate_number "冗余车牌号"
        string owner_phone "冗余车主电话"
        string fault_description "故障描述"
        string fault_type "故障类型"
        number labor_fee "工时费"
        number total_amount "总金额"
        string status "状态: 已完成/待付款"
        string notes "备注"
        datetime repair_date "维修日期"
        datetime created_at
    }

    REPAIR_ITEM {
        string id PK
        string repair_order_id FK
        string part_id FK
        string part_name "冗余配件名称"
        string part_spec "冗余配件规格"
        number quantity "数量"
        number unit_price "单价"
        number subtotal "小计"
    }

    PART {
        string id PK
        string name "配件名称"
        string spec "规格型号"
        string category "分类"
        number stock "当前库存"
        number min_stock "最低库存"
        number cost_price "成本价"
        number sale_price "销售价"
        string unit "单位: 副/桶/个/套"
        datetime created_at
        datetime updated_at
    }

    STOCK_LOG {
        string id PK
        string part_id FK
        string type "类型: 入库/出库"
        number quantity "数量"
        string reason "原因: 采购入库/维修使用/盘点调整"
        string related_order_id "关联维修单"
        datetime created_at
    }
```

### 4.2 数据初始化脚本

首次打开应用时，localStorage中若无数据，则自动初始化以下示例数据：

- **配件**: 刹车片(前/后)、机油(5W-30/0W-40)、火花塞、空气滤芯、空调滤芯、机油滤芯、轮胎、蓄电池、雨刮片等常用配件
- **维修记录**: 最近30天的5-8条示例维修记录
- **车辆**: 几辆示例车辆数据

## 5. 核心模块设计

### 5.1 维修记录模块
- RepairOrderForm: 维修单表单组件，含配件动态选择
- RepairOrderList: 维修记录列表，支持按日期/车牌筛选
- VehicleHistory: 车辆历史维修查询组件

### 5.2 库存管理模块
- PartList: 配件列表展示，库存进度条可视化
- StockOperation: 入库/出库操作弹窗
- StockWarning: 库存预警组件

### 5.3 统计报表模块
- FaultStats: 故障类型统计柱状图
- PartUsageRank: 配件使用排行表
- RevenueStats: 营收趋势折线图

### 5.4 打印模块
- RepairReceipt: 修车单打印组件
- 使用 CSS @media print 优化打印样式

## 6. 状态管理方案

使用 React Context + useReducer 进行全局状态管理：

```typescript
interface AppState {
  parts: Part[];
  repairOrders: RepairOrder[];
  vehicles: Vehicle[];
  stockLogs: StockLog[];
}

type Action =
  | { type: 'ADD_REPAIR_ORDER'; payload: RepairOrder }
  | { type: 'UPDATE_PART_STOCK'; payload: { id: string; delta: number } }
  | { type: 'ADD_PART'; payload: Part }
  | { type: 'UPDATE_PART'; payload: Part }
  | { type: 'ADD_STOCK_LOG'; payload: StockLog };
```

数据变更时自动同步到 localStorage 持久化存储。
