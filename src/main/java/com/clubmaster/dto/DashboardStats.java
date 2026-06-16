package com.clubmaster.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardStats {
    private Double revenueToday;
    private Double revenueThisWeek;
    private Double revenueThisMonth;
    private Double revenueThisYear;
    private Long totalOrders;
    private Long pendingOrders;
    private Long completedOrders;
    private Long activeReservations;
    private Long totalCustomers;
    private List<ProductStock> lowStockProducts;
    private List<TopProduct> topSellingProducts;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ProductStock {
        private Integer id;
        private String name;
        private Integer stockQuantity;
        private Integer minStockLevel;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TopProduct {
        private Integer id;
        private String name;
        private Long totalSold;
    }
}
