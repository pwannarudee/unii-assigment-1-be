
class SubcategoryReport {
    /**
     * @param {string} subCategoryId - รหัสหมวดหมู่ย่อย
     * @param {string} subCategoryName - ชื่อหมวดหมู่ย่อย
     * @param {number} buyQty - จำนวนซื้อ (กิโลกรัม)
     * @param {number} buyTotalPrice - รวมซื้อ (บาท)
     * @param {number} sellQty - จำนวนขาย (กิโลกรัม)
     * @param {number} sellTotalPrice - รวมขาย (บาท)
     * @param {number} remainingQty - คงเหลือ (กิโลกรัม)
     * @param {number} remainingTotalPrice - จำนวนเงินคงเหลือ (บาท)
     */
    constructor(subCategoryId, subCategoryName, buyQty, buyTotalPrice, sellQty, sellTotalPrice, remainingQty, remainingTotalPrice) {
        this.subCategoryId = subCategoryId;
        this.subCategoryName = subCategoryName;
        this.buyQty = this.roundNumber(buyQty);
        this.buyTotalPrice = this.roundNumber(buyTotalPrice);
        this.sellQty = this.roundNumber(sellQty);
        this.sellTotalPrice = this.roundNumber(sellTotalPrice);
        this.remainingQty = this.roundNumber(remainingQty);
        this.remainingTotalPrice = this.roundNumber(remainingTotalPrice);
    }

    roundNumber(num) {
        return Math.round(num * 100) / 100;
    }

    toJSON() {
        return {
            subCategoryId: this.subCategoryId,
            subCategoryName: this.subCategoryName,
            buyQty: this.buyQty,
            buyTotalPrice: this.buyTotalPrice,
            sellQty: this.sellQty,
            sellTotalPrice: this.sellTotalPrice,
            remainingQty: this.remainingQty,
            remainingTotalPrice: this.remainingTotalPrice
        };
    }
}

class CategoryReport {
    /**
     * @param {string} categoryId 
     * @param {string} categoryName 
     * @param {Array<SubcategoryReport>} subcategory 
     */
    constructor(categoryId, categoryName, subcategory = []) {
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.subcategory = subcategory;
    }

    /**
     * เพิ่มหมวดหมู่ย่อย
     * @param {SubcategoryReport} subcategoryReport
     */
    addSubcategory(subcategoryReport) {
        this.subcategory.push(subcategoryReport);
    }

    hasData() {
        return this.subcategory.length > 0;
    }

    calculateTotals() {
        const totals = {
            buyQty: 0,
            buyTotalPrice: 0,
            sellQty: 0,
            sellTotalPrice: 0,
            remainingQty: 0,
            remainingTotalPrice: 0
        };

        this.subcategory.forEach(sub => {
            totals.buyQty += sub.buyQty || 0;
            totals.buyTotalPrice += sub.buyTotalPrice || 0;
            totals.sellQty += sub.sellQty || 0;
            totals.sellTotalPrice += sub.sellTotalPrice || 0;
            totals.remainingQty += sub.remainingQty || 0;
            totals.remainingTotalPrice += sub.remainingTotalPrice || 0;
        });

        Object.keys(totals).forEach(key => {
            totals[key] = Math.round(totals[key] * 100) / 100;
        });

        return totals;
    }

    toJSON() {
        const totals = this.calculateTotals();

        return {
            categoryId: this.categoryId,
            categoryName: this.categoryName,
            buyQty: totals.buyQty,
            buyTotalPrice: totals.buyTotalPrice,
            sellQty: totals.sellQty,
            sellTotalPrice: totals.sellTotalPrice,
            remainingQty: totals.remainingQty,
            remainingTotalPrice: totals.remainingTotalPrice,
            subcategory: this.subcategory.map(sub => sub.toJSON ? sub.toJSON() : sub)
        };
    }
}

class StockReport {
    /**
     * @param {Array<CategoryReport>} category 
     * @param {Object} filters 
     */
    constructor(category = [], filters = {}) {
        this.category = category;
        this.filters = filters;
    }

    /**
     * @param {CategoryReport} categoryReport
     */
    addCategory(categoryReport) {
        if (categoryReport.hasData()) {
            this.category.push(categoryReport);
        }
    }

    /**
     * @param {Object} filters
     */
    setFilters(filters) {
        this.filters = this.cleanFilters(filters);
    }

    cleanFilters(filters) {
        const cleaned = {};
        Object.keys(filters).forEach(key => {
            if (filters[key] !== undefined && filters[key] !== null && filters[key] !== '') {
                cleaned[key] = filters[key];
            }
        });
        return cleaned;
    }

    toJSON() {
        return {
            category: this.category.map(cat => cat.toJSON ? cat.toJSON() : cat)
        };
    }
}

class ApiResponse {
    /**
     * @param {boolean} success 
     * @param {any} data 
     * @param {string} message 
     */
    constructor(success, data = null, message = null, filters = {}) {
        this.success = success;
        if (data !== null) {
            this.data = data;
        }
        if (message !== null) {
            this.message = message;
        }
        if (Object.keys(filters).length > 0) {
            this.filters = filters;
        }
    }

    /**
     * @param {any} data
     * @param {Object} filters
     * @returns {ApiResponse}
     */
    static success(data, filters = {}) {
        return new ApiResponse(true, data, null, filters);
    }

    /**
     * @param {string} message
     * @param {any} error
     * @returns {ApiResponse}
     */
    static error(message, error = null) {
        const response = new ApiResponse(false, null, message);
        if (error !== null) {
            response.error = error;
        }
        return response;
    }

    toJSON() {
        const result = { success: this.success };

        if (this.data !== undefined) {
            result.data = this.data;
        }

        if (this.message !== undefined) {
            result.message = this.message;
        }

        if (this.filters !== undefined) {
            result.filters = this.filters;
        }

        if (this.error !== undefined) {
            result.error = this.error;
        }

        return result;
    }
}

class Transaction {
    /**
     * @param {Object} data
     */
    constructor(data) {
        this.orderId = data.orderId;
        this.orderFinishedDate = data.orderFinishedDate;
        this.orderFinishedTime = data.orderFinishedTime;
        this.categoryId = data.categoryId;
        this.subCategoryId = data.subCategoryId;
        this.grade = data.grade;
        this.price = parseFloat(data.price) || 0;
        this.quantity = parseFloat(data.quantity) || 0;
        this.totalPrice = parseFloat(data.totalPrice) || 0;
        this.transactionType = data.transactionType; // 'buy' or 'sell'
    }

    isBuy() {
        return this.transactionType === 'buy';
    }

    isSell() {
        return this.transactionType === 'sell';
    }

    matchesCategory(categoryId, subCategoryId) {
        return this.categoryId === categoryId && this.subCategoryId === subCategoryId;
    }

    toJSON() {
        return {
            orderId: this.orderId,
            orderFinishedDate: this.orderFinishedDate,
            orderFinishedTime: this.orderFinishedTime,
            categoryId: this.categoryId,
            subCategoryId: this.subCategoryId,
            grade: this.grade,
            price: this.price,
            quantity: this.quantity,
            totalPrice: this.totalPrice,
            transactionType: this.transactionType
        };
    }
}

class StockStats {
    constructor() {
        this.buy = { qty: 0, totalPrice: 0 };
        this.sell = { qty: 0, totalPrice: 0 };
        this.remaining = { qty: 0, totalPrice: 0 };
    }

    addBuy(quantity, totalPrice) {
        this.buy.qty += quantity;
        this.buy.totalPrice += totalPrice;
        this.calculateRemaining();
    }

    addSell(quantity, totalPrice) {
        this.sell.qty += quantity;
        this.sell.totalPrice += totalPrice;
        this.calculateRemaining();
    }

    calculateRemaining() {
        this.remaining.qty = this.buy.qty - this.sell.qty;
        this.remaining.totalPrice = this.buy.totalPrice - this.sell.totalPrice;
    }

    round() {
        const roundNum = (num) => Math.round(num * 100) / 100;

        this.buy.qty = roundNum(this.buy.qty);
        this.buy.totalPrice = roundNum(this.buy.totalPrice);
        this.sell.qty = roundNum(this.sell.qty);
        this.sell.totalPrice = roundNum(this.sell.totalPrice);
        this.remaining.qty = roundNum(this.remaining.qty);
        this.remaining.totalPrice = roundNum(this.remaining.totalPrice);
    }

    toJSON() {
        return {
            buy: { ...this.buy },
            sell: { ...this.sell },
            remaining: { ...this.remaining }
        };
    }
}

module.exports = {
    SubcategoryReport,
    CategoryReport,
    StockReport,
    ApiResponse,
    Transaction,
    StockStats
};
