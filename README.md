### ติดตั้ง Dependencies

```bash
npm install
```

## Run Project

```bash
npm start
```

### Development Mode (Auto-reload)

```bash
npm run dev
```

Server จะรันที่: `http://localhost:3000`

## API Endpoint

```
GET http://localhost:3000/api/report
```

### Query Parameters (ตัวเลือก)

- `categoryId` - กรองตามหมวดหมู่
- `subCategoryId` - กรองตามหมวดหมู่ย่อย
- `orderId` - กรองตามหมายเลขคำสั่งซื้อ
- `orderFinishedDate` - กรองตามวันที่ (YYYY-MM-DD)
- `startDate` และ `endDate` - กรองตามช่วงวันที่
- `grade` - กรองตามเกรด
- `minPrice` และ `maxPrice` - กรองตามช่วงราคาต่อหน่วย (บาท/kg)