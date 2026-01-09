const ReportService = require('../services/reportService');
const { ApiResponse } = require('../models/reportModel');

class ReportController {
    async getReport(req, res) {
        try {
            const filters = {
                // Category filters
                categoryId: req.query.categoryId,
                subCategoryId: req.query.subCategoryId,

                // Order filters
                orderId: req.query.orderId,
                orderFinishedDate: req.query.orderFinishedDate,

                // Date range filters
                startDate: req.query.startDate,
                endDate: req.query.endDate,

                // Product filters
                grade: req.query.grade,

                // Price range filters
                minPrice: req.query.minPrice ? parseFloat(req.query.minPrice) : undefined,
                maxPrice: req.query.maxPrice ? parseFloat(req.query.maxPrice) : undefined
            };


            // Validate startDate < endDate
            if (filters.startDate && filters.endDate) {
                const start = new Date(filters.startDate);
                const end = new Date(filters.endDate);
                if (isNaN(start.getTime()) || isNaN(end.getTime())) {
                    const errorResponse = ApiResponse.error('Invalid date format for startDate or endDate');
                    return res.status(400).json(errorResponse);
                }
                if (start >= end) {
                    const errorResponse = ApiResponse.error('startDate must be less than endDate');
                    return res.status(400).json(errorResponse);
                }
            }

            Object.keys(filters).forEach(key =>
                filters[key] === undefined && delete filters[key]
            );

            const stockReport = await ReportService.getReport(filters);

            const response = ApiResponse.success(stockReport, filters);

            res.status(200).json(response);
        } catch (error) {
            console.error('Error in ReportController:', error);

            const errorResponse = ApiResponse.error('Error retrieving stock report', error.message);

            res.status(500).json(errorResponse);
        }
    }
}

module.exports = new ReportController();