package com.clubmaster.service;

import com.clubmaster.entity.*;
import com.clubmaster.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class ReportService {

    @Autowired
    private DailySalesReportRepository reportRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private OrderItemRepository orderItemRepository;

    @Autowired
    private SaleRepository saleRepository;

    @Autowired
    private InventoryLogRepository inventoryLogRepository;

    public List<DailySalesReport> getAllReports() {
        return reportRepository.findAllByOrderByReportDateDesc();
    }

    public DailySalesReport getReportByDate(LocalDate date) {
        return reportRepository.findByReportDate(date)
                .orElse(null);
    }

    public DailySalesReport getReportByNumber(String reportNumber) {
        return reportRepository.findByReportNumber(reportNumber)
                .orElseThrow(() -> new RuntimeException("Report not found"));
    }

    @Transactional
    public DailySalesReport generateDailyReport() {
        LocalDate today = LocalDate.now();
        LocalDateTime start = today.atStartOfDay();
        LocalDateTime end = today.atTime(LocalTime.MAX);

        if (reportRepository.findByReportDate(today).isPresent()) {
            return reportRepository.findByReportDate(today).get();
        }

        List<Order> completedOrders = orderRepository.findByDateRange(start, end).stream()
                .filter(o -> "DELIVERED".equals(o.getStatus()))
                .collect(Collectors.toList());
        List<Order> cancelledOrders = orderRepository.findByDateRange(start, end).stream()
                .filter(o -> "CANCELLED".equals(o.getStatus()))
                .collect(Collectors.toList());
        List<InventoryLog> inventoryLogs = inventoryLogRepository.findByDateRange(start, end);

        List<Object[]> topProducts = orderItemRepository.findTopSellingProducts();
        StringBuilder topProductsStr = new StringBuilder();
        for (int i = 0; i < Math.min(5, topProducts.size()); i++) {
            Object[] row = topProducts.get(i);
            topProductsStr.append(row[1]).append(": ").append(row[2]).append(" sold\n");
        }

        Long totalProductsSold = orderItemRepository.countTotalProductsSold();

        Double totalRevenue = orderRepository.sumRevenueByDateRange(start, end);

        String reportNumber = "RPT-" + today.format(DateTimeFormatter.ofPattern("yyyyMMdd"));

        DailySalesReport report = DailySalesReport.builder()
                .reportNumber(reportNumber)
                .reportDate(today)
                .totalSales(completedOrders.size())
                .totalRevenue(totalRevenue != null ? totalRevenue : 0.0)
                .totalOrders(completedOrders.size() + cancelledOrders.size())
                .completedOrders(completedOrders.size())
                .cancelledOrders(cancelledOrders.size())
                .productsSold(totalProductsSold != null ? totalProductsSold.intValue() : 0)
                .topProducts(topProductsStr.toString())
                .inventoryChanges(inventoryLogs.stream()
                        .map(l -> l.getProductName() + ": " + l.getPreviousStock() + " -> " +
                                l.getNewStock() + " (" + l.getChangeType() + ")")
                        .collect(Collectors.joining("\n")))
                .build();

        return reportRepository.save(report);
    }
}
