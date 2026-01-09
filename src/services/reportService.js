const axios = require('axios');
const {
    SubcategoryReport,
    CategoryReport,
    StockReport,
    ApiResponse,
    Transaction,
    StockStats
} = require('../models/reportModel');

const API_URL = 'https://apirecycle.unii.co.th';

class ReportService {
    async getReport(filters = {}) {
        try {
            const [orderRes, productRes] = await Promise.all([
                axios.get(`${API_URL}/Stock/query-transaction-demo`),
                axios.get(`${API_URL}/category/query-product-demo`)
            ]);

            const { buyTransaction = [], sellTransaction = [] } = orderRes.data || {};
            const categoryData = productRes.data || {};

            const buyTransactions = this.transactions(buyTransaction, 'buy');
            const sellTransactions = this.transactions(sellTransaction, 'sell');

            // รวมรายการซื้อและขายเข้าด้วยกัน
            const allTransactions = [...buyTransactions, ...sellTransactions];
            const { minPrice, maxPrice, ...otherFilters } = filters;
            const priceFilters = {};
            if (minPrice !== undefined && minPrice !== null) priceFilters.minPrice = minPrice;
            if (maxPrice !== undefined && maxPrice !== null) priceFilters.maxPrice = maxPrice;

            const filteredTransactions = this.filterTransactions(allTransactions, otherFilters);

            const category = this.mapStockToCategory(
                categoryData.productList || [],
                filteredTransactions,
                priceFilters
            );

            const stockReport = new StockReport(category, filters);

            return stockReport.toJSON();
        } catch (error) {
            console.error('Error in getReport:', error);
            throw new Error('Error fetching stock report data');
        }
    }

    transactions(transactions, transactionType) {
        const list = [];

        transactions.forEach(transaction => {
            const { orderId, orderFinishedDate, orderFinishedTime, requestList = [] } = transaction;

            requestList.forEach(categoryRequest => {
                const { categoryID, subCategoryID, requestList: gradeRequests = [] } = categoryRequest;

                gradeRequests.forEach(gradeItem => {
                    const { grade, price, quantity, total } = gradeItem;

                    const txn = new Transaction({
                        orderId,
                        orderFinishedDate,
                        orderFinishedTime,
                        categoryId: categoryID,
                        subCategoryId: subCategoryID,
                        grade,
                        price,
                        quantity,
                        totalPrice: total,
                        transactionType
                    });

                    list.push(txn);
                });
            });
        });

        return list;
    }


    //  วันที่ (orderFinishedDate)
    //  หมวดหมู่และหมวดหมู่ย่อย (categoryId, subCategoryId)
    //  หมายเลขคำสั่งซื้อ (orderId)
    //  ช่วงราคา (minPrice - maxPrice)
    //  เกรด (grade)
    filterTransactions(transactions, filters) {
        let filtered = transactions;

        // หมายเลขคำสั่งซื้อ
        if (filters.orderId) {
            filtered = filtered.filter(txn => txn.orderId === filters.orderId);
        }

        // วันที่เฉพาะ
        if (filters.orderFinishedDate) {
            filtered = filtered.filter(txn =>
                txn.orderFinishedDate === filters.orderFinishedDate
            );
        }

        // ช่วงวันที่
        if (filters.startDate && filters.endDate) {
            filtered = filtered.filter(txn => {
                const txnDate = new Date(txn.orderFinishedDate);
                const startDate = new Date(filters.startDate);
                const endDate = new Date(filters.endDate);
                return txnDate >= startDate && txnDate <= endDate;
            });
        }

        // หมวดหมู่
        if (filters.categoryId) {
            filtered = filtered.filter(txn => txn.categoryId === filters.categoryId);
        }

        // หมวดหมู่ย่อย
        if (filters.subCategoryId) {
            filtered = filtered.filter(txn => txn.subCategoryId === filters.subCategoryId);
        }

        // ช่วงราคา
        if (filters.minPrice !== undefined && filters.minPrice !== null) {
            filtered = filtered.filter(txn => txn.price >= parseFloat(filters.minPrice));
        }
        if (filters.maxPrice !== undefined && filters.maxPrice !== null) {
            filtered = filtered.filter(txn => txn.price <= parseFloat(filters.maxPrice));
        }

        // เกรด
        if (filters.grade) {
            filtered = filtered.filter(txn => txn.grade === filters.grade);
        }

        return filtered;
    }

    mapStockToCategory(category, transactions, priceFilters = {}) {
        const categoryReports = [];
        const hasPriceFilter = Object.keys(priceFilters).length > 0;

        category.forEach(category => {
            const categoryReport = new CategoryReport(
                category.categoryId,
                category.categoryName
            );

            (category.subcategory || []).forEach(sub => {
                const stockStats = this.calculateStockStats(
                    transactions,
                    category.categoryId,
                    sub.subCategoryId
                );

                // เช็คว่ามีข้อมูล (มีการซื้อหรือขาย)
                const hasData = stockStats.buy.qty > 0 || stockStats.sell.qty > 0 || stockStats.remaining.qty !== 0;

                if (hasData) {
                    // ถ้ามี price filter ต้องเช็คว่า subcategory นี้มี transaction ในช่วงราคาหรือไม่
                    let shouldInclude = true;
                    if (hasPriceFilter) {
                        shouldInclude = this.hasTransactionInPriceRange(
                            transactions,
                            category.categoryId,
                            sub.subCategoryId,
                            priceFilters
                        );
                    }

                    if (shouldInclude) {
                        const subcategoryReport = new SubcategoryReport(
                            sub.subCategoryId,
                            sub.subCategoryName,
                            stockStats.buy.qty,
                            stockStats.buy.totalPrice,
                            stockStats.sell.qty,
                            stockStats.sell.totalPrice,
                            stockStats.remaining.qty,
                            stockStats.remaining.totalPrice
                        );

                        categoryReport.addSubcategory(subcategoryReport);
                    }
                }
            });

            if (categoryReport.hasData()) {
                categoryReports.push(categoryReport);
            }
        });

        return categoryReports;
    }

    hasTransactionInPriceRange(transactions, categoryId, subCategoryId, priceFilters) {
        const relevantTransactions = transactions.filter(txn =>
            txn.matchesCategory(categoryId, subCategoryId)
        );

        return relevantTransactions.some(txn => {
            const price = txn.price;
            const { minPrice, maxPrice } = priceFilters;

            if (minPrice !== undefined && price < parseFloat(minPrice)) {
                return false;
            }
            if (maxPrice !== undefined && price > parseFloat(maxPrice)) {
                return false;
            }
            return true;
        });
    }

    calculateStockStats(transactions, categoryId, subCategoryId) {
        const stats = new StockStats();

        const relevantTransactions = transactions.filter(txn =>
            txn.matchesCategory(categoryId, subCategoryId)
        );

        relevantTransactions.forEach(txn => {
            if (txn.isBuy()) {
                stats.addBuy(txn.quantity, txn.totalPrice);
            } else if (txn.isSell()) {
                stats.addSell(txn.quantity, txn.totalPrice);
            }
        });

        stats.round();

        return stats;
    }
}

module.exports = new ReportService();
